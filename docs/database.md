# Database Design

## Overview

The database is MySQL. The schema is normalized to third normal form. All tables use an auto-increment integer primary key named `id`. Foreign keys are enforced at the database level.

---

## Tables

### `departments`

Stores academic departments. Each department has one HOD.

| Column   | Type         | Constraints          | Description              |
|----------|--------------|----------------------|--------------------------|
| id       | INT          | PK, AUTO_INCREMENT   |                          |
| name     | VARCHAR(100) | NOT NULL, UNIQUE     | e.g. "Computer Science"  |
| hod_id   | INT          | FK → users.id        | Current HOD of the dept  |

---

### `classes`

Represents a single section of a year within a department (e.g. CSE Year 2 Section A).

| Column            | Type | Constraints        | Description                        |
|-------------------|------|--------------------|------------------------------------|
| id                | INT  | PK, AUTO_INCREMENT |                                    |
| department_id     | INT  | FK → departments.id, NOT NULL |                       |
| year              | INT  | NOT NULL           | Academic year (1–4)                |
| section           | CHAR(1) | NOT NULL        | e.g. 'A', 'B'                      |
| class_teacher_id  | INT  | FK → users.id      | Assigned class teacher             |
| year_incharge_id  | INT  | FK → users.id      | Year in-charge for this class      |

Unique constraint on `(department_id, year, section)` — prevents duplicate class entries for the same department, year, and section.

---

### `users`

All system users regardless of role. `roll_no` and `class_id` are only populated for students.

| Column         | Type         | Constraints                     | Description                              |
|----------------|--------------|---------------------------------|------------------------------------------|
| id             | INT          | PK, AUTO_INCREMENT              |                                          |
| name           | VARCHAR(150) | NOT NULL                        |                                          |
| email          | VARCHAR(150) | NOT NULL, UNIQUE                | College email address                    |
| password_hash  | VARCHAR(255) | NOT NULL                        | bcrypt hash                              |
| role           | ENUM         | NOT NULL                        | `student`, `activity_incharge`, `year_incharge`, `hod`, `class_teacher`, `admin` |
| roll_no        | VARCHAR(20)  | UNIQUE, NULL                    | Students only                            |
| class_id       | INT          | FK → classes.id, NULL           | Students only                            |
| is_active      | BOOLEAN      | NOT NULL, DEFAULT TRUE          | Set to false on account deactivation; deactivated users cannot log in |
| created_at     | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP       |                                          |

---

### `requests`

One row per compensation request. Each request is submitted by one student on behalf of a team.

| Column               | Type         | Constraints              | Description                                              |
|----------------------|--------------|--------------------------|----------------------------------------------------------|
| id                   | INT          | PK, AUTO_INCREMENT       |                                                          |
| created_by           | INT          | FK → users.id, NOT NULL  | Student who submitted                                    |
| department_id        | INT          | FK → departments.id, NOT NULL | Department of the event                             |
| activity_incharge_id | INT          | FK → users.id, NOT NULL  | Activity in-charge chosen at submission                  |
| purpose              | VARCHAR(255) | NOT NULL                 | Event name / purpose                                     |
| start_date           | DATE         | NOT NULL                 |                                                          |
| days                 | INT          | NOT NULL, DEFAULT 1      | Number of days                                           |
| start_time           | TIME         | NOT NULL                 |                                                          |
| end_time             | TIME         | NOT NULL                 |                                                          |
| status               | ENUM         | NOT NULL, DEFAULT 'pending_activity' | `pending_activity`, `pending_final`, `approved`, `rejected` |
| undertaking_accepted | BOOLEAN      | NOT NULL, DEFAULT FALSE  | Student accepted the declaration                         |
| undertaking_at       | TIMESTAMP    | NULL                     | Timestamp of acceptance                                  |
| created_at           | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP |                                                         |
| updated_at           | TIMESTAMP    | ON UPDATE CURRENT_TIMESTAMP |                                                       |

> `department_id` is stored directly on the request so it is queryable without joining through participants.

> `end_date` is not stored as a separate column. It is derived as `start_date + INTERVAL (days - 1) DAY` wherever a date range is needed (e.g. attendance validation). `days` must be ≥ 1, enforced by a CHECK constraint in the schema.

---

### `request_students`

Links participants to a request. A student can appear on multiple requests (different events).

| Column     | Type | Constraints              | Description |
|------------|------|--------------------------|-------------|
| id         | INT  | PK, AUTO_INCREMENT       |             |
| request_id | INT  | FK → requests.id, NOT NULL |           |
| student_id | INT  | FK → users.id, NOT NULL  |             |

Unique constraint on `(request_id, student_id)` — a student cannot appear twice on the same request.

---

### `approvals`

Immutable audit log. One row per approval action. Stage 1 = activity in-charge; stage 2 = year in-charge or HOD.

| Column      | Type         | Constraints              | Description                                |
|-------------|--------------|--------------------------|--------------------------------------------|
| id          | INT          | PK, AUTO_INCREMENT       |                                            |
| request_id  | INT          | FK → requests.id, NOT NULL |                                          |
| approver_id | INT          | FK → users.id, NOT NULL  |                                            |
| stage       | INT          | NOT NULL                 | `1` or `2`                                 |
| decision    | ENUM         | NOT NULL                 | `approved`, `rejected`                     |
| reason      | TEXT         | NULL                     | Required when decision is `rejected`       |
| decided_at  | TIMESTAMP    | DEFAULT CURRENT_TIMESTAMP |                                           |

