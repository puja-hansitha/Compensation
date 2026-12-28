# API Reference

## Base URL

```
http://localhost:5000/api
```

All endpoints are prefixed with `/api`. The auth endpoint is at `/api/auth/login`; all other route groups follow the same prefix (`/api/requests`, `/api/attendance`, `/api/admin`).

## Authentication

All endpoints except `POST /auth/login` require a valid JWT in the `Authorization` header:

```
Authorization: Bearer <token>
```

The token is returned by the login endpoint and contains `userId`, `role`, and `classId`.

---

## Response Format

All responses return JSON.

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

---

## Endpoints

### Auth

---

#### `POST /auth/login`

Authenticate a user and receive a JWT.

**Auth required:** No

**Request body:**
```json
{
  "email": "student@college.edu",
  "password": "plaintext_password"
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGci...",
    "user": {
      "id": 1,
      "name": "Puja Hansitha",
      "email": "student@college.edu",
      "role": "student"
    }
  }
}
```

**Errors:**
- `400` — Missing fields
- `401` — Invalid credentials

---

### Requests

---

#### `POST /requests`

Create a new compensation request.

**Auth required:** `student`

**Request body:**
```json
{
  "department_id": 1,
  "activity_incharge_id": 5,
  "purpose": "National Hackathon 2026",
  "start_date": "2026-12-30",
  "days": 2,
  "start_time": "09:00",
  "end_time": "18:00",
  "undertaking_accepted": true,
  "participants": [
    { "student_id": 2 },
    { "student_id": 3 },
    { "student_id": 4 }
  ]
}
```

**Rules:**
- `undertaking_accepted` must be `true` — submission is rejected otherwise.
- The submitting student is automatically added as a participant if not already included.
- `activity_incharge_id` must reference a user with role `activity_incharge`.

**Response `201`:**
```json
{
  "success": true,
  "data": {
    "request_id": 42,
    "status": "pending_activity"
  }
}
```

**Errors:**
- `400` — Validation failure
- `403` — Caller is not a student

---

#### `GET /requests`

List requests visible to the authenticated user.

**Auth required:** All roles

**Query parameters:**

| Param       | Type   | Description                              |
|-------------|--------|------------------------------------------|
| status      | string | Filter by status                         |
| start_date  | date   | Filter requests on or after this date    |
| end_date    | date   | Filter requests on or before this date   |
| roll_no     | string | Filter by participant roll number (staff only) |
| purpose     | string | Partial match on purpose                 |
| page        | int    | Page number (default: 1)                 |
| limit       | int    | Results per page (default: 20, max: 100) |

**Visibility rules:**
- `student` — sees requests where they are listed as a participant (including requests submitted by a teammate on their behalf).
- `activity_incharge` — sees requests assigned to them at stage 1.
- `year_incharge` / `hod` — sees requests at `pending_final` for their department.
- `class_teacher` — sees approved requests containing students from their class.
- `admin` — sees all requests across all departments and statuses, including attendance records.

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "total": 5,
    "page": 1,
    "results": [
      {
        "id": 42,
        "purpose": "National Hackathon 2026",
        "start_date": "2026-12-30",
        "days": 2,
        "status": "pending_activity",
        "created_by": { "id": 1, "name": "Puja Hansitha" },
        "participant_count": 3,
        "created_at": "2026-12-28T08:00:00Z"
      }
    ]
  }
}
```

---

#### `GET /requests/:id`

Get the full detail of a single request, including participants and approval history.

**Auth required:** All roles (same visibility rules as `GET /requests`)

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "id": 42,
    "purpose": "National Hackathon 2026",
    "department": { "id": 1, "name": "Computer Science" },
    "activity_incharge": { "id": 5, "name": "Dr. Sharma" },
    "start_date": "2026-12-30",
    "days": 2,
    "start_time": "09:00",
    "end_time": "18:00",
    "status": "approved",
    "undertaking_accepted": true,
    "participants": [
      { "id": 2, "name": "Rahul", "roll_no": "22CS001", "year": 2, "section": "A" }
    ],
    "approvals": [
      {
        "stage": 1,
        "approver": { "id": 5, "name": "Dr. Sharma" },
        "decision": "approved",
        "reason": null,
        "decided_at": "2026-12-28T10:00:00Z"
      },
      {
        "stage": 2,
        "approver": { "id": 8, "name": "Prof. Kumar" },
        "decision": "approved",
        "reason": null,
        "decided_at": "2026-12-28T11:30:00Z"
      }
    ]
  }
}
```

**Errors:**
- `403` — Request exists but caller has no access to it
- `404` — Request not found

---

#### `PUT /requests/:id`

Edit and resubmit a rejected request.

**Auth required:** `student` (must be the original submitter)

**Rules:**
- Only allowed when `status` is `rejected`.
- After update, status resets to `pending_activity`.
- Cannot change `created_by`.

