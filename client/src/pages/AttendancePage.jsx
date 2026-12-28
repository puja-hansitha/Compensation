import { useEffect, useState } from 'react';
import { getClassSummary } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

const COMP_LABELS = {
  full:    { label: 'Full compensation',     cls: 'badge-approved' },
  partial: { label: 'Partial compensation',  cls: 'badge-pending_final' },
  none:    { label: 'No compensation yet',   cls: 'badge-pending_activity' },
};

function CompBadge({ status }) {
  if (!status) return null;
  const { label, cls } = COMP_LABELS[status] ?? {};
  return <span className={`badge ${cls}`}>{label}</span>;
}

export default function ClassTeacherPage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [tab,     setTab]     = useState('approved'); // 'approved' | 'pending' | 'all'

  useEffect(() => {
    getClassSummary()
      .then(setData)
      .catch(() => setError('Failed to load data.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = data
    ? data.filter(r =>
        tab === 'all'      ? true :
        tab === 'approved' ? r.status === 'approved' :
        /* pending */        r.status === 'pending_activity' || r.status === 'pending_final'
      )
    : [];

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Class — Event Participation</h1>
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && data && (
        <>
          {/* Summary counts */}
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
            <div className="card" style={{ flex: '1 1 180px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#3b5bdb' }}>
                {data.filter(r => r.status === 'approved').length}
              </div>
              <div className="muted">Approved events</div>
            </div>
            <div className="card" style={{ flex: '1 1 180px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#f08c00' }}>
                {data.filter(r => r.status === 'pending_activity' || r.status === 'pending_final').length}
              </div>
              <div className="muted">Pending approval</div>
            </div>
            <div className="card" style={{ flex: '1 1 180px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', fontWeight: 800, color: '#c92a2a' }}>
                {data.filter(r => r.status === 'rejected').length}
              </div>
              <div className="muted">Rejected</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="tabs">
            <button className={`tab ${tab === 'approved' ? 'tab-active' : ''}`} onClick={() => setTab('approved')}>
              Approved
            </button>
            <button className={`tab ${tab === 'pending'  ? 'tab-active' : ''}`} onClick={() => setTab('pending')}>
              Pending
            </button>
            <button className={`tab ${tab === 'all'      ? 'tab-active' : ''}`} onClick={() => setTab('all')}>
              All
            </button>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            {filtered.length === 0 ? (
              <p className="muted">No requests in this category.</p>
            ) : (
              filtered.map(r => (
                <div key={r.id} className="card" style={{ marginBottom: '1.25rem' }}>
                  {/* Event header */}
                  <div className="card-header">
                    <div>
                      <h2 style={{ marginBottom: '0.2rem' }}>{r.purpose}</h2>
                      <span className="muted" style={{ fontSize: '0.85rem' }}>
                        {r.start_date} · {r.days} day{r.days > 1 ? 's' : ''} · {r.start_time}–{r.end_time} · {r.department} · {r.activity_incharge}
                      </span>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>

                  {/* Students table */}
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Roll No</th>
                        {r.status === 'approved' && (
                          <>
                            <th>Days absent</th>
                            <th>Compensation</th>
                            {r.dates?.map(d => <th key={d}>{d}</th>)}
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {r.students.map(s => (
                        <tr key={s.id}>
                          <td>{s.name}</td>
                          <td>{s.roll_no ?? '—'}</td>
                          {r.status === 'approved' && (
                            <>
                              <td>{s.total_days}</td>
                              <td><CompBadge status={s.compensation_status} /></td>
                              {s.dates.map(d => (
                                <td key={d} className="text-center">
                                  {s.marked_dates.includes(d) ? '✅' : '—'}
                                </td>
                              ))}
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
