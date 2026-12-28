const pool = require('../config/db');

/**
 * Get all participants for an approved request, filtered to the class teacher's class.
 * Also fetches existing attendance records for each student.
 */
async function getForRequest(requestId, classId) {
  // Fetch request meta
  const [[req]] = await pool.query(
    'SELECT id, purpose, start_date, days FROM requests WHERE id = ? AND status = ?',
    [requestId, 'approved']
  );
  if (!req) return null;

  // Build the date range array
  const dates = [];
  for (let i = 0; i < req.days; i++) {
    const d = new Date(req.start_date);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }

  // Participants in this teacher's class
  const [students] = await pool.query(
    `SELECT rs.id AS request_student_id, u.id AS student_id, u.name, u.roll_no
     FROM request_students rs
     JOIN users u ON rs.student_id = u.id
     WHERE rs.request_id = ? AND u.class_id = ?`,
    [requestId, classId]
  );

  if (!students.length) return { request_id: requestId, purpose: req.purpose, dates, students: [] };

  // Fetch existing attendance for these participants
  const rsIds = students.map(s => s.request_student_id);
  const [attRows] = await pool.query(
    `SELECT request_student_id, date FROM attendance
     WHERE request_student_id IN (?) AND date IN (?)`,
    [rsIds, dates]
  );

  // Build lookup: rsId → Set<date>
  const marked = {};
  for (const row of attRows) {
    if (!marked[row.request_student_id]) marked[row.request_student_id] = new Set();
    marked[row.request_student_id].add(row.date.toISOString ? row.date.toISOString().slice(0, 10) : String(row.date).slice(0, 10));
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

/**
 * Mark a list of request_student_ids as present on a given date.
 * Uses INSERT IGNORE for idempotency.
 */
async function markPresent(date, presentIds, markedBy) {
  if (!presentIds.length) return 0;

  let marked = 0;
  for (const rsId of presentIds) {
    const [result] = await pool.query(
      'INSERT IGNORE INTO attendance (request_student_id, date, marked_by) VALUES (?, ?, ?)',
      [rsId, date, markedBy]
    );
    marked += result.affectedRows;
  }
  return marked;
}

module.exports = { getForRequest, markPresent };
