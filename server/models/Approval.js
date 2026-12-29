const db = require('../config/db');

/**
 * Record an approval decision atomically.
 * Stage 1: activity_incharge  pending_activity  → pending_final | rejected
 * Stage 2: year_incharge/hod  pending_final     → pending_coordinator | rejected
 * Stage 3: event_coordinator  pending_coordinator → approved | rejected
 */
function create({ request_id, approver_id, stage, decision, reason }) {
  const statusMap = {
    1: { expected: 'pending_activity',    approved: 'pending_final',        rejected: 'rejected' },
    2: { expected: 'pending_final',       approved: 'pending_coordinator',  rejected: 'rejected' },
    3: { expected: 'pending_coordinator', approved: 'approved',             rejected: 'rejected' },
  };

  const { expected, approved: approvedStatus, rejected: rejectedStatus } = statusMap[stage];
  const newStatus = decision === 'approved' ? approvedStatus : rejectedStatus;

  const doDecide = db.transaction(() => {
    const updateResult = db.prepare(
      'UPDATE requests SET status = ?, updated_at = ? WHERE id = ? AND status = ?'
    ).run(newStatus, new Date().toISOString(), request_id, expected);

    if (updateResult.changes === 0) {
      return { conflict: true };
    }

    db.prepare(
      'INSERT INTO approvals (request_id, approver_id, stage, decision, reason) VALUES (?, ?, ?, ?, ?)'
    ).run(request_id, approver_id, stage, decision, reason || null);

    return { success: true, newStatus };
  });

  return doDecide();
}

module.exports = { create };
