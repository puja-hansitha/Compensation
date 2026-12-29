const db = require('../config/db');

function buildVisibilityCondition(user, filters) {
  const { userId, role, classId } = user;
  const conditions = [];
  const params     = [];

  if (role === 'student') {
    conditions.push('EXISTS (SELECT 1 FROM request_students rs WHERE rs.request_id = r.id AND rs.student_id = ?)');
    params.push(userId);
  } else if (role === 'activity_incharge') {
    conditions.push('r.activity_incharge_id = ?');
    params.push(userId);
  } else if (role === 'year_incharge') {
    conditions.push("r.status = 'pending_final'");
    conditions.push('r.department_id IN (SELECT c.department_id FROM classes c WHERE c.year_incharge_id = ?)');
    params.push(userId);
  } else if (role === 'hod') {
    conditions.push("r.status = 'pending_final'");
    conditions.push('r.department_id IN (SELECT d.id FROM departments d WHERE d.hod_id = ?)');
    params.push(userId);
  } else if (role === 'event_coordinator') {
    // See requests assigned to them that need coordinator confirmation
    conditions.push("(r.event_coordinator_id = ? AND r.status = 'pending_coordinator')");
    params.push(userId);
  } else if (role === 'class_teacher') {
    conditions.push("r.status = 'approved'");
    conditions.push(`EXISTS (
      SELECT 1 FROM request_students rs
      JOIN users u ON rs.student_id = u.id
      WHERE rs.request_id = r.id AND u.class_id = ?
    )`);
    params.push(classId);
  }

  if (filters.status) {
    conditions.push('r.status = ?');
    params.push(filters.status);
  }
  if (filters.start_date) {
    conditions.push('r.start_date >= ?');
    params.push(filters.start_date);
  }
  if (filters.end_date) {
    conditions.push('r.start_date <= ?');
    params.push(filters.end_date);
  }
  if (filters.purpose) {
    conditions.push('r.purpose LIKE ?');
    params.push(`%${filters.purpose}%`);
  }
  if (filters.roll_no && role !== 'student') {
    conditions.push(`EXISTS (
      SELECT 1 FROM request_students rs2
      JOIN users u2 ON rs2.student_id = u2.id
      WHERE rs2.request_id = r.id AND u2.roll_no = ?
    )`);
    params.push(filters.roll_no);
  }

  return { where: conditions.length ? 'WHERE ' + conditions.join(' AND ') : '', params };
}

function list(filters, user) {
  const page   = Math.max(1, parseInt(filters.page  || 1));
  const limit  = Math.min(100, parseInt(filters.limit || 20));
  const offset = (page - 1) * limit;

  const { where, params } = buildVisibilityCondition(user, filters);

  const rows = db.prepare(
    `SELECT r.id, r.purpose, r.start_date, r.days, r.status, r.created_at,
            r.department_id,
            cb.id AS cb_id, cb.name AS cb_name,
            (SELECT COUNT(*) FROM request_students rs WHERE rs.request_id = r.id) AS participant_count
     FROM requests r
     JOIN users cb ON r.created_by = cb.id
     ${where}
     ORDER BY r.created_at DESC
     LIMIT ? OFFSET ?`
  ).all(...params, limit, offset);

  const total = db.prepare(
    `SELECT COUNT(*) AS total FROM requests r ${where}`
  ).get(...params).total;

  const results = rows.map(r => ({
    id:                r.id,
    purpose:           r.purpose,
    start_date:        r.start_date,
    days:              r.days,
    status:            r.status,
    created_at:        r.created_at,
    created_by:        { id: r.cb_id, name: r.cb_name },
    participant_count: r.participant_count,
  }));

  return { total, page, results };
}

