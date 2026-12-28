import { useEffect, useState } from 'react';
import { getRequests, getAttendance, markAttendance } from '../services/api.js';

export default function AttendancePage() {
  const [requests,  setRequests]  = useState([]);
  const [selected,  setSelected]  = useState(null); // request id
  const [attData,   setAttData]   = useState(null);
  const [checked,   setChecked]   = useState({});   // { rsId_date: bool }
  const [loading,   setLoading]   = useState(true);
  const [attLoad,   setAttLoad]   = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState('');
  const [saveMsg,   setSaveMsg]   = useState('');
  const [saveDate,  setSaveDate]  = useState('');

  useEffect(() => {
    getRequests()
      .then(d => setRequests(d.results))
      .catch(() => setError('Failed to load requests.'))
      .finally(() => setLoading(false));
  }, []);

  function handleSelect(e) {
    const reqId = Number(e.target.value);
    setSelected(reqId);
    setAttData(null);
    setChecked({});
    setSaveMsg('');
    if (!reqId) return;

    setAttLoad(true);
    getAttendance(reqId)
      .then(data => {
        setAttData(data);
        // Pre-populate checked state from existing attendance
        const init = {};
        for (const s of data.students) {
          for (const d of data.dates) {
            init[`${s.request_student_id}_${d}`] = s.attendance[d] ?? false;
          }
        }
        setChecked(init);
        setSaveDate(data.dates[0] ?? '');
      })
      .catch(() => setError('Failed to load attendance data.'))
      .finally(() => setAttLoad(false));
  }

  function toggle(rsId, date) {
    const key = `${rsId}_${date}`;
    setChecked(c => ({ ...c, [key]: !c[key] }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaveMsg('');
    if (!saveDate) { setError('Select a date to save.'); return; }

    // Collect present rsIds for the selected date
    const present = attData.students
      .filter(s => checked[`${s.request_student_id}_${saveDate}`])
      .map(s => s.request_student_id);

    setSaving(true);
    try {
      const result = await markAttendance({ date: saveDate, present });
      setSaveMsg(`Saved — ${result.marked} new record(s) marked.`);
    } catch (err) {
      setError(err.response?.data?.message ?? 'Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>Mark Attendance</h1>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && (
        <div className="form-group" style={{ maxWidth: 400 }}>
          <label>Select an approved request</label>
          <select value={selected ?? ''} onChange={handleSelect}>
            <option value="">— choose —</option>
            {requests.map(r => (
              <option key={r.id} value={r.id}>
                {r.purpose} ({r.start_date?.slice(0, 10)})
              </option>
            ))}
          </select>
        </div>
      )}

      {attLoad && <p className="muted">Loading attendance data…</p>}

      {attData && (
        <form onSubmit={handleSave}>
          <div className="page-header" style={{ marginTop: '1.5rem' }}>
            <h2>{attData.purpose}</h2>
          </div>

          <div className="form-group" style={{ maxWidth: 200 }}>
            <label>Date to save</label>
            <select value={saveDate} onChange={e => setSaveDate(e.target.value)}>
              {attData.dates.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {attData.students.length === 0 ? (
            <p className="muted">No students from your class on this request.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Roll No</th>
                  {attData.dates.map(d => <th key={d}>{d}</th>)}
                </tr>
              </thead>
              <tbody>
                {attData.students.map(s => (
                  <tr key={s.request_student_id}>
                    <td>{s.name}</td>
                    <td>{s.roll_no}</td>
                    {attData.dates.map(d => (
                      <td key={d} className="text-center">
                        <input
                          type="checkbox"
                          checked={!!checked[`${s.request_student_id}_${d}`]}
                          onChange={() => toggle(s.request_student_id, d)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {saveMsg && <div className="alert alert-success">{saveMsg}</div>}

          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : `Save Attendance for ${saveDate}`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
