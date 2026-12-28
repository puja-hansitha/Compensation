# Workflow & Roles

## Overview

The Digital Compensation Form replaces a four-step paper signing process with an online two-stage approval workflow. Every action is timestamped and attributed to a specific user, creating a complete audit trail.

---

## Roles

### Student

Creates and manages compensation requests on behalf of a team.

**Can:**
- Submit a new request with a participant list
- Track the status of their requests in real time
- View the rejection reason when a request is declined
- Edit and resubmit a rejected request
- View their own request history

**Cannot:**
- Edit a request once it has been submitted (unless it was rejected)
- See requests submitted by other students
- Approve or mark attendance

---

### Activity In-charge

The staff member responsible for the event (e.g. a club coordinator or faculty mentor). Acts as the first approver.

**Can:**
- See all pending requests assigned to them
- Approve or reject with a reason
- View history of their decisions

**Cannot:**
- Act on a request not assigned to them
- Act at stage 2

---

### Year In-charge

The faculty in-charge assigned to one or more classes (stored as `year_incharge_id` on the `classes` table). Acts as the second approver when all participants share the same year in-charge.

**Can:**
- See all requests at `pending_final` stage within their department/year
- Approve or reject with a reason

**Cannot:**
- Act before the activity in-charge has approved (stage 1 must complete first)
- Act on a request where a HOD has already decided

---

### HOD

Head of Department. Acts as an alternative second approver. Used instead of the year in-charge when a team spans multiple years.

**Can:**
- See all requests at `pending_final` stage within their department
- Approve or reject with a reason

**Cannot:**
- Act before stage 1 is complete
- Act on a request where the year in-charge has already decided

---

### Class Teacher

Marks attendance for approved students in their own class.

**Can:**
- View all approved requests that contain students from their class
- Mark attendance per student per day
- View previously marked attendance

**Cannot:**
- See students from other classes, even on the same request
- Mark attendance until a request is fully approved
- Approve or reject requests

---

### Admin

Manages the system configuration.

**Can:**
- Create, update, and deactivate user accounts
- Assign roles
- Create and configure classes (assign class teachers, year in-charges)
- View all requests across all departments

---

## Approval Workflow

### Step-by-step

```
1. Student submits request
        │
        ▼
   status: pending_activity
        │
2. Activity in-charge reviews
        │
   ┌────┴────┐
Rejects    Approves
   │           │
   ▼           ▼
Rejected   status: pending_final
   │           │
Student    3. Year in-charge OR HOD reviews
resubmits       │
   │       ┌────┴────┐
   │    Rejects    Approves
   │       │           │
   │       ▼           ▼
   │    Rejected    status: approved
   │       │           │
   └───────┘      4. Class teacher marks attendance
```

---

### Status Reference

| Status             | Meaning                                           | Who acts next                   |
|--------------------|---------------------------------------------------|---------------------------------|
| `pending_activity` | Submitted; waiting for activity in-charge         | Activity in-charge              |
| `pending_final`    | Stage 1 approved; waiting for final approval      | Year in-charge or HOD           |
| `approved`         | Fully approved                                    | Class teacher (marks attendance)|
| `rejected`         | Declined at any stage                             | Student (can resubmit)          |

---

### Stage 2 Routing Rules

The year in-charge is stored per class (`year_incharge_id` on the `classes` table), not per year. Routing is determined by looking at the classes of all participants in the request.

| Participant profile                                          | Stage 2 approver |
|--------------------------------------------------------------|------------------|
| All participants from the same class                         | Year in-charge of that class |
| Participants from different classes that share a year_incharge | Year in-charge shared by those classes |
| Participants whose classes have different year_incharges, or who span multiple years | HOD of the department |

Both the year in-charge (where applicable) and HOD are notified at stage 2. The first one to act closes the decision for the other. If one has already decided, the second approver sees the request as already decided and cannot act.

---

### Resubmission Rules

A student may edit and resubmit a rejected request. When they do:

- The request returns to `pending_activity` status.
- A new approval cycle begins from stage 1.
- The previous rejection is preserved in the `approvals` audit log.
- The same or a different activity in-charge can be selected.
- Participants can be changed, but approved requests cannot be edited at all.

---

## State Machine

```
                    ┌──────────────────────┐
              ┌────►│   pending_activity   │◄──── resubmit
              │     └──────────┬───────────┘
              │                │ activity_incharge: approve
              │                ▼
              │     ┌──────────────────────┐
              │     │    pending_final      │
              │     └──────┬───────┬───────┘
              │            │       │
              │          approve  reject
              │  (year_incharge   (year_incharge
              │    or hod)          or hod)
              │            │       │
              │            ▼       ▼
              │     ┌──────────┐  ┌──────────────────────┐
              │     │ approved │  │       rejected        │
              │     └──────────┘  └──────────────────────┘
              │                            │
              │     activity_incharge:     │
              └────────────────── resubmit ┘
```

**Transitions:**

| From               | Action                            | To                 |
|--------------------|-----------------------------------|--------------------|
| `pending_activity` | Activity in-charge approves       | `pending_final`    |
| `pending_activity` | Activity in-charge rejects        | `rejected`         |
| `pending_final`    | Year in-charge or HOD approves    | `approved`         |
| `pending_final`    | Year in-charge or HOD rejects     | `rejected`         |
| `rejected`         | Student resubmits                 | `pending_activity` |
| `approved`         | — (terminal; no further changes)  | —                  |

---

## Undertaking Declaration

When a student submits a request, they must check a box accepting the undertaking:

> *"I confirm that participation in this event is voluntary. I understand that I am responsible for making up any academic work missed during my absence, and that attendance will only be granted if this request is approved."*

This replaces the student's physical signature on the paper form. The acceptance is recorded as `undertaking_accepted = true` with a timestamp (`undertaking_at`) in the `requests` table.

---

## Concurrency

If two stage-2 approvers attempt to act simultaneously:

1. The first request to reach the database executes `UPDATE requests SET status = 'approved' WHERE id = ? AND status = 'pending_final'` inside a transaction.
2. The row is updated and the approval is inserted.
3. The second request finds `status ≠ 'pending_final'`, the update affects 0 rows, and the API returns `409 Conflict`.

This ensures exactly one decision is recorded regardless of concurrent submissions.
