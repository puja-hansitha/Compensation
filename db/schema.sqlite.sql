PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  name    TEXT    NOT NULL UNIQUE,
  hod_id  INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS classes (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  department_id     INTEGER NOT NULL REFERENCES departments(id),
  year              INTEGER NOT NULL,
  section           TEXT    NOT NULL CHECK(length(section) = 1),
  class_teacher_id  INTEGER REFERENCES users(id),
  year_incharge_id  INTEGER REFERENCES users(id),
  UNIQUE(department_id, year, section)
);

CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT    NOT NULL,
  email          TEXT    NOT NULL UNIQUE,
  password_hash  TEXT    NOT NULL,
  role           TEXT    NOT NULL CHECK(role IN ('student','activity_incharge','year_incharge','hod','class_teacher','event_coordinator','admin')),
  roll_no        TEXT    UNIQUE,
  class_id       INTEGER REFERENCES classes(id),
  is_active      INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS requests (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  created_by            INTEGER NOT NULL REFERENCES users(id),
  department_id         INTEGER NOT NULL REFERENCES departments(id),
  activity_incharge_id  INTEGER NOT NULL REFERENCES users(id),
  event_coordinator_id  INTEGER REFERENCES users(id),
  purpose               TEXT    NOT NULL,
  start_date            TEXT    NOT NULL,
  days                  INTEGER NOT NULL DEFAULT 1 CHECK(days >= 1),
  start_time            TEXT    NOT NULL,
  end_time              TEXT    NOT NULL,
  status                TEXT    NOT NULL DEFAULT 'pending_activity'
                                CHECK(status IN ('pending_activity','pending_final','pending_coordinator','approved','rejected')),
  undertaking_accepted  INTEGER NOT NULL DEFAULT 0,
  undertaking_at        TEXT,
  created_at            TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at            TEXT
);

CREATE TABLE IF NOT EXISTS request_students (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  INTEGER NOT NULL REFERENCES requests(id),
  student_id  INTEGER NOT NULL REFERENCES users(id),
  UNIQUE(request_id, student_id)
);

CREATE TABLE IF NOT EXISTS approvals (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id   INTEGER NOT NULL REFERENCES requests(id),
  approver_id  INTEGER NOT NULL REFERENCES users(id),
  stage        INTEGER NOT NULL CHECK(stage IN (1, 2, 3)),
  decision     TEXT    NOT NULL CHECK(decision IN ('approved','rejected')),
  reason       TEXT,
  decided_at   TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_approvals_request_id ON approvals(request_id);

CREATE TABLE IF NOT EXISTS attendance (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  request_student_id  INTEGER NOT NULL REFERENCES request_students(id),
  date                TEXT    NOT NULL,
  marked_by           INTEGER NOT NULL REFERENCES users(id),
  marked_at           TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(request_student_id, date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_rs_id ON attendance(request_student_id);

CREATE TABLE IF NOT EXISTS acknowledgements (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  INTEGER NOT NULL REFERENCES requests(id),
  teacher_id  INTEGER NOT NULL REFERENCES users(id),
  noted_at    TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(request_id, teacher_id)
);

CREATE INDEX IF NOT EXISTS idx_ack_request_id ON acknowledgements(request_id);
