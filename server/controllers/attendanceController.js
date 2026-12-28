const Attendance = require('../models/Attendance');
const pool       = require('../config/db');

async function getForRequest(req, res) {
  try {
    const requestId = parseInt(req.params.request_id);
    const classId   = req.user.classId;

    if (!classId) {
      return res.status(400).json({ success: false, message: 'No class associated with your account.' });
    }

    const data = await Attendance.getForRequest(requestId, classId);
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

    // Validate each request_student_id belongs to the teacher's class and infer the request
    if (present.length === 0) {
      return res.json({ success: true, data: { marked: 0 } });
    }

    // Get request_students rows, verify they all belong to students in this teacher's class
    const [rsRows] = await pool.query(
      `SELECT rs.id, rs.request_id, u.class_id,
              r.start_date, r.days, r.status
       FROM request_students rs
       JOIN users u ON rs.student_id = u.id
       JOIN requests r ON rs.request_id = r.id
       WHERE rs.id IN (?)`,
      [present]
    );

    if (rsRows.length !== present.length) {
      return res.status(400).json({ success: false, message: 'One or more participant IDs are invalid.' });
    }

    // Verify all belong to this teacher's class
    const unauthorized = rsRows.filter(r => r.class_id !== classId);
    if (unauthorized.length) {
      return res.status(400).json({ success: false, message: 'One or more students are not in your class.' });
    }

    // Verify all requests are approved
    const notApproved = rsRows.filter(r => r.status !== 'approved');
    if (notApproved.length) {
      return res.status(403).json({ success: false, message: 'The request is not yet approved.' });
    }

    // Validate date is within the request range (use first row — they should all share a request)
    const { start_date, days } = rsRows[0];
    const startMs = new Date(start_date).getTime();
    const endMs   = startMs + (days - 1) * 86400000;
    const dateMs  = new Date(date).getTime();
    if (dateMs < startMs || dateMs > endMs) {
      return res.status(400).json({ success: false, message: `Date ${date} is outside the request's date range.` });
    }

    const marked = await Attendance.markPresent(date, present, userId);
    return res.json({ success: true, data: { marked } });
  } catch (err) {
    console.error('attendance markAttendance error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { getForRequest, markAttendance };
