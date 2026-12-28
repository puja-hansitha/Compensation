const Attendance = require('../models/Attendance');
const db         = require('../config/db');

async function getForRequest(req, res) {
  try {
    const requestId = parseInt(req.params.request_id);
    const classId   = req.user.classId;

    if (!classId) {
      return res.status(400).json({ success: false, message: 'No class associated with your account.' });
    }

    const data = Attendance.getForRequest(requestId, classId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Request not found or not yet approved.' });
    }

    return res.json({ success: true, data });
  } catch (err) {
    console.error('attendance getForRequest error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function markAttendance(req, res) {
  try {
    const { date, present } = req.body;
    const { userId, classId } = req.user;

    if (!date || !Array.isArray(present)) {
      return res.status(400).json({ success: false, message: 'date and present[] are required.' });
    }
    if (!classId) {
      return res.status(400).json({ success: false, message: 'No class associated with your account.' });
    }

    if (present.length === 0) {
      return res.json({ success: true, data: { marked: 0 } });
    }

    const placeholders = present.map(() => '?').join(',');
    const rsRows = db.prepare(
      `SELECT rs.id, rs.request_id, u.class_id,
              r.start_date, r.days, r.status
       FROM request_students rs
       JOIN users    u ON rs.student_id  = u.id
       JOIN requests r ON rs.request_id = r.id
       WHERE rs.id IN (${placeholders})`
    ).all(...present);

    if (rsRows.length !== present.length) {
      return res.status(400).json({ success: false, message: 'One or more participant IDs are invalid.' });
    }

    const unauthorized = rsRows.filter(r => r.class_id !== classId);
    if (unauthorized.length) {
      return res.status(400).json({ success: false, message: 'One or more students are not in your class.' });
    }

    const notApproved = rsRows.filter(r => r.status !== 'approved');
    if (notApproved.length) {
      return res.status(403).json({ success: false, message: 'The request is not yet approved.' });
    }

    const { start_date, days } = rsRows[0];
    const startMs = new Date(start_date).getTime();
    const endMs   = startMs + (days - 1) * 86400000;
    const dateMs  = new Date(date).getTime();
    if (dateMs < startMs || dateMs > endMs) {
      return res.status(400).json({ success: false, message: `Date ${date} is outside the request's date range.` });
    }

    const marked = Attendance.markPresent(date, present, userId);
    return res.json({ success: true, data: { marked } });
  } catch (err) {
    console.error('attendance markAttendance error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { getForRequest, markAttendance };
