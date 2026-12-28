const db = require('../config/db');

/**
 * Record an approval decision atomically.
 * Uses a conditional UPDATE to prevent double-approval.
 */
function create({ request_id, approver_id, stage, decision, reason }) {
  const expectedStatus = stage === 1 ? 'pending_activity' : 'pending_final';
  const newStatus = decision === 'approved'
    ? (stage === 1 ? 'pending_final' : 'approved')
    : 'rejected';

  const doDecide = db.transaction(() => {
    const updateResult = db.prepare(
      'UPDATE requests SET status = ? WHERE id = ? AND status = ?'
    ).run(newStatus, request_id, expectedStatus);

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
