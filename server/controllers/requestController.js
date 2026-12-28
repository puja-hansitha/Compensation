const Request = require('../models/Request');
const pool    = require('../config/db');

async function list(req, res) {
  try {
    const result = await Request.list(req.query, req.user);
    return res.json({ success: true, data: result });
  } catch (err) {
    console.error('request list error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function getById(req, res) {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    // Access check
    const { userId, role, classId } = req.user;
    let hasAccess = false;

    if (role === 'admin') {
      hasAccess = true;
    } else if (role === 'student') {
      hasAccess = request.participants.some(p => p.id === userId);
    } else if (role === 'activity_incharge') {
      hasAccess = request.activity_incharge.id === userId;
    } else if (role === 'year_incharge' || role === 'hod') {
      // Check department match
      const [deptRows] = await pool.query(
        role === 'hod'
          ? 'SELECT 1 FROM departments WHERE id = ? AND hod_id = ?'
          : 'SELECT 1 FROM classes WHERE department_id = ? AND year_incharge_id = ?',
        [request.department.id, userId]
      );
      hasAccess = deptRows.length > 0;
    } else if (role === 'class_teacher') {
      hasAccess = request.participants.some(p => p.class_id === classId);
      // If class_id not on participant object, re-check via DB
      if (!hasAccess) {
        const [rows] = await pool.query(
          `SELECT 1 FROM request_students rs
           JOIN users u ON rs.student_id = u.id
           WHERE rs.request_id = ? AND u.class_id = ? LIMIT 1`,
          [request.id, classId]
        );
        hasAccess = rows.length > 0;
      }
    }

    if (!hasAccess) {
      return res.status(403).json({ success: false, message: 'You do not have access to this request.' });
    }

    return res.json({ success: true, data: request });
  } catch (err) {
    console.error('request getById error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function create(req, res) {
  try {
    const {
      department_id,
      activity_incharge_id,
      purpose,
      start_date,
      days,
      start_time,
      end_time,
      undertaking_accepted,
      participants = [],
    } = req.body;

    if (!department_id || !activity_incharge_id || !purpose || !start_date || !days || !start_time || !end_time) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }
    if (!undertaking_accepted) {
      return res.status(400).json({ success: false, message: 'You must accept the undertaking to submit.' });
    }

    // Validate activity_incharge_id role
    const [aiRows] = await pool.query(
      "SELECT id FROM users WHERE id = ? AND role = 'activity_incharge' AND is_active = TRUE",
      [activity_incharge_id]
    );
    if (!aiRows.length) {
      return res.status(400).json({ success: false, message: 'Invalid activity in-charge selected.' });
    }

    const participantIds = participants.map(p => p.student_id).filter(Boolean);

    const result = await Request.create(
      { created_by: req.user.userId, department_id, activity_incharge_id,
        purpose, start_date, days, start_time, end_time, undertaking_accepted },
      participantIds
    );

    return res.status(201).json({ success: true, data: result });
  } catch (err) {
    console.error('request create error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function update(req, res) {
  try {
    const requestId = req.params.id;

    // Fetch current request
    const existing = await Request.findById(requestId);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    if (existing.created_by !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Only the original submitter can edit this request.' });
    }
    if (existing.status !== 'rejected') {
      return res.status(400).json({ success: false, message: 'Only rejected requests can be resubmitted.' });
    }

    const { purpose, start_date, days, start_time, end_time, activity_incharge_id, participants } = req.body;
    const participantIds = participants ? participants.map(p => p.student_id).filter(Boolean) : null;

    // Always include the submitter in participants
    if (participantIds) {
      if (!participantIds.includes(req.user.userId)) participantIds.unshift(req.user.userId);
    }

    const result = await Request.update(
      requestId,
      { purpose, start_date, days, start_time, end_time, activity_incharge_id },
      participantIds
    );

    return res.json({ success: true, data: result });
  } catch (err) {
    console.error('request update error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { list, getById, create, update };
