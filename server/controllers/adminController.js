const bcrypt = require('bcryptjs');
const User   = require('../models/User');
const db     = require('../config/db');

// ── Users ─────────────────────────────────────────────────────────────────────

async function listUsers(req, res) {
  try {
    const result = User.list(req.query);
    return res.json({ success: true, data: result });
  } catch (err) {
    console.error('admin listUsers error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function createUser(req, res) {
  try {
    const { name, email, password, role, roll_no, class_id } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ success: false, message: 'name, email, password, and role are required.' });
    }

    const validRoles = ['student', 'activity_incharge', 'year_incharge', 'hod', 'class_teacher', 'event_coordinator', 'admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const user = User.create({ name, email, password_hash, role, roll_no, class_id });

    return res.status(201).json({ success: true, data: user });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Email or roll number already exists.' });
    }
    console.error('admin createUser error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function updateUser(req, res) {
  try {
    const { name, email, role, class_id, roll_no } = req.body;
    const user = User.update(req.params.id, { name, email, role, class_id, roll_no });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.json({ success: true, data: user });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'Email or roll number already exists.' });
    }
    console.error('admin updateUser error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function deactivateUser(req, res) {
  try {
    const user = User.deactivate(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    return res.json({ success: true, data: { id: user.id, is_active: user.is_active } });
  } catch (err) {
    console.error('admin deactivateUser error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ── Classes ───────────────────────────────────────────────────────────────────

async function listClasses(req, res) {
  try {
    const rows = db.prepare(
      `SELECT c.id, c.year, c.section,
              d.id AS dept_id, d.name AS dept_name,
              ct.id AS ct_id, ct.name AS ct_name,
              yi.id AS yi_id, yi.name AS yi_name
       FROM classes c
       JOIN departments d ON c.department_id = d.id
       LEFT JOIN users ct ON c.class_teacher_id = ct.id
       LEFT JOIN users yi ON c.year_incharge_id = yi.id
       ORDER BY d.name, c.year, c.section`
    ).all();

    const data = rows.map(r => ({
      id:            r.id,
      year:          r.year,
      section:       r.section,
      department:    { id: r.dept_id, name: r.dept_name },
      class_teacher: r.ct_id ? { id: r.ct_id, name: r.ct_name } : null,
      year_incharge: r.yi_id ? { id: r.yi_id, name: r.yi_name } : null,
    }));

    return res.json({ success: true, data });
  } catch (err) {
    console.error('admin listClasses error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function createClass(req, res) {
  try {
    const { department_id, year, section, class_teacher_id, year_incharge_id } = req.body;

    if (!department_id || !year || !section) {
      return res.status(400).json({ success: false, message: 'department_id, year, and section are required.' });
    }

    const result = db.prepare(
      'INSERT INTO classes (department_id, year, section, class_teacher_id, year_incharge_id) VALUES (?, ?, ?, ?, ?)'
    ).run(department_id, year, section, class_teacher_id || null, year_incharge_id || null);

    const cls = db.prepare(
      `SELECT c.id, c.year, c.section,
              d.id AS dept_id, d.name AS dept_name,
              ct.id AS ct_id, ct.name AS ct_name,
              yi.id AS yi_id, yi.name AS yi_name
       FROM classes c
       JOIN departments d ON c.department_id = d.id
       LEFT JOIN users ct ON c.class_teacher_id = ct.id
       LEFT JOIN users yi ON c.year_incharge_id = yi.id
       WHERE c.id = ?`
    ).get(result.lastInsertRowid);

    return res.status(201).json({
      success: true,
      data: {
        id:            cls.id,
        year:          cls.year,
        section:       cls.section,
        department:    { id: cls.dept_id, name: cls.dept_name },
        class_teacher: cls.ct_id ? { id: cls.ct_id, name: cls.ct_name } : null,
        year_incharge: cls.yi_id ? { id: cls.yi_id, name: cls.yi_name } : null,
      },
    });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(400).json({ success: false, message: 'A class with this department/year/section already exists.' });
    }
    console.error('admin createClass error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

// ── Departments ───────────────────────────────────────────────────────────────

async function listDepartments(req, res) {
  try {
    const rows = db.prepare('SELECT id, name FROM departments ORDER BY name').all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('admin listDepartments error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function listActivityIncharges(req, res) {
  try {
    const rows = db.prepare(
      "SELECT id, name FROM users WHERE role = 'activity_incharge' AND is_active = 1 ORDER BY name"
    ).all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('admin listActivityIncharges error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

async function listEventCoordinators(req, res) {
  try {
    const rows = db.prepare(
      "SELECT id, name FROM users WHERE role = 'event_coordinator' AND is_active = 1 ORDER BY name"
    ).all();
    return res.json({ success: true, data: rows });
  } catch (err) {
    console.error('admin listEventCoordinators error:', err);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

module.exports = { listUsers, createUser, updateUser, deactivateUser, listClasses, createClass, listDepartments, listActivityIncharges, listEventCoordinators };
