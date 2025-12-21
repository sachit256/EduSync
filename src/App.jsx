import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ManageEntities from './pages/ManageEntities.jsx';
import Timetable from './pages/Timetable.jsx';
import Attendance from './pages/Attendance.jsx';
import Reports from './pages/Reports.jsx';
import StaffAttendance from './pages/StaffAttendance.jsx';
import StudentAttendance from './pages/StudentAttendance.jsx';
import CreateExam from './pages/CreateExam.jsx';
import StudentExams from './pages/StudentExams.jsx';

const App = () => (
  <Routes>
    <Route path="/login" element={<Login />} />

    <Route element={<ProtectedRoute />}>
      <Route element={<Layout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/timetable" element={<Timetable />} />
        <Route path="/attendance" element={<Attendance />} />
        <Route path="/staff-attendance" element={<StaffAttendance />} />
        <Route path="/student-attendance" element={<StudentAttendance />} />
        <Route path="/student-exams" element={<StudentExams />} />
        <Route path="/reports" element={<Reports />} />
        <Route element={<ProtectedRoute roles={['SuperAdmin', 'TimetableAdmin']} />}>
          <Route path="/manage" element={<ManageEntities />} />
          <Route path="/create-exam" element={<CreateExam />} />
        </Route>
      </Route>
    </Route>

    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);

export default App;


