# System Architecture

## Overview

The Digital Compensation Form follows a three-tier architecture: a React single-page application in the browser, a Node.js/Express REST API server, and a MySQL relational database. All business logic and access control live in the backend; the frontend is a pure presentation layer.

---

## Layers

### Frontend — React

- Single-page application served as a static build in production.
- Each role gets a dedicated dashboard view. Routing is guarded by the user's role stored in the auth token.
- Communicates with the backend exclusively through the REST API.
- Responsive layout — works on both phones and laptops.

**Key pages:**

| Page | Role |
|------|------|
| Login | All |
| Student Dashboard | Student |
| New Request Form | Student |
| Request Status / History | Student |
| Approval Queue | Activity In-charge, Year In-charge, HOD |
| Attendance List | Class Teacher |
| User & Class Management | Admin |

---

### Backend — Node.js + Express

- Stateless REST API. Every request is authenticated via a JWT sent in the `Authorization` header.
- Middleware stack handles authentication, role verification, and request validation before any controller runs.
- Workflow state machine is enforced server-side: each action checks the request's current status and the caller's role before proceeding.
- Concurrency on approval decisions is handled with database-level transactions and a conditional update (`UPDATE requests SET status = ? WHERE id = ? AND status = <expected_status>`) so only one approver can commit a decision at any stage. This applies to both stage 1 (activity in-charge double-submit) and stage 2 (simultaneous year in-charge and HOD actions).

**Directory layout:**

```
server/
├── config/
│   └── db.js           # MySQL connection pool
├── controllers/
│   ├── authController.js
│   ├── requestController.js
│   ├── approvalController.js
│   ├── attendanceController.js
│   └── adminController.js
├── middleware/
│   ├── authenticate.js  # Verify JWT
│   └── authorize.js     # Check role
├── models/
│   ├── User.js
│   ├── Request.js
│   ├── Approval.js
│   └── Attendance.js
├── routes/
│   ├── auth.js
│   ├── requests.js
│   ├── approvals.js
│   ├── attendance.js
│   └── admin.js
└── index.js
```

---

### Database — MySQL

- Normalized relational schema. See [database.md](database.md) for the full schema.
- Connection pool managed by the backend; never accessed directly from the frontend.
- Referential integrity enforced with foreign keys.

---

## Data Flow

### Request Submission

```
Browser (Student)
  │
  ├─ POST /api/requests  ──►  authenticate.js  ──►  authorize('student')
  │                                                       │
  │                                               requestController.create()
  │                                                       │
  │                                               INSERT INTO requests
  │                                               INSERT INTO request_students
  │                                                       │
  └─ 201 Created  ◄───────────────────────────────────────┘
```

### Approval Decision

```
Browser (Approver)
  │
  ├─ POST /api/requests/:id/decision  ──►  authenticate.js
  │                                             │
  │                                        authorize(['activity_incharge',
  │                                                   'year_incharge', 'hod'])
  │                                             │
  │                                   approvalController.decide()
  │                                             │
  │                              Check current status matches caller's stage
  │                                             │
  │                              BEGIN TRANSACTION
  │                              INSERT INTO approvals
  │                              UPDATE requests SET status = ?
  │                              COMMIT
  │                                             │
  └─ 200 OK  ◄──────────────────────────────────┘
```

---

## Authentication

- Users log in with college email and password (`POST /api/auth/login`).
- The server returns a signed JWT containing `userId`, `role`, and (for `student` and `class_teacher` roles) `classId`.
- Every subsequent request must include `Authorization: Bearer <token>`.
- The `authenticate` middleware verifies the token signature and expiry. The `authorize` middleware checks the role claim against the allowed roles for each route.
- Passwords are stored as bcrypt hashes. The plaintext password never leaves the client unencrypted.

> **Recommended improvement:** Replace email/password with Google OAuth using college Google Workspace accounts. This eliminates password management entirely and enforces institutional identity.

---

## Security Considerations

| Concern | Measure |
|---------|---------|
| Broken object-level auth | Every query filters by the authenticated user's role and IDs — students cannot read other students' requests |
| Mass assignment | Controllers explicitly whitelist accepted fields; raw request bodies are never inserted |
| SQL injection | Parameterized queries throughout; no string-concatenated SQL |
| Concurrent approvals | Conditional `UPDATE WHERE status = expected_status` inside a transaction |
| Sensitive data exposure | Class teachers query only returns students from their own `class_id` |

---

## Deployment (Planned)

```
                        ┌─────────────┐
                        │   Browser   │
                        └──────┬──────┘
                               │ HTTPS
                        ┌──────▼──────┐
                        │  Web Server │  (Nginx / static host)
                        │  (React SPA)│
                        └──────┬──────┘
                               │ REST API calls
                        ┌──────▼──────┐
                        │  Node.js    │
                        │  Express    │
                        └──────┬──────┘
                               │
                        ┌──────▼──────┐
                        │   MySQL     │
                        └─────────────┘
```

- Frontend: deployed as a static build (Netlify, Vercel, or Nginx).
- Backend: Node.js process managed by PM2 or deployed as a containerized service.
- Database: hosted MySQL instance (PlanetScale, Railway, or self-hosted).
- Environment variables injected at deploy time — never committed to source control.
