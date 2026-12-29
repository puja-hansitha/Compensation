import { useEffect, useState } from 'react';
import {
  getAdminUsers, createAdminUser, updateAdminUser, deactivateAdminUser,
  getAdminClasses, createAdminClass, getDepartments,
} from '../services/api.js';

const ROLES = ['student', 'activity_incharge', 'year_incharge', 'hod', 'class_teacher', 'event_coordinator', 'admin'];

const ROLE_LABELS = {
  student:           'Student',
  activity_incharge: 'Activity In-charge',
  year_incharge:     'Year In-charge',
  hod:               'HOD',
  class_teacher:     'Class Teacher',
  event_coordinator: 'Event Coordinator',
  admin:             'Admin',
};

function classLabel(u) {
  if (!u.class_year) return '—';
  return `${u.dept_name ?? ''} Y${u.class_year}${u.class_section}`.trim();
}

function UserTab() {
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page,       setPage]       = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({ name: '', email: '', password: '', role: 'student', roll_no: '', class_id: '' });
  const [saving,   setSaving]   = useState(false);
  const [formErr,  setFormErr]  = useState('');

  // Inline edit state
  const [editingId,  setEditingId]  = useState(null);
  const [editForm,   setEditForm]   = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [editErr,    setEditErr]    = useState('');

  // Classes for dropdowns
  const [classes, setClasses] = useState([]);
  useEffect(() => {
    getAdminClasses().then(setClasses).catch(() => {});
  }, []);

  function load() {
    setLoading(true);
    const params = { page };
    if (roleFilter) params.role = roleFilter;
    getAdminUsers(params)
      .then(setData)
      .catch(() => setError('Failed to load users.'))
      .finally(() => setLoading(false));
  }

  useEffect(load, [page, roleFilter]);

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormErr('');
    setSaving(true);
    try {
      await createAdminUser({
        name:     form.name,
        email:    form.email,
        password: form.password,
        role:     form.role,
        roll_no:  form.roll_no  || null,
        class_id: form.class_id ? Number(form.class_id) : null,
      });
      setForm({ name: '', email: '', password: '', role: 'student', roll_no: '', class_id: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setFormErr(err.response?.data?.message ?? 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(u) {
    setEditingId(u.id);
    setEditForm({ name: u.name, email: u.email, role: u.role, roll_no: u.roll_no ?? '', class_id: u.class_id ?? '' });
    setEditErr('');
  }

  function cancelEdit() {
    setEditingId(null);
    setEditErr('');
  }

  async function handleUpdate(id) {
    setEditErr('');
    setEditSaving(true);
    try {
      await updateAdminUser(id, {
        name:     editForm.name,
        email:    editForm.email,
        role:     editForm.role,
        roll_no:  editForm.roll_no  || null,
        class_id: editForm.class_id ? Number(editForm.class_id) : null,
      });
      setEditingId(null);
      load();
    } catch (err) {
      setEditErr(err.response?.data?.message ?? 'Failed to update user.');
    } finally {
      setEditSaving(false);
    }
  }

  async function handleDeactivate(id) {
    if (!window.confirm('Deactivate this account?')) return;
    try {
      await deactivateAdminUser(id);
      load();
    } catch {
      setError('Failed to deactivate user.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}>
            <option value="">All roles</option>
            {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ Add User'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>New User</h3>
          <form onSubmit={handleCreate} className="form">
            {formErr && <div className="alert alert-error">{formErr}</div>}
            <div className="form-row">
              <div className="form-group">
                <label>Name *</label>
                <input type="text" value={form.name} onChange={set('name')} required />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input type="email" value={form.email} onChange={set('email')} required />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Password *</label>
                <input type="password" value={form.password} onChange={set('password')} required />
              </div>
              <div className="form-group">
                <label>Role *</label>
                <select value={form.role} onChange={set('role')}>
                  {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                </select>
              </div>
            </div>
            {form.role === 'student' && (
              <div className="form-row">
                <div className="form-group">
                  <label>Roll Number</label>
                  <input type="text" value={form.roll_no} onChange={set('roll_no')} placeholder="e.g. 22CS001" />
                </div>
                <div className="form-group">
                  <label>Class</label>
                  <select value={form.class_id} onChange={set('class_id')}>
                    <option value="">Select class</option>
                    {classes.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.department.name} — Year {c.year}{c.section}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create User'}
              </button>
            </div>
          </form>
        </div>
      )}

      {editErr && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{editErr}</div>}
      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && data && (
        <>
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Roll No</th><th>Class</th><th>Active</th><th></th></tr>
            </thead>
            <tbody>
              {data.results.map(u => (
                editingId === u.id ? (
                  <tr key={u.id} style={{ background: '#f8f9fa' }}>
                    <td>
                      <input
                        type="text"
                        value={editForm.name}
                        onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                        style={{ width: '100%' }}
                      />
                    </td>
                    <td>
                      <input
                        type="email"
                        value={editForm.email}
                        onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))}
                        style={{ width: '100%' }}
                      />
                    </td>
                    <td>
                      <select
                        value={editForm.role}
                        onChange={e => setEditForm(f => ({ ...f, role: e.target.value }))}
                      >
                        {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={editForm.roll_no}
                        onChange={e => setEditForm(f => ({ ...f, roll_no: e.target.value }))}
                        style={{ width: '100%' }}
                        placeholder="Roll No"
                      />
                    </td>
                    <td>
                      {editForm.role === 'student' ? (
                        <select
                          value={editForm.class_id}
                          onChange={e => setEditForm(f => ({ ...f, class_id: e.target.value }))}
                        >
                          <option value="">None</option>
                          {classes.map(c => (
                            <option key={c.id} value={c.id}>
                              {c.department.name} Y{c.year}{c.section}
                            </option>
                          ))}
                        </select>
                      ) : '—'}
                    </td>
                    <td>{u.is_active ? '✓' : '✗'}</td>
                    <td style={{ display: 'flex', gap: '0.4rem' }}>
                      <button className="btn btn-sm btn-primary" disabled={editSaving} onClick={() => handleUpdate(u.id)}>
                        {editSaving ? '…' : 'Save'}
                      </button>
                      <button className="btn btn-sm btn-outline" onClick={cancelEdit}>Cancel</button>
                    </td>
                  </tr>
                ) : (
                  <tr key={u.id} style={{ opacity: u.is_active ? 1 : 0.5 }}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{ROLE_LABELS[u.role] ?? u.role}</td>
                    <td>{u.roll_no ?? '—'}</td>
                    <td>{classLabel(u)}</td>
                    <td>{u.is_active ? '✓' : '✗'}</td>
                    <td style={{ display: 'flex', gap: '0.4rem' }}>
                      {u.is_active && (
                        <>
                          <button className="btn btn-sm btn-outline" onClick={() => startEdit(u)}>
                            Edit
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDeactivate(u.id)}>
                            Deactivate
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>

          <div className="pagination">
            <button className="btn btn-sm btn-outline" disabled={page <= 1}
              onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span>Page {page}</span>
            <button className="btn btn-sm btn-outline" disabled={data.results.length < 20}
              onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        </>
      )}
    </div>
  );
}

function ClassTab() {
  const [classes,  setClasses]  = useState([]);
  const [depts,    setDepts]    = useState([]);
  const [staff,    setStaff]    = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState({
    department_id: '', year: '', section: '', class_teacher_id: '', year_incharge_id: '',
  });
  const [saving,   setSaving]   = useState(false);
  const [formErr,  setFormErr]  = useState('');

  function load() {
    setLoading(true);
    Promise.all([
      getAdminClasses(),
      getDepartments(),
      getAdminUsers({ role: 'class_teacher' }).then(d => d.results ?? []),
    ])
      .then(([cls, dep, ct]) => { setClasses(cls); setDepts(dep); setStaff(ct); })
      .catch(() => setError('Failed to load data.'))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.value }));
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormErr('');
    setSaving(true);
    try {
      await createAdminClass({
        department_id:    Number(form.department_id),
        year:             Number(form.year),
        section:          form.section,
        class_teacher_id: form.class_teacher_id ? Number(form.class_teacher_id) : null,
        year_incharge_id: form.year_incharge_id ? Number(form.year_incharge_id) : null,
      });
      setForm({ department_id: '', year: '', section: '', class_teacher_id: '', year_incharge_id: '' });
      setShowForm(false);
      load();
    } catch (err) {
      setFormErr(err.response?.data?.message ?? 'Failed to create class.');
    } finally {
      setSaving(false);
    }
  }

  // Also fetch year_incharges for the form
  const [yiStaff, setYiStaff] = useState([]);
  useEffect(() => {
    getAdminUsers({ role: 'year_incharge' }).then(d => setYiStaff(d.results ?? [])).catch(() => {});
  }, []);

  return (
    <div>
      <div className="page-header">
        <span />
        <button className="btn btn-primary" onClick={() => setShowForm(s => !s)}>
          {showForm ? 'Cancel' : '+ Add Class'}
        </button>
      </div>

      {showForm && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>New Class</h3>
          <form onSubmit={handleCreate} className="form">
            {formErr && <div className="alert alert-error">{formErr}</div>}
            <div className="form-row">
              <div className="form-group">
                <label>Department *</label>
                <select value={form.department_id} onChange={set('department_id')} required>
                  <option value="">Select</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Year *</label>
                <input type="number" min="1" max="4" value={form.year} onChange={set('year')} required />
              </div>
              <div className="form-group">
                <label>Section *</label>
                <input type="text" maxLength={1} value={form.section} onChange={set('section')} required placeholder="A" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Class Teacher</label>
                <select value={form.class_teacher_id} onChange={set('class_teacher_id')}>
                  <option value="">None</option>
                  {staff.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Year In-charge</label>
                <select value={form.year_incharge_id} onChange={set('year_incharge_id')}>
                  <option value="">None</option>
                  {yiStaff.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create Class'}
              </button>
            </div>
          </form>
        </div>
      )}

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && (
        <table className="table">
          <thead>
            <tr><th>Department</th><th>Year</th><th>Section</th><th>Class Teacher</th><th>Year In-charge</th></tr>
          </thead>
          <tbody>
            {classes.map(c => (
              <tr key={c.id}>
                <td>{c.department.name}</td>
                <td>{c.year}</td>
                <td>{c.section}</td>
                <td>{c.class_teacher?.name ?? '—'}</td>
                <td>{c.year_incharge?.name ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState('users');

  return (
    <div className="container">
      <div className="page-header">
        <h1>Admin Panel</h1>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'users'   ? 'tab-active' : ''}`} onClick={() => setTab('users')}>Users</button>
        <button className={`tab ${tab === 'classes' ? 'tab-active' : ''}`} onClick={() => setTab('classes')}>Classes</button>
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        {tab === 'users'   && <UserTab />}
        {tab === 'classes' && <ClassTab />}
      </div>
    </div>
  );
}
