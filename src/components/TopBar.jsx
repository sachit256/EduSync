import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  HiChevronLeft, 
  HiChevronRight, 
  HiAcademicCap, 
  HiSearch, 
  HiBell, 
  HiChevronDown,
  HiLogout
} from 'react-icons/hi';

const TopBar = ({ pageTitle, onToggleSidebar, sidebarCollapsed }) => {
  const { user, logout } = useAuth();
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showMonthDropdown, setShowMonthDropdown] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toLocaleString('default', { month: 'long' }));
  const [searchQuery, setSearchQuery] = useState('');
  const profileRef = useRef(null);
  const monthRef = useRef(null);

  

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
      if (monthRef.current && !monthRef.current.contains(event.target)) {
        setShowMonthDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button 
          type="button" 
          className="sidebar-toggle-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          {sidebarCollapsed ? <HiChevronRight /> : <HiChevronLeft />}
        </button>
        <div className="topbar-brand">
          <div className="topbar-brand-icon">
            <HiAcademicCap />
          </div>
          <h1 className="topbar-title">{pageTitle}</h1>
        </div>
      </div>

      <div className="topbar-center">
        <div className="search-bar">
          <span className="search-icon">
            <HiSearch />
          </span>
          <input
            type="text"
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      <div className="topbar-right">
        <div className="notification-bell">
          <HiBell className="bell-icon" />
          <span className="notification-badge">3</span>
        </div>

        <div className="user-profile" ref={profileRef}>
          <button
            type="button"
            className={`user-profile-btn${showProfileDropdown ? ' active' : ''}`}
            onClick={() => setShowProfileDropdown(!showProfileDropdown)}
          >
            <div className="user-avatar">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="user-info">
              <p className="user-name">{user?.name || 'User'}</p>
              <p className="user-role">{user?.role || 'Guest'}</p>
            </div>
            <HiChevronDown className={`dropdown-chevron${showProfileDropdown ? ' rotated' : ''}`} />
          </button>
          {showProfileDropdown && (
            <div className="profile-dropdown">
              <button type="button" className="dropdown-item" onClick={logout}>
                <HiLogout />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopBar;

