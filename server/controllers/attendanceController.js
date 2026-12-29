const Attendance      = require('../models/Attendance');
const Acknowledgement = require('../models/Acknowledgement');
const db              = require('../config/db');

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

/**
 * POST /api/attendance/acknowledge/:request_id
 * Class teacher marks a request as "noted" — they have updated the external
 * attendance portal and no longer need to see this in their active list.
 */
async function acknowledgeRequest(req, res) {
  try {
    const requestId = parseInt(req.params.request_id);
    const { userId, classId } = req.user;

    if (!classId) {
      return res.status(400).json({ success: false, message: 'No class associated with your account.' });
    }

    // Verify the request is approved and has students in this class
    const row = db.prepare(`
      SELECT r.id FROM requests r
      WHERE r.id = ? AND r.status = 'approved'
      AND EXISTS (
        SELECT 1 FROM request_students rs
        JOIN users u ON rs.student_id = u.id
        WHERE rs.request_id = r.id AND u.class_id = ?
      )
    `).get(requestId, classId);

    if (!row) {
      return res.status(404).json({ success: false, message: 'Request not found, not approved, or no students in your class.' });
    }

    const ack = Acknowledgement.acknowledge(requestId, userId);
    return res.json({ success: true, data: { request_id: requestId, noted_at: ack.noted_at } });
  } catch (err) {
    console.error('acknowledgeRequest error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

/**
 * GET /api/attendance/summary/my-class
 * Returns all requests involving at least one student from the class teacher's
 * class, enriched with acknowledged status and grouped by status.
 */
async function getClassSummary(req, res) {
  try {
    const { userId, classId } = req.user;
    if (!classId) {
      return res.status(400).json({ success: false, message: 'No class associated with your account.' });
    }

    // All requests involving at least one student from this class
    const requests = db.prepare(`
      SELECT DISTINCT
        r.id, r.purpose, r.start_date, r.days, r.start_time, r.end_time, r.status,
        d.name  AS dept_name,
        ai.name AS ai_name,
        ec.name AS ec_name
      FROM requests r
      JOIN departments d  ON r.department_id        = d.id
      JOIN users      ai ON r.activity_incharge_id  = ai.id
      LEFT JOIN users ec ON r.event_coordinator_id  = ec.id
      WHERE EXISTS (
        SELECT 1 FROM request_students rs
        JOIN users u ON rs.student_id = u.id
        WHERE rs.request_id = r.id AND u.class_id = ?
      )
      ORDER BY r.start_date DESC
    `).all(classId);

    // Bulk-fetch acknowledgements for this teacher across all requests
    const requestIds = requests.map(r => r.id);
    const ackedSet   = Acknowledgement.getAckedSet(requestIds, userId);

    const today = new Date().toISOString().slice(0, 10);

    const result = requests.map(r => {
      const students = db.prepare(`
        SELECT u.id, u.name, u.roll_no, rs.id AS request_student_id
        FROM request_students rs
        JOIN users u ON rs.student_id = u.id
        WHERE rs.request_id = ? AND u.class_id = ?
        ORDER BY u.roll_no
      `).all(r.id, classId);

      // Build date range
      const dates = [];
      for (let i = 0; i < r.days; i++) {
        const d = new Date(r.start_date);
        d.setUTCDate(d.getUTCDate() + i);
        dates.push(d.toISOString().slice(0, 10));
      }

      // Whether today falls within this event's date range
      const eventEnd    = dates[dates.length - 1];
      const isActiveNow = today >= r.start_date && today <= eventEnd;

      // Days past event end with no coordinator confirmation (overdue warning)
      const daysSinceEnd = r.status === 'pending_coordinator'
        ? Math.floor((new Date(today) - new Date(eventEnd)) / 86400000)
        : null;
      const coordinatorOverdue = daysSinceEnd !== null && daysSinceEnd > 2;

      return {
        id:                   r.id,
        purpose:              r.purpose,
        start_date:           r.start_date,
        days:                 r.days,
        start_time:           r.start_time,
        end_time:             r.end_time,
        status:               r.status,
        department:           r.dept_name,
        activity_incharge:    r.ai_name,
        event_coordinator:    r.ec_name ?? null,
        dates,
        is_active_now:        isActiveNow,
        coordinator_overdue:  coordinatorOverdue,
        acknowledged:         ackedSet.has(r.id),
        students:             students.map(s => ({
          id:                 s.id,
          name:               s.name,
          roll_no:            s.roll_no,
          request_student_id: s.request_student_id,
        })),
      };
    });

    return res.json({ success: true, data: result });
  } catch (err) {
    console.error('getClassSummary error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { getForRequest, markAttendance, acknowledgeRequest, getClassSummary };