**Request body** (all fields optional — send only what changed):
```json
{
  "purpose": "Updated Event Name",
  "start_date": "2027-01-05",
  "days": 1,
  "activity_incharge_id": 6,
  "participants": [
    { "student_id": 2 },
    { "student_id": 3 }
  ]
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "request_id": 42,
    "status": "pending_activity"
  }
}
```

**Errors:**
- `400` — Request is not in `rejected` status
- `403` — Caller is not the submitter

---

### Approvals

---

#### `POST /requests/:id/decision`

Approve or reject a request at the current stage.

**Auth required:** `activity_incharge` (stage 1), `year_incharge` or `hod` (stage 2)

**Rules:**
- Stage 1 can only be acted on when status is `pending_activity`, and only by the `activity_incharge_id` on the request.
- Stage 2 can only be acted on when status is `pending_final`.
- At stage 2, the first approver to submit wins; a second attempt is rejected with `409`.
- `reason` is required when `decision` is `rejected`.

**Request body:**
```json
{
  "decision": "approved",
  "reason": null
}
```

or

```json
{
  "decision": "rejected",
  "reason": "Event is not academic in nature."
}
```

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "request_id": 42,
    "new_status": "pending_final"
  }
}
```

**Errors:**
- `400` — Missing reason on rejection, or wrong stage for caller
- `403` — Caller is not the assigned approver for this stage
- `409` — Another approver already acted at this stage (concurrent submission)

---

### Attendance

---

#### `GET /attendance/:request_id`

Get the list of approved participants for a request, filtered to the class teacher's class.

**Auth required:** `class_teacher`

**Rules:**
- Only returns students whose `class_id` matches the authenticated teacher's `classId`.
- Request must have status `approved`.

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "request_id": 42,
    "purpose": "National Hackathon 2026",
    "dates": ["2026-12-30", "2026-12-31"],
    "students": [
      {
        "request_student_id": 10,
        "name": "Rahul",
        "roll_no": "22CS001",
        "attendance": {
          "2026-12-30": true,
          "2026-12-31": false
        }
      }
    ]
  }
}
```

---

#### `POST /attendance`

Mark attendance for one or more students on a specific date.

**Auth required:** `class_teacher`

**Rules:**
- Each `request_student_id` must belong to a student in the teacher's class.
- `date` must fall within the request's date range (the request is inferred from the `request_student_id` values).
- Duplicate attendance for the same `(request_student_id, date)` pair is ignored (idempotent).

**Request body:**
```json
{
  "date": "2026-12-30",
  "present": [10, 11]
}
```

Where `present` is an array of `request_student_id` values.

**Response `200`:**
```json
{
  "success": true,
  "data": {
    "marked": 2
  }
}
```

**Errors:**
- `400` — Date out of request range, or student not in teacher's class
- `403` — Request is not approved

---

### Admin

---

#### `GET /admin/users`

List all users.

**Auth required:** `admin`

**Query parameters:** `role`, `department_id`, `page`, `limit`

**Response `200`:** Array of user objects (excluding `password_hash`).

---

#### `POST /admin/users`

Create a new user.

**Auth required:** `admin`

**Request body:**
```json
{
  "name": "Dr. Sharma",
  "email": "sharma@college.edu",
  "password": "initial_password",
  "role": "activity_incharge"
}
```

**Response `201`:** Created user object.

---

#### `PUT /admin/users/:id`

Update a user's details or role.

**Auth required:** `admin`

**Request body** (all fields optional):
```json
{
  "name": "Dr. Sharma",
  "email": "sharma@college.edu",
  "role": "year_incharge",
  "class_id": 3
}
```

**Response `200`:** Updated user object (excluding `password_hash`).

---

#### `DELETE /admin/users/:id`

Deactivate a user account (soft delete). Sets `is_active = false` on the user row; the record is retained for audit purposes. The user can no longer log in.

**Auth required:** `admin`

**Response `200`:**
```json
{
  "success": true,
  "data": { "id": 3, "is_active": false }
}
```

---

#### `GET /admin/classes`

List all classes with their assigned teachers.

**Auth required:** `admin`

**Response `200`:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "department": { "id": 1, "name": "Computer Science" },
      "year": 2,
      "section": "A",
      "class_teacher": { "id": 9, "name": "Prof. Reddy" },
      "year_incharge": { "id": 7, "name": "Dr. Rao" }
    }
  ]
}
```

---

#### `POST /admin/classes`

Create a new class.

**Auth required:** `admin`

**Request body:**
```json
{
  "department_id": 1,
  "year": 2,
  "section": "A",
  "class_teacher_id": 9,
  "year_incharge_id": 7
}
```

---

## HTTP Status Code Reference

| Code | Meaning |
|------|---------|
| 200  | Success |
| 201  | Resource created |
| 400  | Bad request — validation error or business rule violation |
| 401  | Not authenticated |
| 403  | Authenticated but not authorized for this action |
| 404  | Resource not found |
| 409  | Conflict — e.g. concurrent approval attempt |
| 500  | Internal server error |