function findById(id) {
  const req = db.prepare(
    `SELECT r.*,
            d.name  AS dept_name,
            ai.id   AS ai_id,  ai.name  AS ai_name,
            ec.id   AS ec_id,  ec.name  AS ec_name
     FROM requests r
     JOIN departments d  ON r.department_id        = d.id
     JOIN users       ai ON r.activity_incharge_id = ai.id
     LEFT JOIN users  ec ON r.event_coordinator_id = ec.id
     WHERE r.id = ?`
  ).get(id);
  if (!req) return null;

  const participants = db.prepare(
    `SELECT u.id, u.name, u.roll_no, u.class_id,
            c.year, c.section,
            rs.id AS request_student_id
     FROM request_students rs
     JOIN users  u ON rs.student_id = u.id
     LEFT JOIN classes c ON u.class_id = c.id
     WHERE rs.request_id = ?`
  ).all(id);

  const approvals = db.prepare(
    `SELECT a.stage, a.decision, a.reason, a.decided_at,
            u.id AS approver_id, u.name AS approver_name
     FROM approvals a
     JOIN users u ON a.approver_id = u.id
     WHERE a.request_id = ?
     ORDER BY a.decided_at`
  ).all(id);

  return {
    id:                   req.id,
    purpose:              req.purpose,
    start_date:           req.start_date,
    days:                 req.days,
    start_time:           req.start_time,
    end_time:             req.end_time,
    status:               req.status,
    undertaking_accepted: !!req.undertaking_accepted,
    created_at:           req.created_at,
    updated_at:           req.updated_at,
    created_by:           req.created_by,
    department:           { id: req.department_id, name: req.dept_name },
    activity_incharge:    { id: req.ai_id, name: req.ai_name },
    event_coordinator:    req.ec_id ? { id: req.ec_id, name: req.ec_name } : null,
    participants: participants.map(p => ({
      id:                 p.id,
      name:               p.name,
      roll_no:            p.roll_no,
      class_id:           p.class_id,
      year:               p.year,
      section:            p.section,
      request_student_id: p.request_student_id,
    })),
    approvals: approvals.map(a => ({
      stage:      a.stage,
      decision:   a.decision,
      reason:     a.reason,
      decided_at: a.decided_at,
      approver:   { id: a.approver_id, name: a.approver_name },
    })),
  };
}

function create({ created_by, department_id, activity_incharge_id, event_coordinator_id,
                  purpose, start_date, days, start_time, end_time, undertaking_accepted }, participantIds) {
  const doCreate = db.transaction(() => {
    const result = db.prepare(
      `INSERT INTO requests
         (created_by, department_id, activity_incharge_id, event_coordinator_id,
          purpose, start_date, days, start_time, end_time,
          status, undertaking_accepted, undertaking_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_activity', ?, ?)`
    ).run(created_by, department_id, activity_incharge_id,
          event_coordinator_id || null,
          purpose, start_date, days, start_time, end_time,
          undertaking_accepted ? 1 : 0, new Date().toISOString());

    const requestId = result.lastInsertRowid;
    const ids = [...new Set([created_by, ...participantIds])];
    const ins = db.prepare('INSERT OR IGNORE INTO request_students (request_id, student_id) VALUES (?, ?)');
    for (const sid of ids) ins.run(requestId, sid);

    return { request_id: requestId, status: 'pending_activity' };
  });

  return doCreate();
}

function update(id, { purpose, start_date, days, start_time, end_time,
                      activity_incharge_id, event_coordinator_id }, participantIds) {
  const doUpdate = db.transaction(() => {
    const fields = ["status = 'pending_activity'", "updated_at = ?"];
    const params = [new Date().toISOString()];

    if (purpose              !== undefined) { fields.push('purpose = ?');              params.push(purpose); }
    if (start_date           !== undefined) { fields.push('start_date = ?');           params.push(start_date); }
    if (days                 !== undefined) { fields.push('days = ?');                 params.push(days); }
    if (start_time           !== undefined) { fields.push('start_time = ?');           params.push(start_time); }
    if (end_time             !== undefined) { fields.push('end_time = ?');             params.push(end_time); }
    if (activity_incharge_id !== undefined) { fields.push('activity_incharge_id = ?'); params.push(activity_incharge_id); }
    if (event_coordinator_id !== undefined) { fields.push('event_coordinator_id = ?'); params.push(event_coordinator_id || null); }

    params.push(id);
    db.prepare(`UPDATE requests SET ${fields.join(', ')} WHERE id = ?`).run(...params);

    if (participantIds && participantIds.length) {
      db.prepare('DELETE FROM request_students WHERE request_id = ?').run(id);
      const ins = db.prepare('INSERT OR IGNORE INTO request_students (request_id, student_id) VALUES (?, ?)');
      for (const sid of [...new Set(participantIds)]) ins.run(id, sid);
    }

    return { request_id: id, status: 'pending_activity' };
  });

  return doUpdate();
}

module.exports = { list, findById, create, update };
