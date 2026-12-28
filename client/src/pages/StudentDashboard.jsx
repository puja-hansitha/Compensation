import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRequests } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';

export default function StudentDashboard() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [filters, setFilters] = useState({ status: '', purpose: '', page: 1 });

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (filters.status)  params.status  = filters.status;
    if (filters.purpose) params.purpose = filters.purpose;
    params.page = filters.page;

    getRequests(params)
      .then(setData)
      .catch(() => setError('Failed to load requests.'))
      .finally(() => setLoading(false));
  }, [filters]);

  function handleFilter(e) {
    e.preventDefault();
    setFilters(f => ({ ...f, page: 1 }));
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Requests</h1>
        <Link to="/requests/new" className="btn btn-primary">+ New Request</Link>
      </div>

      <form onSubmit={handleFilter} className="filter-bar">
        <select
          value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}
        >
          <option value="">All statuses</option>
          <option value="pending_activity">Pending Activity IC</option>
          <option value="pending_final">Pending Final</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <input
          type="text"
          placeholder="Search purpose…"
          value={filters.purpose}
          onChange={e => setFilters(f => ({ ...f, purpose: e.target.value, page: 1 }))}
        />
      </form>

      {error   && <div className="alert alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && data && (
        <>
          {data.results.length === 0 ? (
            <p className="muted">No requests yet. <Link to="/requests/new">Submit one now.</Link></p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Purpose</th>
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
                    <td>{r.start_date?.slice(0, 10)}</td>
                    <td>{r.days}</td>
                    <td>{r.participant_count}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{new Date(r.created_at).toLocaleDateString()}</td>
                    <td><Link to={`/requests/${r.id}`} className="btn btn-sm btn-outline">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="pagination">
            <button
              className="btn btn-sm btn-outline"
              disabled={filters.page <= 1}
              onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}
            >← Prev</button>
            <span>Page {filters.page}</span>
            <button
              className="btn btn-sm btn-outline"
              disabled={data.results.length < 20}
              onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}
            >Next →</button>
          </div>
        </>
      )}
    </div>
  );
}
