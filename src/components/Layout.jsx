import { Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useAuth, ROLE_MENU } from '../context/AuthContext';

const Layout = () => {
  const { user } = useAuth();
  const menu = ROLE_MENU[user.role] ?? [];
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { pathname } = useLocation();

  const pageTitleMap = {
    '/dashboard': 'Dashboard',
    '/timetable': 'Timetable',
    '/manage': 'Manage',
    '/attendance': 'Attendance',
    '/staff-attendance': 'Staff Attendance',
    '/student-attendance': 'Student Attendance',
    '/student-exams': 'Student Exams',
    '/create-exam': 'Create Exam',
    '/reports': 'Reports',
  };

  return (
    <div className={`app-shell${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
      <Sidebar menu={menu} collapsed={sidebarCollapsed} />
      <main className="app-main">
        <TopBar 
          pageTitle={pageTitleMap[pathname] || 'Dashboard'} 
          onToggleSidebar={() => setSidebarCollapsed(prev => !prev)}
          sidebarCollapsed={sidebarCollapsed}
        />
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
