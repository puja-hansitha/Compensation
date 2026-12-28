const pool = require('../config/db');

/**
 * Record an approval decision inside a transaction.
 * Uses a conditional UPDATE to prevent concurrent double-approval.
 *
 * @returns { success, newStatus } on success
 * @returns { conflict: true }     if another approver already acted
 */
async function create({ request_id, approver_id, stage, decision, reason }) {
  const expectedStatus  = stage === 1 ? 'pending_activity' : 'pending_final';
  const newStatus = decision === 'approved'
    ? (stage === 1 ? 'pending_final' : 'approved')
    : 'rejected';

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Conditional update — only succeeds if the request is still in the expected status
    const [updateResult] = await conn.query(
      'UPDATE requests SET status = ? WHERE id = ? AND status = ?',
      [newStatus, request_id, expectedStatus]
    );

    if (updateResult.affectedRows === 0) {
      await conn.rollback();
      return { conflict: true };
    }

    await conn.query(
      'INSERT INTO approvals (request_id, approver_id, stage, decision, reason) VALUES (?, ?, ?, ?, ?)',
      [request_id, approver_id, stage, decision, reason || null]
    );

    await conn.commit();
    return { success: true, newStatus };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = { create };
