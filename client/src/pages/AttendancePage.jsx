import { useEffect, useState } from 'react';
import { getClassSummary, acknowledgeRequest } from '../services/api.js';

const TODAY = new Date().toISOString().slice(0, 10);

function fmt(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function dateRangeLabel(start_date, days) {
  if (days === 1) return fmt(start_date);
  const end = new Date(start_date);
  end.setUTCDate(end.getUTCDate() + days - 1);
  return `${fmt(start_date)} – ${fmt(end.toISOString().slice(0, 10))}`;
}

// ── Section header ────────────────────────────────────────────────────────────
function SectionHeader({ icon, title, count, description, color }) {
  return (
    <div style={{ marginBottom: '1rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '1.25rem' }}>{icon}</span>
        <h2 style={{ margin: 0, color }}>
          {title}
          <span style={{
            marginLeft: '0.5rem', fontSize: '0.875rem', fontWeight: 600,
            background: color + '22', color, padding: '0.1rem 0.5rem',
            borderRadius: '999px',
          }}>
            {count} student{count !== 1 ? 's' : ''}
          </span>
        </h2>
      </div>
      <p className="muted" style={{ margin: '0.3rem 0 0 1.75rem', fontSize: '0.85rem' }}>
        {description}
      </p>
    </div>
  );
}

// ── Event card ────────────────────────────────────────────────────────────────
function EventCard({ r, children, highlight }) {
  return (
    <div className="card" style={{
      marginBottom: '1rem',
      borderLeft: highlight ? '4px solid #f08c00' : undefined,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1rem' }}>{r.purpose}</div>
          <div className="muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
            {dateRangeLabel(r.start_date, r.days)} · {r.start_time}–{r.end_time} · {r.department}
            {r.event_coordinator && ` · Coordinator: ${r.event_coordinator}`}
          </div>
        </div>
        {highlight && (
          <span style={{
            fontSize: '0.78rem', fontWeight: 700, background: '#fff3bf',
            color: '#846d00', padding: '0.2rem 0.6rem', borderRadius: '4px',
            whiteSpace: 'nowrap',
          }}>
            🔴 Happening today
          </span>
        )}
      </div>
      <div style={{ marginTop: '0.75rem' }}>{children}</div>
    </div>
  );
}

// ── Student rows ──────────────────────────────────────────────────────────────
function StudentTable({ students, extraCol }) {
  return (
    <table className="table" style={{ marginBottom: 0 }}>
      <thead>
        <tr>
          <th>Name</th>
          <th>Roll No</th>
          {extraCol && <th>{extraCol.header}</th>}
        </tr>
      </thead>
      <tbody>
        {students.map(s => (
          <tr key={s.id}>
            <td>{s.name}</td>
            <td>{s.roll_no ?? '—'}</td>
            {extraCol && <td>{extraCol.value(s)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AttendancePage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [acking,  setAcking]  = useState(null); // request id being acknowledged

  function load() {
    setLoading(true);
    getClassSummary()
      .then(setData)
      .catch(() => setError('Failed to load data.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function handleAcknowledge(requestId) {
    setAcking(requestId);
    try {
      await acknowledgeRequest(requestId);
      // Optimistically flip the flag without a full reload
      setData(prev => prev.map(r =>
        r.id === requestId ? { ...r, acknowledged: true } : r
      ));
    } catch {
      // Silently ignore — the button stays available to retry
    } finally {
      setAcking(null);
    }
  }

  if (loading) return <div className="container"><p className="muted">Loading…</p></div>;
  if (error)   return <div className="container"><div className="alert alert-error">{error}</div></div>;
  if (!data)   return null;

  // Bucket requests into four groups
  const needMarking        = data.filter(r => r.status === 'approved');
  const awaitingCoordinator = data.filter(r => r.status === 'pending_coordinator');
  const pendingApproval    = data.filter(r => r.status === 'pending_activity' || r.status === 'pending_final');
  const rejected           = data.filter(r => r.status === 'rejected');

  const countStudents = bucket => bucket.reduce((n, r) => n + r.students.length, 0);

  // Summary stat cards
  const stats = [
    { label: 'Need marking',       count: countStudents(needMarking),          color: '#2f9e44' },
    { label: 'At event / unconfirmed', count: countStudents(awaitingCoordinator), color: '#f08c00' },
    { label: 'Pending approval',   count: countStudents(pendingApproval),       color: '#1971c2' },
    { label: 'Rejected',           count: countStudents(rejected),              color: '#c92a2a' },
  ];

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Class — Event Participation</h1>
        <span className="muted" style={{ fontSize: '0.85rem' }}>Today: {fmt(TODAY)}</span>
      </div>

      {/* Stat strip */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        {stats.map(s => (
          <div key={s.label} className="card" style={{ flex: '1 1 160px', textAlign: 'center', padding: '0.75rem' }}>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: s.color }}>{s.count}</div>
            <div className="muted" style={{ fontSize: '0.8rem' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* ── Section 1: Need Marking ──────────────────────────────────────── */}
      <section style={{ marginBottom: '2.5rem' }}>
        <SectionHeader
          icon="📋"
          title="Need Marking in Attendance Portal"
          count={countStudents(needMarking)}
          description="Coordinator has confirmed attendance. Mark these students present in the external portal for the dates listed."
          color="#2f9e44"
        />

        {needMarking.length === 0 ? (
          <p className="muted">No events awaiting marking.</p>
        ) : (
          needMarking.map(r => (
            <EventCard key={r.id} r={r} highlight={r.is_active_now}>
              <StudentTable
                students={r.students}
                extraCol={{
                  header: 'Mark present on',
                  value:  () => r.dates.map(fmt).join(', '),
                }}
              />

              {/* Mark as noted */}
              <div style={{ marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {r.acknowledged ? (
                  <span style={{ fontSize: '0.85rem', color: '#2f9e44', fontWeight: 600 }}>
                    ✅ Marked as noted
                  </span>
                ) : (
                  <button
                    className="btn btn-sm btn-outline"
                    disabled={acking === r.id}
                    onClick={() => handleAcknowledge(r.id)}
                    style={{ borderColor: '#2f9e44', color: '#2f9e44' }}
                  >
                    {acking === r.id ? 'Saving…' : '✓ Mark as noted'}
                  </button>
                )}
                <span className="muted" style={{ fontSize: '0.78rem' }}>
                  Clicking this confirms you have updated the attendance portal.
                </span>
              </div>
            </EventCard>
          ))
        )}
      </section>

      {/* ── Section 2: Awaiting Coordinator ─────────────────────────────── */}
      <section style={{ marginBottom: '2.5rem' }}>
        <SectionHeader
          icon="⏳"
          title="At Event — Awaiting Coordinator Confirmation"
          count={countStudents(awaitingCoordinator)}
          description="Approved by HOD / Year IC. Event coordinator has not yet confirmed attendance. Do not mark these students absent."
          color="#f08c00"
        />

        {awaitingCoordinator.length === 0 ? (
          <p className="muted">No events pending coordinator confirmation.</p>
        ) : (
          awaitingCoordinator.map(r => (
            <EventCard key={r.id} r={r} highlight={r.is_active_now}>
              {r.coordinator_overdue && (
                <div style={{
                  background: '#fff3bf', border: '1px solid #f59f00',
                  borderRadius: '6px', padding: '0.5rem 0.75rem',
                  fontSize: '0.82rem', color: '#846d00', marginBottom: '0.75rem',
                }}>
                  ⚠️ Event ended more than 2 days ago and coordinator has not confirmed. Follow up with{' '}
                  {r.event_coordinator ?? 'the coordinator'}.
                </div>
              )}
              <StudentTable students={r.students} />
            </EventCard>
          ))
        )}
      </section>

      {/* ── Section 3: Pending Approval ──────────────────────────────────── */}
      <section style={{ marginBottom: '2.5rem' }}>
        <SectionHeader
          icon="📝"
          title="Pending Approval"
          count={countStudents(pendingApproval)}
          description="Forms still going through the approval chain. No action needed yet — just be aware these students may be absent soon."
          color="#1971c2"
        />

        {pendingApproval.length === 0 ? (
          <p className="muted">No requests pending approval.</p>
        ) : (
          pendingApproval.map(r => (
            <EventCard key={r.id} r={r} highlight={r.is_active_now}>
              <StudentTable students={r.students} />
            </EventCard>
          ))
        )}
      </section>

      {/* ── Section 4: Rejected ──────────────────────────────────────────── */}
      <section>
        <SectionHeader
          icon="❌"
          title="Rejected"
          count={countStudents(rejected)}
          description="These requests were rejected. Students have no excusal — treat absences normally."
          color="#c92a2a"
        />

        {rejected.length === 0 ? (
          <p className="muted">No rejected requests.</p>
        ) : (
          rejected.map(r => (
            <EventCard key={r.id} r={r}>
              <StudentTable students={r.students} />
            </EventCard>
          ))
        )}
      </section>
    </div>
  );
}
