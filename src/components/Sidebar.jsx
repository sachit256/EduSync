import { NavLink } from 'react-router-dom';
import { 
  HiHome, 
  HiCalendar, 
  HiFolder, 
  HiCheckCircle, 
  HiChartBar,
  HiSparkles,
  HiUserGroup,
  HiAcademicCap,
  HiClipboard,
  HiBookOpen
} from 'react-icons/hi';

const iconMap = {
  Dashboard: HiHome,
  Timetable: HiCalendar,
  Manage: HiFolder,
  Attendance: HiCheckCircle,
  Reports: HiChartBar,
  'Staff Attendance': HiUserGroup,
  'Student Attendance': HiAcademicCap,
  'Student Exams': HiBookOpen,
  'Create Exam': HiClipboard,
};

const routeMap = {
  Dashboard: '/dashboard',
  Timetable: '/timetable',
  Manage: '/manage',
  Attendance: '/attendance',
  'Staff Attendance': '/staff-attendance',
  'Student Attendance': '/student-attendance',
  'Student Exams': '/student-exams',
  'Create Exam': '/create-exam',
  Reports: '/reports',
};

const Sidebar = ({ menu, collapsed = false }) => {
  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="brand">
        <div className="brand-icon">
          <HiSparkles />
        </div>
        {!collapsed && (
          <div>
            <p className="brand-title">Demo</p>
            <p className="brand-subtitle">Admin Portal</p>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {menu.map((item) => {
          const Icon = iconMap[item] || HiHome; // Fallback to HiHome if icon not found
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

