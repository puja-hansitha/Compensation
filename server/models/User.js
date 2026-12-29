const db = require('../config/db');

function findByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ? LIMIT 1').get(email) || null;
}

function findById(id) {
  return db.prepare(
    'SELECT id, name, email, role, roll_no, class_id, is_active, created_at FROM users WHERE id = ? LIMIT 1'
  ).get(id) || null;
}

function list({ role, department_id, page = 1, limit = 20 } = {}) {
  const conditions = [];
  const params     = [];

  if (role) {
    conditions.push('u.role = ?');
    params.push(role);
  }
  if (department_id) {
    conditions.push(`(
      EXISTS (SELECT 1 FROM classes c WHERE c.department_id = ? AND (c.class_teacher_id = u.id OR c.year_incharge_id = u.id))
      OR EXISTS (SELECT 1 FROM departments d WHERE d.id = ? AND d.hod_id = u.id)
    )`);
    params.push(department_id, department_id);
  }

  const where  = conditions.length ? 'WHERE ' + conditions.join(' AND ') : '';
  const offset = (Number(page) - 1) * Number(limit);

  const rows  = db.prepare(
    `SELECT u.id, u.name, u.email, u.role, u.roll_no, u.class_id, u.is_active, u.created_at,
            c.year AS class_year, c.section AS class_section,
            d.name AS dept_name
     FROM users u
     LEFT JOIN classes     c ON u.class_id      = c.id
     LEFT JOIN departments d ON c.department_id = d.id
     ${where} ORDER BY u.id LIMIT ? OFFSET ?`
  ).all(...params, Number(limit), offset);

  const total = db.prepare(
    `SELECT COUNT(*) AS total FROM users u ${where}`
  ).get(...params).total;

  return {
    total,
    page: Number(page),
    results: rows.map(u => ({
      id:         u.id,
      name:       u.name,
      email:      u.email,
      role:       u.role,
      roll_no:    u.roll_no,
      class_id:   u.class_id,
      class_year: u.class_year,
      class_section: u.class_section,
      dept_name:  u.dept_name,
      is_active:  u.is_active,
      created_at: u.created_at,
    })),
  };
}

function create({ name, email, password_hash, role, roll_no = null, class_id = null }) {
  const result = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, roll_no, class_id) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(name, email, password_hash, role, roll_no, class_id);
  return findById(result.lastInsertRowid);
}

function update(id, { name, email, role, class_id, roll_no }) {
  const fields = [];
  const params = [];

  if (name     !== undefined) { fields.push('name = ?');     params.push(name); }
  if (email    !== undefined) { fields.push('email = ?');    params.push(email); }
  if (role     !== undefined) { fields.push('role = ?');     params.push(role); }
  if (class_id !== undefined) { fields.push('class_id = ?'); params.push(class_id); }
  if (roll_no  !== undefined) { fields.push('roll_no = ?');  params.push(roll_no); }

  if (!fields.length) return findById(id);

  params.push(id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...params);
  return findById(id);
}

function deactivate(id) {
  db.prepare('UPDATE users SET is_active = 0 WHERE id = ?').run(id);
  return findById(id);
}

module.exports = { findByEmail, findById, list, create, update, deactivate };
