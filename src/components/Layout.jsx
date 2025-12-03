import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import { useAuth } from '../context/AuthContext';
import { ROLE_MENU } from '../data/mockData';

const Layout = () => {
  const { user } = useAuth();
  const menu = ROLE_MENU[user.role] ?? [];

  return (
    <div className="app-shell">
      <Sidebar menu={menu} />
      <main className="app-main">
        <TopBar />
        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;

