import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const ROLE_LABELS = {
  student:           'Student',
  activity_incharge: 'Activity In-charge',
  year_incharge:     'Year In-charge',
  hod:               'HOD',
  class_teacher:     'Class Teacher',
  admin:             'Admin',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <span className="navbar-brand">Digital Compensation Form</span>
      {user && (
        <div className="navbar-user">
          <span className="navbar-name">{user.name}</span>
          <span className="navbar-role">{ROLE_LABELS[user.role] ?? user.role}</span>
          <button className="btn btn-sm btn-outline" onClick={handleLogout}>
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
