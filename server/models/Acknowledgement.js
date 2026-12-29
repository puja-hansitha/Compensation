const db = require('../config/db');

/**
 * Insert an acknowledgement. If the teacher already noted this request,
 * the INSERT OR IGNORE is a no-op and we still return success.
 */
function acknowledge(request_id, teacher_id) {
  db.prepare(
    'INSERT OR IGNORE INTO acknowledgements (request_id, teacher_id) VALUES (?, ?)'
  ).run(request_id, teacher_id);
  return db.prepare(
    'SELECT id, noted_at FROM acknowledgements WHERE request_id = ? AND teacher_id = ?'
  ).get(request_id, teacher_id);
}

/**
 * Returns the noted_at timestamp if this teacher has acknowledged this request,
 * null otherwise.
 */
function getAck(request_id, teacher_id) {
  const row = db.prepare(
    'SELECT noted_at FROM acknowledgements WHERE request_id = ? AND teacher_id = ?'
  ).get(request_id, teacher_id);
  return row ? row.noted_at : null;
}

/**
 * Returns a Set of request_ids acknowledged by this teacher, filtered to the
 * provided list of request_ids (avoids a full table scan).
 */
function getAckedSet(request_ids, teacher_id) {
  if (!request_ids.length) return new Set();
  const ph   = request_ids.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT request_id FROM acknowledgements WHERE teacher_id = ? AND request_id IN (${ph})`
  ).all(teacher_id, ...request_ids);
  return new Set(rows.map(r => r.request_id));
}

module.exports = { acknowledge, getAck, getAckedSet };
