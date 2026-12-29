import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRequests } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ApprovalQueuePage() {
  const { user }  = useAuth();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [page,    setPage]    = useState(1);

  useEffect(() => {
    setLoading(true);
    getRequests({ page })
      .then(setData)
      .catch(() => setError('Failed to load requests.'))
      .finally(() => setLoading(false));
  }, [page]);

  const roleLabel = {
    activity_incharge: 'Assigned to You',
    year_incharge:     'Pending Final Approval (Your Department)',
    hod:               'Pending Final Approval (Your Department)',
    event_coordinator: 'Pending Your Confirmation',
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>Approval Queue</h1>
        <span className="muted">{roleLabel[user.role]}</span>
      </div>

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && data && (
        <>
          {data.results.length === 0 ? (
            <p className="muted">No requests pending your action.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Purpose</th>
                  <th>Department</th>
                  <th>Start Date</th>
                  <th>Days</th>
                  <th>Participants</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.results.map(r => (
                  <tr key={r.id}>
                    <td>{r.purpose}</td>
                    <td>{r.department_id}</td>
                    <td>{r.start_date?.slice(0, 10)}</td>
                    <td>{r.days}</td>
                    <td>{r.participant_count}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{new Date(r.created_at).toLocaleDateString()}</td>
                    <td>
                      <Link to={`/requests/${r.id}`} className="btn btn-sm btn-primary">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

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
