const pool = require('../config/db');

async function findByEmail(email) {
  const [rows] = await pool.query(
    'SELECT * FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

async function findById(id) {
  const [rows] = await pool.query(
    'SELECT id, name, email, role, roll_no, class_id, is_active, created_at FROM users WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] || null;
}

async function list({ role, department_id, page = 1, limit = 20 }) {
  const params = [];
  const conditions = [];

  if (role) {
    conditions.push('u.role = ?');
    params.push(role);
  }
  if (department_id) {
    // Filter staff associated with a department via classes or departments table
    conditions.push(`(
      EXISTS (SELECT 1 FROM classes c WHERE c.department_id = ? AND (c.class_teacher_id = u.id OR c.year_incharge_id = u.id))
      OR EXISTS (SELECT 1 FROM departments d WHERE d.id = ? AND d.hod_id = u.id)
    )`);
    params.push(department_id, department_id);
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.roll_no, u.class_id, u.is_active, u.created_at
     FROM users u
     ${where}
     ORDER BY u.id
     LIMIT ? OFFSET ?`,
    [...params, Number(limit), offset]
  );

  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM users u ${where}`,
    params
  );

  return { total, page: Number(page), results: rows };
}

async function create({ name, email, password_hash, role, roll_no = null, class_id = null }) {
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password_hash, role, roll_no, class_id) VALUES (?, ?, ?, ?, ?, ?)',
    [name, email, password_hash, role, roll_no, class_id]
  );
  return findById(result.insertId);
}

async function update(id, { name, email, role, class_id, roll_no }) {
  const fields = [];
  const params = [];

  if (name      !== undefined) { fields.push('name = ?');     params.push(name); }
  if (email     !== undefined) { fields.push('email = ?');    params.push(email); }
  if (role      !== undefined) { fields.push('role = ?');     params.push(role); }
  if (class_id  !== undefined) { fields.push('class_id = ?'); params.push(class_id); }
  if (roll_no   !== undefined) { fields.push('roll_no = ?');  params.push(roll_no); }

  if (!fields.length) return findById(id);

  params.push(id);
  await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
  return findById(id);
}

async function deactivate(id) {
  await pool.query('UPDATE users SET is_active = FALSE WHERE id = ?', [id]);
  return findById(id);
}

module.exports = { findByEmail, findById, list, create, update, deactivate };
