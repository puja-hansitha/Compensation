const db = require('../config/db');

function getForRequest(requestId, classId) {
  const req = db.prepare(
    "SELECT id, purpose, start_date, days FROM requests WHERE id = ? AND status = 'approved'"
  ).get(requestId);
  if (!req) return null;

  // Build date range
  const dates = [];
  for (let i = 0; i < req.days; i++) {
    const d = new Date(req.start_date);
    d.setUTCDate(d.getUTCDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }

  const students = db.prepare(
    `SELECT rs.id AS request_student_id, u.id AS student_id, u.name, u.roll_no
     FROM request_students rs
     JOIN users u ON rs.student_id = u.id
     WHERE rs.request_id = ? AND u.class_id = ?`
  ).all(requestId, classId);

  if (!students.length) {
    return { request_id: requestId, purpose: req.purpose, dates, students: [] };
  }

  const rsIds = students.map(s => s.request_student_id);
  const placeholders = rsIds.map(() => '?').join(',');
  const datePlaceholders = dates.map(() => '?').join(',');

  const attRows = db.prepare(
    `SELECT request_student_id, date FROM attendance
     WHERE request_student_id IN (${placeholders}) AND date IN (${datePlaceholders})`
  ).all(...rsIds, ...dates);

  const marked = {};
  for (const row of attRows) {
    if (!marked[row.request_student_id]) marked[row.request_student_id] = new Set();
    marked[row.request_student_id].add(row.date);
  }

  const studentsWithAttendance = students.map(s => {
    const attendance = {};
    for (const d of dates) {
      attendance[d] = !!(marked[s.request_student_id] && marked[s.request_student_id].has(d));
    }
    return {
      request_student_id: s.request_student_id,
      name:               s.name,
      roll_no:            s.roll_no,
      attendance,
    };
  });

  return { request_id: requestId, purpose: req.purpose, dates, students: studentsWithAttendance };
}

function markPresent(date, presentIds, markedBy) {
  if (!presentIds.length) return 0;
  const ins = db.prepare(
    'INSERT OR IGNORE INTO attendance (request_student_id, date, marked_by) VALUES (?, ?, ?)'
  );
  let marked = 0;
  const doMark = db.transaction(() => {
    for (const rsId of presentIds) {
      const r = ins.run(rsId, date, markedBy);
      marked += r.changes;
    }
  });
  doMark();
  return marked;
}

module.exports = { getForRequest, markPresent };
