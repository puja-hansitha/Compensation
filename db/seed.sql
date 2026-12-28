-- Seed data for compensation_db
-- All users have password: password
-- bcrypt hash of 'password' (cost 10): $2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y
USE compensation_db;

-- ----------------------------------------------------------------
-- Departments (hod_id set after users are inserted)
-- ----------------------------------------------------------------
INSERT INTO departments (id, name, hod_id) VALUES
  (1, 'Computer Science', NULL),
  (2, 'Electronics',      NULL),
  (3, 'Mechanical',       NULL);

-- ----------------------------------------------------------------
-- Classes (class_teacher_id and year_incharge_id set after users)
-- ----------------------------------------------------------------
INSERT INTO classes (id, department_id, year, section, class_teacher_id, year_incharge_id) VALUES
  (1, 1, 2, 'A', NULL, NULL),
  (2, 1, 2, 'B', NULL, NULL),
  (3, 1, 3, 'A', NULL, NULL),
  (4, 2, 2, 'A', NULL, NULL),
  (5, 3, 2, 'A', NULL, NULL);

-- ----------------------------------------------------------------
-- Staff users (no class_id)
-- ----------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role, roll_no, class_id, is_active) VALUES
  -- Admin
  (1,  'Admin User',         'admin@college.edu',     '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'admin',             NULL, NULL, TRUE),
  -- HODs
  (2,  'Dr. Ramesh Kumar',   'hod.cse@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'hod',               NULL, NULL, TRUE),
  (3,  'Dr. Priya Nair',     'hod.ece@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'hod',               NULL, NULL, TRUE),
  (4,  'Dr. Suresh Babu',    'hod.mech@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'hod',               NULL, NULL, TRUE),
  -- Activity In-charges
  (5,  'Prof. Arun Sharma',  'activity1@college.edu', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'activity_incharge', NULL, NULL, TRUE),
  (6,  'Prof. Meena Reddy',  'activity2@college.edu', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'activity_incharge', NULL, NULL, TRUE),
  -- Year In-charges
  (7,  'Dr. Kavitha Rao',    'yi.cse2@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'year_incharge',     NULL, NULL, TRUE),
  (8,  'Dr. Venkat Prasad',  'yi.cse3@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'year_incharge',     NULL, NULL, TRUE),
  -- Class Teachers
  (9,  'Prof. Deepa Menon',  'ct.cse2a@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'class_teacher',     NULL, NULL, TRUE),
  (10, 'Prof. Rajan Pillai', 'ct.cse2b@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'class_teacher',     NULL, NULL, TRUE),
  (11, 'Prof. Latha Iyer',   'ct.cse3a@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'class_teacher',     NULL, NULL, TRUE);

-- ----------------------------------------------------------------
-- Wire up departments and classes now that users exist
-- ----------------------------------------------------------------
UPDATE departments SET hod_id = 2 WHERE id = 1;
UPDATE departments SET hod_id = 3 WHERE id = 2;
UPDATE departments SET hod_id = 4 WHERE id = 3;

UPDATE classes SET class_teacher_id = 9,  year_incharge_id = 7 WHERE id = 1; -- CSE 2A
UPDATE classes SET class_teacher_id = 10, year_incharge_id = 7 WHERE id = 2; -- CSE 2B
UPDATE classes SET class_teacher_id = 11, year_incharge_id = 8 WHERE id = 3; -- CSE 3A

-- ----------------------------------------------------------------
-- Student users (class_id required)
-- ----------------------------------------------------------------
INSERT INTO users (id, name, email, password_hash, role, roll_no, class_id, is_active) VALUES
  -- CSE 2A (class_id=1)
  (12, 'Arjun Krishnan',   's.arjun@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS001', 1, TRUE),
  (13, 'Divya Subramaniam','s.divya@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS002', 1, TRUE),
  (14, 'Kiran Babu',       's.kiran@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS003', 1, TRUE),
  (15, 'Nithya Devi',      's.nithya@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS004', 1, TRUE),
  -- CSE 2B (class_id=2)
  (16, 'Rahul Verma',      's.rahul@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS005', 2, TRUE),
  (17, 'Sneha Pillai',     's.sneha@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS006', 2, TRUE),
  (18, 'Ajay Nambiar',     's.ajay@college.edu',    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '22CS007', 2, TRUE),
  -- CSE 3A (class_id=3)
  (19, 'Pooja Rajan',      's.pooja@college.edu',   '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '21CS001', 3, TRUE),
  (20, 'Vishnu Mohan',     's.vishnu@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '21CS002', 3, TRUE),
  (21, 'Anjali Menon',     's.anjali@college.edu',  '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lh3y', 'student', '21CS003', 3, TRUE);

-- ----------------------------------------------------------------
-- Request 1: pending_activity (waiting for activity in-charge)
-- Submitted by Arjun (12), team: Arjun + Divya + Kiran
-- ----------------------------------------------------------------
INSERT INTO requests (id, created_by, department_id, activity_incharge_id, purpose, start_date, days, start_time, end_time, status, undertaking_accepted, undertaking_at)
VALUES (1, 12, 1, 5, 'TechFest 2027 - Hackathon', '2027-01-15', 2, '09:00:00', '18:00:00', 'pending_activity', TRUE, NOW());

INSERT INTO request_students (request_id, student_id) VALUES
  (1, 12), (1, 13), (1, 14);

-- ----------------------------------------------------------------
-- Request 2: pending_final (stage 1 approved, waiting for year in-charge/HOD)
-- Submitted by Divya (13), team: Divya + Nithya
-- ----------------------------------------------------------------
INSERT INTO requests (id, created_by, department_id, activity_incharge_id, purpose, start_date, days, start_time, end_time, status, undertaking_accepted, undertaking_at)
VALUES (2, 13, 1, 5, 'IEEE Student Conference', '2027-01-20', 1, '10:00:00', '17:00:00', 'pending_final', TRUE, NOW());

INSERT INTO request_students (request_id, student_id) VALUES
  (2, 13), (2, 15);

INSERT INTO approvals (request_id, approver_id, stage, decision, reason, decided_at)
VALUES (2, 5, 1, 'approved', NULL, NOW());

-- ----------------------------------------------------------------
-- Request 3: approved — full chain, attendance partially marked
-- Submitted by Rahul (16), team: Rahul + Sneha
-- ----------------------------------------------------------------
INSERT INTO requests (id, created_by, department_id, activity_incharge_id, purpose, start_date, days, start_time, end_time, status, undertaking_accepted, undertaking_at)
VALUES (3, 16, 1, 6, 'Smart India Hackathon 2026', '2026-12-10', 2, '09:00:00', '20:00:00', 'approved', TRUE, '2026-12-05 10:00:00');

INSERT INTO request_students (id, request_id, student_id) VALUES
  (10, 3, 16),
  (11, 3, 17);

INSERT INTO approvals (request_id, approver_id, stage, decision, reason, decided_at) VALUES
  (3, 6, 1, 'approved', NULL, '2026-12-06 09:30:00'),
  (3, 7, 2, 'approved', NULL, '2026-12-07 11:00:00');

-- Attendance: day 1 both present, day 2 only Rahul
INSERT INTO attendance (request_student_id, date, marked_by) VALUES
  (10, '2026-12-10', 10),
  (11, '2026-12-10', 10),
  (10, '2026-12-11', 10);

-- ----------------------------------------------------------------
-- Request 4: rejected (by activity in-charge)
-- Submitted by Pooja (19)
-- ----------------------------------------------------------------
INSERT INTO requests (id, created_by, department_id, activity_incharge_id, purpose, start_date, days, start_time, end_time, status, undertaking_accepted, undertaking_at)
VALUES (4, 19, 1, 5, 'Cultural Fest Performance', '2027-02-01', 1, '10:00:00', '16:00:00', 'rejected', TRUE, NOW());

INSERT INTO request_students (request_id, student_id) VALUES
  (4, 19), (4, 20);

INSERT INTO approvals (request_id, approver_id, stage, decision, reason, decided_at)
VALUES (4, 5, 1, 'rejected', 'Cultural activities are outside the scope of academic compensation.', NOW());
