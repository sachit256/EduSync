import { NavLink } from 'react-router-dom';

const iconMap = {
  Dashboard: '🏠',
  Timetable: '📅',
  Manage: '🗂️',
  Attendance: '✅',
  Reports: '📊',
};

const routeMap = {
  Dashboard: '/dashboard',
  Timetable: '/timetable',
  Manage: '/manage',
  Attendance: '/attendance',
  Reports: '/reports',
};

const Sidebar = ({ menu, collapsed = false }) => {
  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="brand">
        <div className="brand-icon">🎓</div>
        {!collapsed && (
          <div>
            <p className="brand-title">EduSync</p>
            <p className="brand-subtitle">Admin Portal</p>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) => (
          <NavLink key={item} to={routeMap[item]} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <span className="nav-icon">{iconMap[item]}</span>
            {!collapsed && <span className="nav-label">{item}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p className="footer-name">{collapsed ? 'SJ' : 'Dr. Sarah Johnson'}</p>
        {!collapsed && <p className="footer-role">Admin</p>}
      </div>
    </aside>
  );
};

export default Sidebar;

