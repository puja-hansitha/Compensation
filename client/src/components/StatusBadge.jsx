export default function StatusBadge({ status }) {
  const labels = {
    pending_activity:    'Pending Activity IC',
    pending_final:       'Pending Final Approval',
    pending_coordinator: 'Pending Coordinator',
    approved:            'Approved',
    rejected:            'Rejected',
  };
  return (
    <span className={`badge badge-${status}`}>
      {labels[status] ?? status}
    </span>
  );
}
