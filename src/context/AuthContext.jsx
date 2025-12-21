import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'edusync-users';
const USER_KEY = 'edusync-user';
export const ROLES = ['SuperAdmin', 'TimetableAdmin', 'Faculty', 'AttendanceManager', 'Student'];
export const ROLE_MENU = {
  SuperAdmin: ['Dashboard', 'Timetable', 'Manage', 'Attendance', 'Staff Attendance', 'Student Attendance', 'Create Exam', 'Reports'],
  TimetableAdmin: ['Dashboard', 'Timetable', 'Manage', 'Staff Attendance', 'Student Attendance', 'Create Exam', 'Reports'],
  Faculty: ['Dashboard', 'Timetable', 'Attendance', 'Staff Attendance', 'Student Attendance'],
  AttendanceManager: ['Dashboard', 'Attendance', 'Student Attendance', 'Reports'],
  Student: ['Dashboard', 'Timetable', 'Student Attendance', 'Student Exams'],
};

export const AuthProvider = ({ children }) => {
  const [profiles, setProfiles] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem(USER_KEY);
    return saved ? JSON.parse(saved) : null;
  });
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      if (bootstrapped || profiles.length) return;
      try {
        const response = await fetch('/seed.json');
        if (!response.ok) throw new Error('Failed to fetch seed users');
        const data = await response.json();
        if (Array.isArray(data.users) && data.users.length) {
          setProfiles(data.users);
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Failed to load seed users', error);
      } finally {
        setBootstrapped(true);
      }
    };
    bootstrap();
  }, [bootstrapped, profiles.length]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_KEY);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profiles));
  }, [profiles]);

  const login = (userId) => {
    const found = profiles.find((u) => u.id === userId);
    if (!found) return false;
    setUser(found);
    return true;
  };

  const createProfile = (profile) => {
    const id = profile.id || `user-${crypto.randomUUID?.() ?? Date.now()}`;
    const nextProfile = { ...profile, id };
    setProfiles((prev) => {
      const exists = prev.find((p) => p.id === id);
      return exists ? prev.map((p) => (p.id === id ? nextProfile : p)) : [...prev, nextProfile];
    });
    setUser(nextProfile);
    return id;
  };

  const logout = () => setUser(null);

  const value = useMemo(
    () => ({
      user,
      users: profiles,
      login,
      logout,
      createProfile,
      roles: ROLES,
    }),
    [user, profiles],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

