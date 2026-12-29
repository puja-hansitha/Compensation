import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';

import LoginPage         from './pages/LoginPage.jsx';
import StudentDashboard  from './pages/StudentDashboard.jsx';
import NewRequestPage    from './pages/NewRequestPage.jsx';
import RequestDetailPage from './pages/RequestDetailPage.jsx';
import ApprovalQueuePage from './pages/ApprovalQueuePage.jsx';
import AttendancePage    from './pages/AttendancePage.jsx';
import AdminPage         from './pages/AdminPage.jsx';

const APPROVER_ROLES = ['activity_incharge', 'year_incharge', 'hod', 'event_coordinator'];

function RoleRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'student')       return <Navigate to="/dashboard" replace />;
  if (APPROVER_ROLES.includes(user.role)) return <Navigate to="/approvals" replace />;
  if (user.role === 'class_teacher') return <Navigate to="/attendance" replace />;
  if (user.role === 'admin')         return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
}

function ProtectedRoute({ children, roles }) {
  const { token, user } = useAuth();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container" style={{ marginTop: '2rem' }}>
        <h2>Access Denied</h2>
        <p>You do not have permission to view this page.</p>
      </div>
    );
  }
  return children;
}

function Layout({ children }) {
  const { token } = useAuth();
  return (
    <>
      {token && <Navbar />}
      <main className="main-content">{children}</main>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/"      element={<RoleRedirect />} />

          <Route path="/dashboard" element={
            <ProtectedRoute roles={['student']}>
              <StudentDashboard />
            </ProtectedRoute>
          } />

          <Route path="/requests/new" element={
            <ProtectedRoute roles={['student']}>
              <NewRequestPage />
            </ProtectedRoute>
          } />

          <Route path="/requests/:id" element={
            <ProtectedRoute roles={['student','activity_incharge','year_incharge','hod','class_teacher','event_coordinator','admin']}>
              <RequestDetailPage />
            </ProtectedRoute>
          } />

          <Route path="/approvals" element={
            <ProtectedRoute roles={APPROVER_ROLES}>
              <ApprovalQueuePage />
            </ProtectedRoute>
          } />

          <Route path="/attendance" element={
            <ProtectedRoute roles={['class_teacher']}>
              <AttendancePage />
            </ProtectedRoute>
          } />

          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}>
              <AdminPage />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
