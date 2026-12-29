import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getRequest, submitDecision, updateRequest, getDepartments, getActivityIncharges, getEventCoordinators } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const APPROVER_ROLES = ['activity_incharge', 'year_incharge', 'hod', 'event_coordinator'];

export default function RequestDetailPage() {
  const { id }   = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [request,  setRequest]  = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState('');

  // Approval form state
  const [decision, setDecision] = useState('approved');
  const [reason,   setReason]   = useState('');
  const [actError, setActError] = useState('');
  const [acting,   setActing]   = useState(false);

  // Resubmit / edit form state
  const [editing,             setEditing]             = useState(false);
  const [departments,         setDepartments]         = useState([]);
  const [incharges,           setIncharges]           = useState([]);
  const [eventCoordinators,   setEventCoordinators]   = useState([]);
  const [editForm,            setEditForm]            = useState({});
  const [editError,           setEditError]           = useState('');
  const [editLoading,         setEditLoading]         = useState(false);

  useEffect(() => {
    loadRequest();
  }, [id]);

  function loadRequest() {
    setLoading(true);
    getRequest(id)
      .then(r => { setRequest(r); setLoading(false); })
      .catch(() => { setError('Failed to load request.'); setLoading(false); });
  }

  function canAct() {
    if (!request || !APPROVER_ROLES.includes(user.role)) return false;
    if (user.role === 'activity_incharge') {
      return request.status === 'pending_activity' &&
             request.activity_incharge.id === user.id;
    }
    if (user.role === 'year_incharge' || user.role === 'hod') {
      return request.status === 'pending_final';
    }
    if (user.role === 'event_coordinator') {
      return request.status === 'pending_coordinator' &&
             request.event_coordinator?.id === user.id;
    }
    return false;
  }

  function actionLabel() {
    if (user.role === 'event_coordinator') return 'Coordinator Confirmation';
    return 'Your Decision';
  }

  async function handleDecision(e) {
    e.preventDefault();
    setActError('');
    if (decision === 'rejected' && !reason.trim()) {
      setActError('A reason is required when rejecting.');
      return;
    }
    setActing(true);
    try {
      await submitDecision(id, { decision, reason: reason || null });
      loadRequest();
      setReason('');
    } catch (err) {
      setActError(err.response?.data?.message ?? 'Action failed.');
    } finally {
      setActing(false);
    }
  }

  function startEdit() {
    setEditForm({
      purpose:              request.purpose,
      start_date:           request.start_date?.slice(0, 10),
      days:                 request.days,
      start_time:           request.start_time,
      end_time:             request.end_time,
      activity_incharge_id: request.activity_incharge.id,
      event_coordinator_id: request.event_coordinator?.id ?? '',
      participantInput:     request.participants.map(p => p.id).join(', '),
      department_id:        request.department.id,
    });
    getDepartments().then(setDepartments).catch(() => {});
    getActivityIncharges().then(setIncharges).catch(() => {});
    getEventCoordinators().then(setEventCoordinators).catch(() => {});
    setEditing(true);
  }

  function setEF(field) {
    return e => setEditForm(f => ({ ...f, [field]: e.target.value }));
  }

  async function handleResubmit(e) {
    e.preventDefault();
    setEditError('');
    const rawIds = editForm.participantInput
      .split(',').map(s => s.trim()).filter(Boolean).map(Number).filter(n => !isNaN(n) && n > 0);
    const participants = rawIds.map(id => ({ student_id: id }));

    setEditLoading(true);
    try {
      await updateRequest(id, {
        purpose:              editForm.purpose,
        start_date:           editForm.start_date,
        days:                 Number(editForm.days),
        start_time:           editForm.start_time,
        end_time:             editForm.end_time,
        activity_incharge_id: Number(editForm.activity_incharge_id),
        event_coordinator_id: editForm.event_coordinator_id ? Number(editForm.event_coordinator_id) : null,
        participants,
      });
      setEditing(false);
      loadRequest();
    } catch (err) {
      setEditError(err.response?.data?.message ?? 'Resubmission failed.');
    } finally {
      setEditLoading(false);
    }
  }

  if (loading) return <div className="container"><p className="muted">Loading…</p></div>;
  if (error)   return <div className="container"><div className="alert alert-error">{error}</div></div>;
  if (!request) return null;

  return (
    <div className="container container-narrow">
      <button className="btn btn-sm btn-outline" onClick={() => navigate(-1)} style={{ marginBottom: '1rem' }}>
        ← Back
      </button>

      <div className="card">
        <div className="card-header">
          <h2>{request.purpose}</h2>
          <StatusBadge status={request.status} />
        </div>

        <div className="detail-grid">
          <div><span className="label">Department</span><span>{request.department.name}</span></div>
          <div><span className="label">Activity In-charge</span><span>{request.activity_incharge.name}</span></div>
          {request.event_coordinator && (
            <div><span className="label">Event Coordinator</span><span>{request.event_coordinator.name}</span></div>
          )}
          <div><span className="label">Start Date</span><span>{request.start_date?.slice(0, 10)}</span></div>
          <div><span className="label">Days</span><span>{request.days}</span></div>
          <div><span className="label">Time</span><span>{request.start_time} – {request.end_time}</span></div>
          <div><span className="label">Submitted</span><span>{new Date(request.created_at).toLocaleString()}</span></div>
        </div>

        <h3>Participants</h3>
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Roll No</th><th>Year</th><th>Section</th></tr>
          </thead>
          <tbody>
            {request.participants.map(p => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.roll_no ?? '—'}</td>
                <td>{p.year ?? '—'}</td>
                <td>{p.section ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Approval History</h3>
        {request.approvals.length === 0 ? (
          <p className="muted">No decisions recorded yet.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Stage</th><th>Approver</th><th>Decision</th><th>Reason</th><th>Date</th></tr>
            </thead>
            <tbody>
              {request.approvals.map((a, i) => (
                <tr key={i}>
                  <td>
                    {a.stage === 1 && 'Stage 1 — Activity IC'}
                    {a.stage === 2 && 'Stage 2 — HOD / Year IC'}
                    {a.stage === 3 && 'Stage 3 — Event Coordinator'}
                  </td>
                  <td>{a.approver.name}</td>
                  <td><span className={`badge badge-${a.decision}`}>{a.decision}</span></td>
                  <td>{a.reason ?? '—'}</td>
                  <td>{new Date(a.decided_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* Rejection reason callout */}
        {request.status === 'rejected' && request.approvals.length > 0 && (() => {
          const last = [...request.approvals].reverse().find(a => a.decision === 'rejected');
          return last?.reason ? (
            <div className="alert alert-error" style={{ marginTop: '1rem' }}>
              <strong>Rejection reason:</strong> {last.reason}
            </div>
          ) : null;
        })()}

        {/* Resubmit button for student */}
        {user.role === 'student' && request.status === 'rejected' && !editing && (
          <div style={{ marginTop: '1.5rem' }}>
            <button className="btn btn-primary" onClick={startEdit}>Edit & Resubmit</button>
          </div>
        )}
      </div>

      {/* ── Edit / Resubmit form ─────────────────────────────────────────── */}
      {editing && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3>Edit & Resubmit</h3>
          <form onSubmit={handleResubmit} className="form">
            {editError && <div className="alert alert-error">{editError}</div>}

            <div className="form-group">
              <label>Purpose *</label>
              <input type="text" value={editForm.purpose} onChange={setEF('purpose')} required />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Department</label>
                <select value={editForm.department_id} onChange={setEF('department_id')}>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Activity In-charge</label>
                <select value={editForm.activity_incharge_id} onChange={setEF('activity_incharge_id')}>
                  {incharges.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Event Coordinator <span className="muted">(optional)</span></label>
              <select value={editForm.event_coordinator_id} onChange={setEF('event_coordinator_id')}>
                <option value="">None</option>
                {eventCoordinators.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={editForm.start_date} onChange={setEF('start_date')} required />
              </div>
              <div className="form-group">
                <label>Days</label>
                <input type="number" min="1" value={editForm.days} onChange={setEF('days')} required />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Start Time</label>
                <input type="time" value={editForm.start_time} onChange={setEF('start_time')} required />
              </div>
              <div className="form-group">
                <label>End Time</label>
                <input type="time" value={editForm.end_time} onChange={setEF('end_time')} required />
              </div>
            </div>

            <div className="form-group">
              <label>Participants (user IDs, comma-separated)</label>
              <input type="text" value={editForm.participantInput} onChange={setEF('participantInput')} />
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-outline" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={editLoading}>
                {editLoading ? 'Resubmitting…' : 'Resubmit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Approval / Coordinator action form ──────────────────────────── */}
      {canAct() && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3>{actionLabel()}</h3>

          {user.role === 'event_coordinator' && (
            <p className="muted" style={{ marginBottom: '1rem' }}>
              Confirm whether the participants actually attended the event. 
              Approving will unlock attendance marking for the class teacher.
            </p>
          )}

          <form onSubmit={handleDecision} className="form">
            {actError && <div className="alert alert-error">{actError}</div>}

            <div className="form-group">
              <label>{user.role === 'event_coordinator' ? 'Confirmation' : 'Decision'}</label>
              <div className="radio-group">
                <label className="radio-label">
                  <input type="radio" value="approved" checked={decision === 'approved'}
                    onChange={() => setDecision('approved')} />
                  {user.role === 'event_coordinator' ? 'Confirm Attendance' : 'Approve'}
                </label>
                <label className="radio-label">
                  <input type="radio" value="rejected" checked={decision === 'rejected'}
                    onChange={() => setDecision('rejected')} />
                  {user.role === 'event_coordinator' ? 'Did Not Attend' : 'Reject'}
                </label>
              </div>
            </div>

            {decision === 'rejected' && (
              <div className="form-group">
                <label>Reason *</label>
                <textarea
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  rows={3}
                  placeholder={
                    user.role === 'event_coordinator'
                      ? 'Explain why attendance is not confirmed…'
                      : 'Explain the reason for rejection…'
                  }
                  required
                />
              </div>
            )}

            <div className="form-actions">
              <button type="submit" className={`btn ${decision === 'approved' ? 'btn-primary' : 'btn-danger'}`} disabled={acting}>
                {acting ? 'Submitting…' : (decision === 'approved'
                  ? (user.role === 'event_coordinator' ? 'Confirm Attendance' : 'Approve')
                  : (user.role === 'event_coordinator' ? 'Mark as Did Not Attend' : 'Reject')
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
