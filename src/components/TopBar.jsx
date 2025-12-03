import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const labelMap = {
  '/dashboard': 'Admin Dashboard',
  '/timetable': 'Timetable Management',
  '/manage': 'Configuration',
  '/attendance': 'Attendance Center',
  '/reports': 'Insights & Reports',
};

const TopBar = ({ onAction }) => {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();

  return (
    <header className="topbar">
      <div>
        <p className="topbar-breadcrumb">Admin Dashboard</p>
        <h1 className="topbar-title">{labelMap[pathname] ?? 'Welcome'}</h1>
        <p className="topbar-subtitle">Welcome back! Here&apos;s what&apos;s happening today.</p>
      </div>
      <div className="topbar-actions">
        {pathname === '/timetable' && onAction && (
          <button className="btn primary" onClick={onAction}>
            + Add Time Slot
          </button>
        )}
        <div className="avatar-chip">
          <div className="avatar-circle">{user?.name?.[0]}</div>
          <div>
            <p className="avatar-name">{user?.name}</p>
            <p className="avatar-role">{user?.role}</p>
          </div>
        </div>
        <button className="btn ghost" onClick={logout}>
          Logout
        </button>
      </div>
    </header>
  );
};

export default TopBar;

