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
