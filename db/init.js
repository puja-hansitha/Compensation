/**
 * db/init.js
 * Creates the SQLite database, runs the schema, and seeds sample data.
 * Safe to call multiple times — uses CREATE TABLE IF NOT EXISTS and INSERT OR IGNORE.
 */
const path   = require('path');
const fs     = require('fs');
// Resolve bcryptjs from the server's node_modules (db/ sits next to server/)
const bcrypt = require(path.join(__dirname, '../server/node_modules/bcryptjs'));

const DB_PATH     = process.env.DB_PATH || path.join(__dirname, 'compensation.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sqlite.sql');

function initDb() {
  const Database = require(path.join(__dirname, '../server/node_modules/better-sqlite3'));
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = OFF'); // off during schema creation to avoid ordering issues

  // Run schema
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);

  db.pragma('foreign_keys = ON');

  // Check if already seeded
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) {
    console.log('Database already seeded, skipping.');
    db.close();
    return;
  }

  // All seed users share this password: "password"
  const hash = bcrypt.hashSync('password', 10);

  const seedTransaction = db.transaction(() => {
    // Departments (no hod yet)
    db.prepare("INSERT OR IGNORE INTO departments (id, name) VALUES (1, 'Computer Science')").run();
    db.prepare("INSERT OR IGNORE INTO departments (id, name) VALUES (2, 'Electronics')").run();
    db.prepare("INSERT OR IGNORE INTO departments (id, name) VALUES (3, 'Mechanical')").run();

    // Classes (no teacher/incharge yet)
    db.prepare("INSERT OR IGNORE INTO classes (id, department_id, year, section) VALUES (1, 1, 2, 'A')").run();
    db.prepare("INSERT OR IGNORE INTO classes (id, department_id, year, section) VALUES (2, 1, 2, 'B')").run();
    db.prepare("INSERT OR IGNORE INTO classes (id, department_id, year, section) VALUES (3, 1, 3, 'A')").run();
    db.prepare("INSERT OR IGNORE INTO classes (id, department_id, year, section) VALUES (4, 2, 2, 'A')").run();
    db.prepare("INSERT OR IGNORE INTO classes (id, department_id, year, section) VALUES (5, 3, 2, 'A')").run();

    const insUser = db.prepare(`
      INSERT OR IGNORE INTO users (id, name, email, password_hash, role, roll_no, class_id, is_active)
      VALUES (@id, @name, @email, @hash, @role, @roll_no, @class_id, 1)
    `);

    // Staff
    insUser.run({ id:1,  name:'Admin User',         email:'admin@college.edu',     hash, role:'admin',             roll_no:null, class_id:null });
    insUser.run({ id:2,  name:'Dr. Ramesh Kumar',   email:'hod.cse@college.edu',   hash, role:'hod',               roll_no:null, class_id:null });
    insUser.run({ id:3,  name:'Dr. Priya Nair',     email:'hod.ece@college.edu',   hash, role:'hod',               roll_no:null, class_id:null });
    insUser.run({ id:4,  name:'Dr. Suresh Babu',    email:'hod.mech@college.edu',  hash, role:'hod',               roll_no:null, class_id:null });
    insUser.run({ id:5,  name:'Prof. Arun Sharma',  email:'activity1@college.edu', hash, role:'activity_incharge', roll_no:null, class_id:null });
    insUser.run({ id:6,  name:'Prof. Meena Reddy',  email:'activity2@college.edu', hash, role:'activity_incharge', roll_no:null, class_id:null });
    insUser.run({ id:7,  name:'Dr. Kavitha Rao',    email:'yi.cse2@college.edu',   hash, role:'year_incharge',     roll_no:null, class_id:null });
    insUser.run({ id:8,  name:'Dr. Venkat Prasad',  email:'yi.cse3@college.edu',   hash, role:'year_incharge',     roll_no:null, class_id:null });
    insUser.run({ id:9,  name:'Prof. Deepa Menon',  email:'ct.cse2a@college.edu',  hash, role:'class_teacher',     roll_no:null, class_id:null });
    insUser.run({ id:10, name:'Prof. Rajan Pillai', email:'ct.cse2b@college.edu',  hash, role:'class_teacher',     roll_no:null, class_id:null });
    insUser.run({ id:11, name:'Prof. Latha Iyer',   email:'ct.cse3a@college.edu',  hash, role:'class_teacher',     roll_no:null, class_id:null });

    // Wire up departments
    db.prepare('UPDATE departments SET hod_id = 2 WHERE id = 1').run();
    db.prepare('UPDATE departments SET hod_id = 3 WHERE id = 2').run();
    db.prepare('UPDATE departments SET hod_id = 4 WHERE id = 3').run();

    // Wire up classes
    db.prepare('UPDATE classes SET class_teacher_id = 9,  year_incharge_id = 7 WHERE id = 1').run();
    db.prepare('UPDATE classes SET class_teacher_id = 10, year_incharge_id = 7 WHERE id = 2').run();
    db.prepare('UPDATE classes SET class_teacher_id = 11, year_incharge_id = 8 WHERE id = 3').run();

    // Students
    insUser.run({ id:12, name:'Arjun Krishnan',    email:'s.arjun@college.edu',  hash, role:'student', roll_no:'22CS001', class_id:1 });
    insUser.run({ id:13, name:'Divya Subramaniam', email:'s.divya@college.edu',  hash, role:'student', roll_no:'22CS002', class_id:1 });
    insUser.run({ id:14, name:'Kiran Babu',        email:'s.kiran@college.edu',  hash, role:'student', roll_no:'22CS003', class_id:1 });
    insUser.run({ id:15, name:'Nithya Devi',       email:'s.nithya@college.edu', hash, role:'student', roll_no:'22CS004', class_id:1 });
    insUser.run({ id:16, name:'Rahul Verma',       email:'s.rahul@college.edu',  hash, role:'student', roll_no:'22CS005', class_id:2 });
    insUser.run({ id:17, name:'Sneha Pillai',      email:'s.sneha@college.edu',  hash, role:'student', roll_no:'22CS006', class_id:2 });
    insUser.run({ id:18, name:'Ajay Nambiar',      email:'s.ajay@college.edu',   hash, role:'student', roll_no:'22CS007', class_id:2 });
    insUser.run({ id:19, name:'Pooja Rajan',       email:'s.pooja@college.edu',  hash, role:'student', roll_no:'21CS001', class_id:3 });
    insUser.run({ id:20, name:'Vishnu Mohan',      email:'s.vishnu@college.edu', hash, role:'student', roll_no:'21CS002', class_id:3 });
    insUser.run({ id:21, name:'Anjali Menon',      email:'s.anjali@college.edu', hash, role:'student', roll_no:'21CS003', class_id:3 });

    const now = new Date().toISOString();

    // Request 1: pending_activity
    db.prepare(`INSERT OR IGNORE INTO requests (id,created_by,department_id,activity_incharge_id,purpose,start_date,days,start_time,end_time,status,undertaking_accepted,undertaking_at)
      VALUES (1,12,1,5,'TechFest 2027 - Hackathon','2027-01-15',2,'09:00','18:00','pending_activity',1,?)`).run(now);
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (1,12)").run();
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (1,13)").run();
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (1,14)").run();

    // Request 2: pending_final (stage 1 approved)
    db.prepare(`INSERT OR IGNORE INTO requests (id,created_by,department_id,activity_incharge_id,purpose,start_date,days,start_time,end_time,status,undertaking_accepted,undertaking_at)
      VALUES (2,13,1,5,'IEEE Student Conference','2027-01-20',1,'10:00','17:00','pending_final',1,?)`).run(now);
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (2,13)").run();
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (2,15)").run();
    db.prepare("INSERT OR IGNORE INTO approvals (request_id,approver_id,stage,decision,reason,decided_at) VALUES (2,5,1,'approved',NULL,?)").run(now);

    // Request 3: approved, attendance partially marked
    db.prepare(`INSERT OR IGNORE INTO requests (id,created_by,department_id,activity_incharge_id,purpose,start_date,days,start_time,end_time,status,undertaking_accepted,undertaking_at)
      VALUES (3,16,1,6,'Smart India Hackathon 2026','2026-12-10',2,'09:00','20:00','approved',1,'2026-12-05T10:00:00.000Z')`).run();
    db.prepare("INSERT OR IGNORE INTO request_students (id,request_id,student_id) VALUES (10,3,16)").run();
    db.prepare("INSERT OR IGNORE INTO request_students (id,request_id,student_id) VALUES (11,3,17)").run();
    db.prepare("INSERT OR IGNORE INTO approvals (request_id,approver_id,stage,decision,reason,decided_at) VALUES (3,6,1,'approved',NULL,'2026-12-06T09:30:00.000Z')").run();
    db.prepare("INSERT OR IGNORE INTO approvals (request_id,approver_id,stage,decision,reason,decided_at) VALUES (3,7,2,'approved',NULL,'2026-12-07T11:00:00.000Z')").run();
    db.prepare("INSERT OR IGNORE INTO attendance (request_student_id,date,marked_by) VALUES (10,'2026-12-10',10)").run();
    db.prepare("INSERT OR IGNORE INTO attendance (request_student_id,date,marked_by) VALUES (11,'2026-12-10',10)").run();
    db.prepare("INSERT OR IGNORE INTO attendance (request_student_id,date,marked_by) VALUES (10,'2026-12-11',10)").run();

    // Request 4: rejected
    db.prepare(`INSERT OR IGNORE INTO requests (id,created_by,department_id,activity_incharge_id,purpose,start_date,days,start_time,end_time,status,undertaking_accepted,undertaking_at)
      VALUES (4,19,1,5,'Cultural Fest Performance','2027-02-01',1,'10:00','16:00','rejected',1,?)`).run(now);
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (4,19)").run();
    db.prepare("INSERT OR IGNORE INTO request_students (request_id,student_id) VALUES (4,20)").run();
    db.prepare("INSERT OR IGNORE INTO approvals (request_id,approver_id,stage,decision,reason,decided_at) VALUES (4,5,1,'rejected','Cultural activities are outside the scope of academic compensation.',?)").run(now);
  });

  seedTransaction();
  console.log('Database initialised and seeded successfully.');
  db.close();
}

module.exports = initDb;

// Allow running directly: node db/init.js
if (require.main === module) {
  initDb();
}
