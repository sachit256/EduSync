import { NavLink } from 'react-router-dom';
import { 
  HiHome, 
  HiCalendar, 
  HiFolder, 
  HiCheckCircle, 
  HiChartBar,
  HiAcademicCap
} from 'react-icons/hi';

const iconMap = {
  Dashboard: HiHome,
  Timetable: HiCalendar,
  Manage: HiFolder,
  Attendance: HiCheckCircle,
  Reports: HiChartBar,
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
        <div className="brand-icon">
          <HiAcademicCap />
        </div>
        {!collapsed && (
          <div>
            <p className="brand-title">EduSync</p>
            <p className="brand-subtitle">Admin Portal</p>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) => {
          const Icon = iconMap[item];
          return (
            <NavLink key={item} to={routeMap[item]} className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}>
              <span className="nav-icon"><Icon /></span>
              {!collapsed && <span className="nav-label">{item}</span>}
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <p className="footer-name">{collapsed ? 'SJ' : 'Dr. Sarah Johnson'}</p>
        {!collapsed && <p className="footer-role">Admin</p>}
      </div>
    </aside>
  );
};

export default Sidebar;