Records are never updated. A new row is inserted for each resubmission cycle.

Index on `request_id` — approval lookups always filter by request; without this index every query does a full table scan.

---

### `attendance`

One row per student per day for an approved request.

| Column             | Type      | Constraints                        | Description                     |
|--------------------|-----------|------------------------------------|---------------------------------|
| id                 | INT       | PK, AUTO_INCREMENT                 |                                 |
| request_student_id | INT       | FK → request_students.id, NOT NULL |                                 |
| date               | DATE      | NOT NULL                           | Must fall within the request's date range (enforced at application layer) |
| marked_by          | INT       | FK → users.id, NOT NULL            | Class teacher                   |
| marked_at          | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP          |                                 |

Unique constraint on `(request_student_id, date)` — attendance can only be marked once per student per day.

Index on `request_student_id` — attendance lookups always filter by participant; without this index every query does a full table scan.

---

## Entity Relationships

```
departments ──< classes
departments ──< requests
users (hod) ──< departments.hod_id
users (staff) ──< classes.class_teacher_id
users (staff) ──< classes.year_incharge_id
users (student) ──< requests.created_by
users (staff) ──< requests.activity_incharge_id
requests ──< request_students >── users (students)
requests ──< approvals >── users (approvers)
request_students ──< attendance
```

---

## Schema SQL

```sql
CREATE DATABASE IF NOT EXISTS compensation_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE compensation_db;

CREATE TABLE departments (
  id      INT AUTO_INCREMENT PRIMARY KEY,
  name    VARCHAR(100) NOT NULL UNIQUE,
  hod_id  INT NULL
);

CREATE TABLE classes (
  id                INT AUTO_INCREMENT PRIMARY KEY,
  department_id     INT NOT NULL,
  year              INT NOT NULL,
  section           CHAR(1) NOT NULL,
  class_teacher_id  INT NULL,
  year_incharge_id  INT NULL,
  UNIQUE KEY uq_class (department_id, year, section),
  FOREIGN KEY (department_id) REFERENCES departments(id)
);

CREATE TABLE users (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(150) NOT NULL,
  email          VARCHAR(150) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('student','activity_incharge','year_incharge','hod','class_teacher','admin') NOT NULL,
  roll_no        VARCHAR(20) UNIQUE NULL,
  class_id       INT NULL,
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (class_id) REFERENCES classes(id)
);

ALTER TABLE departments ADD FOREIGN KEY (hod_id) REFERENCES users(id);
ALTER TABLE classes ADD FOREIGN KEY (class_teacher_id) REFERENCES users(id);
ALTER TABLE classes ADD FOREIGN KEY (year_incharge_id) REFERENCES users(id);

CREATE TABLE requests (
  id                    INT AUTO_INCREMENT PRIMARY KEY,
  created_by            INT NOT NULL,
  department_id         INT NOT NULL,
  activity_incharge_id  INT NOT NULL,
  purpose               VARCHAR(255) NOT NULL,
  start_date            DATE NOT NULL,
  days                  INT NOT NULL DEFAULT 1 CHECK (days >= 1),
  start_time            TIME NOT NULL,
  end_time              TIME NOT NULL,
  status                ENUM('pending_activity','pending_final','approved','rejected') NOT NULL DEFAULT 'pending_activity',
  undertaking_accepted  BOOLEAN NOT NULL DEFAULT FALSE,
  undertaking_at        TIMESTAMP NULL,
  created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id),
  FOREIGN KEY (department_id) REFERENCES departments(id),
  FOREIGN KEY (activity_incharge_id) REFERENCES users(id)
);

CREATE TABLE request_students (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  request_id  INT NOT NULL,
  student_id  INT NOT NULL,
  UNIQUE KEY uq_request_student (request_id, student_id),
  FOREIGN KEY (request_id) REFERENCES requests(id),
  FOREIGN KEY (student_id) REFERENCES users(id)
);

CREATE TABLE approvals (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  request_id   INT NOT NULL,
  approver_id  INT NOT NULL,
  stage        INT NOT NULL CHECK (stage IN (1, 2)),
  decision     ENUM('approved','rejected') NOT NULL,
  reason       TEXT NULL,
  decided_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_approvals_request_id (request_id),
  FOREIGN KEY (request_id) REFERENCES requests(id),
  FOREIGN KEY (approver_id) REFERENCES users(id)
);

CREATE TABLE attendance (
  id                  INT AUTO_INCREMENT PRIMARY KEY,
  request_student_id  INT NOT NULL,
  date                DATE NOT NULL,
  marked_by           INT NOT NULL,
  marked_at           TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_attendance (request_student_id, date),
  INDEX idx_attendance_request_student_id (request_student_id),
  FOREIGN KEY (request_student_id) REFERENCES request_students(id),
  FOREIGN KEY (marked_by) REFERENCES users(id)
);
```
