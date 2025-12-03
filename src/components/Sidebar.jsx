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

const Sidebar = ({ menu }) => {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">🎓</div>
        <div>
          <p className="brand-title">EduSync</p>
          <p className="brand-subtitle">Admin Portal</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) => (
          <NavLink key={item} to={routeMap[item]} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
            <span className="nav-icon">{iconMap[item]}</span>
            <span>{item}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <p className="footer-name">Dr. Sarah Johnson</p>
        <p className="footer-role">Admin</p>
      </div>
    </aside>
  );
};

export default Sidebar;

