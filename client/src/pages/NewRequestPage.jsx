import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createRequest, getDepartments, getActivityIncharges, getEventCoordinators } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function NewRequestPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [departments,         setDepartments]         = useState([]);
  const [activityIncharges,   setActivityIncharges]   = useState([]);
  const [eventCoordinators,   setEventCoordinators]   = useState([]);
  const [error,               setError]               = useState('');
  const [loading,             setLoading]             = useState(false);

  const [form, setForm] = useState({
    department_id:        '',
    activity_incharge_id: '',
    event_coordinator_id: '',
    purpose:              '',
    start_date:           '',
    days:                 1,
    start_time:           '',
    end_time:             '',
    undertaking_accepted: false,
    participantInput:     '', // comma-separated student IDs
  });

  useEffect(() => {
    getDepartments().then(setDepartments).catch(() => {});
    getActivityIncharges().then(setActivityIncharges).catch(() => {});
    getEventCoordinators().then(setEventCoordinators).catch(() => {});
  }, []);

  function set(field) {
    return e => setForm(f => ({ ...f, [field]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!form.undertaking_accepted) {
      setError('You must accept the undertaking declaration to submit.');
      return;
    }

    // Parse participant IDs — allow student IDs (numbers) entered comma-separated
    const rawIds = form.participantInput
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .map(Number)
      .filter(n => !isNaN(n) && n > 0);

    const participants = rawIds.map(id => ({ student_id: id }));

    setLoading(true);
    try {
      await createRequest({
        department_id:        Number(form.department_id),
        activity_incharge_id: Number(form.activity_incharge_id),
        event_coordinator_id: form.event_coordinator_id ? Number(form.event_coordinator_id) : null,
        purpose:              form.purpose,
        start_date:           form.start_date,
        days:                 Number(form.days),
        start_time:           form.start_time,
        end_time:             form.end_time,
        undertaking_accepted: form.undertaking_accepted,
        participants,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container container-narrow">
      <div className="page-header">
        <h1>New Compensation Request</h1>
      </div>

      <form onSubmit={handleSubmit} className="form card">
        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label>Event / Purpose *</label>
          <input
            type="text"
            value={form.purpose}
            onChange={set('purpose')}
            placeholder="e.g. National Hackathon 2027"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Department *</label>
            <select value={form.department_id} onChange={set('department_id')} required>
              <option value="">Select department</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Activity In-charge *</label>
            <select value={form.activity_incharge_id} onChange={set('activity_incharge_id')} required>
              <option value="">Select in-charge</option>
              {activityIncharges.map(u => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label>Event Coordinator <span className="muted">(optional — required for attendance approval)</span></label>
          <select value={form.event_coordinator_id} onChange={set('event_coordinator_id')}>
            <option value="">Select event coordinator</option>
            {eventCoordinators.map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
          <small className="hint">
            If selected, the coordinator must confirm attendance after the event before the class teacher can mark it.
          </small>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Start Date *</label>
            <input type="date" value={form.start_date} onChange={set('start_date')} required />
          </div>
          <div className="form-group">
            <label>Number of Days *</label>
            <input type="number" min="1" value={form.days} onChange={set('days')} required />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Start Time *</label>
            <input type="time" value={form.start_time} onChange={set('start_time')} required />
          </div>
          <div className="form-group">
            <label>End Time *</label>
            <input type="time" value={form.end_time} onChange={set('end_time')} required />
          </div>
        </div>

        <div className="form-group">
          <label>Additional Participants</label>
          <input
            type="text"
            value={form.participantInput}
            onChange={set('participantInput')}
            placeholder="Enter student user IDs, comma-separated (e.g. 13, 14, 15)"
          />
          <small className="hint">
            Your own account is included automatically. Enter user IDs of teammates.
          </small>
        </div>

        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.undertaking_accepted}
              onChange={set('undertaking_accepted')}
              required
            />
            <span>
              I confirm that participation in this event is voluntary. I understand that I am
              responsible for making up any academic work missed during my absence, and that
              attendance will only be granted if this request is approved.
            </span>
          </label>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/dashboard')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Submitting…' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
