import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { 
  HiUsers, 
  HiAcademicCap, 
  HiBookOpen, 
  HiClock,
  HiCheckCircle
} from 'react-icons/hi';

const statCards = (data) => [
  {
    label: 'Total Students',
    value: data.totalStudents,
    sub: '+12% from last month',
    icon: HiUsers,
    accent: 'success',
  },
  {
    label: 'Faculty Members',
    value: data.facultyCount,
    sub: '+2% from last month',
    icon: HiAcademicCap,
    accent: 'primary',
  },
  {
    label: 'Total Classes',
    value: data.scheduledSessions,
    sub: '+5% from last month',
    icon: HiBookOpen,
    accent: 'warning',
  },
  {
    label: "Today's Classes",
    value: data.todaySessions,
    sub: 'Active today',
    icon: HiClock,
    accent: 'info',
  },
];

const actionTitles = {
  addStudent: 'Add Student',
  addFaculty: 'Add Faculty Member',
  scheduleClass: 'Schedule Class Session',
  createClass: 'Create Subject / Class',
};

const Dashboard = () => {
  const {
    students,
    faculty,
    classSessions,
    attendanceRecords,
    batches,
    departments,
    subjects,
    rooms,
    timeSlots,
    daysOfWeek,
    createSession,
    upsertEntity,
    setStudents,
    setFaculty,
    setSubjects,
  } = useData();
  const { user } = useAuth();
  const [quickAction, setQuickAction] = useState(null);
  const [quickForm, setQuickForm] = useState({});
  const [quickMessage, setQuickMessage] = useState('');
  const [quickError, setQuickError] = useState('');
  const [quickConflicts, setQuickConflicts] = useState([]);

  const randomId = (prefix) => `${prefix}-${Date.now()}`;

  const buildDefaultForm = (action) => {
    switch (action) {
      case 'addStudent':
        return {
          name: '',
          batchId: batches[0]?.id ?? '',
        };
      case 'addFaculty':
        return {
          name: '',
          departmentId: departments[0]?.id ?? '',
          subjectIds: [],
        };
      case 'scheduleClass':
        return {
          day: daysOfWeek[0] ?? 'Monday',
          timeSlotId: timeSlots[0]?.id ?? '',
          subjectId: subjects[0]?.id ?? '',
          facultyId: faculty[0]?.id ?? '',
          roomId: rooms[0]?.id ?? '',
          batchId: batches[0]?.id ?? '',
          status: 'scheduled',
        };
      case 'createClass':
        return {
          name: '',
          code: '',
          departmentId: departments[0]?.id ?? '',
        };
      default:
        return {};
    }
  };

  const openQuickAction = (action) => {
    setQuickAction(action);
    setQuickForm(buildDefaultForm(action));
    setQuickError('');
    setQuickConflicts([]);
  };

  const closeQuickAction = () => {
    setQuickAction(null);
    setQuickForm({});
    setQuickError('');
    setQuickConflicts([]);
  };

  const handleQuickSubmit = (event) => {
    event.preventDefault();
    setQuickError('');
    setQuickConflicts([]);

    if (!quickAction) return;

    if (quickAction === 'addStudent') {
      const name = quickForm.name?.trim();
      if (!name || !quickForm.batchId) {
        setQuickError('Please provide student name and batch.');
        return;
      }
      upsertEntity(setStudents, { id: quickForm.id ?? randomId('stu'), name, batchId: quickForm.batchId });
      const batch = batches.find((item) => item.id === quickForm.batchId);
      setQuickMessage(`Added ${name} to ${batch?.name ?? 'selected batch'}.`);
      closeQuickAction();
      return;
    }

    if (quickAction === 'addFaculty') {
      const name = quickForm.name?.trim();
      const departmentId = quickForm.departmentId;
      const subjectIds = quickForm.subjectIds ?? [];
      if (!name || !departmentId || !subjectIds.length) {
        setQuickError('Please fill out faculty name, department, and at least one subject.');
        return;
      }
      upsertEntity(setFaculty, {
        id: quickForm.id ?? randomId('fac'),
        name,
        departmentId,
        subjects: subjectIds,
      });
      const department = departments.find((item) => item.id === departmentId);
      setQuickMessage(`Added ${name} to ${department?.name ?? 'selected department'}.`);
      closeQuickAction();
      return;
    }

    if (quickAction === 'scheduleClass') {
      const requiredFields = ['day', 'timeSlotId', 'subjectId', 'facultyId', 'roomId', 'batchId'];
      if (!requiredFields.every((field) => quickForm[field])) {
        setQuickError('Please complete all fields to schedule the class.');
        return;
      }
      const result = createSession({ ...quickForm, status: 'scheduled' });
      if (!result.ok) {
        setQuickConflicts(result.conflicts);
        setQuickError('Resolve the conflicts before scheduling.');
        return;
      }
      setQuickMessage('Class session scheduled successfully.');
      closeQuickAction();
      return;
    }

    if (quickAction === 'createClass') {
      const name = quickForm.name?.trim();
      const code = quickForm.code?.trim();
      if (!name || !code || !quickForm.departmentId) {
        setQuickError('Provide subject name, code, and department.');
        return;
      }
      upsertEntity(setSubjects, {
        id: quickForm.id ?? randomId('sub'),
        name,
        code,
        departmentId: quickForm.departmentId,
      });
      setQuickMessage(`Created subject ${code}.`);
      closeQuickAction();
    }
  };

  const renderQuickForm = () => {
    if (!quickAction) return null;

    if (quickAction === 'addStudent') {
      return (
        <>
          <label>
            Student Name
            <input
              value={quickForm.name}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label>
            Batch / Section
            <select
              value={quickForm.batchId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, batchId: event.target.value }))}
              required
            >
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.name}
                </option>
              ))}
            </select>
          </label>
        </>
      );
    }

    if (quickAction === 'addFaculty') {
      const departmentSubjects = subjects.filter(
        (subject) => !quickForm.departmentId || subject.departmentId === quickForm.departmentId,
      );
      return (
        <>
          <label>
            Faculty Name
            <input
              value={quickForm.name}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label>
            Department
            <select
              value={quickForm.departmentId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, departmentId: event.target.value, subjectIds: [] }))}
              required
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subjects
            <select
              multiple
              value={quickForm.subjectIds}
              onChange={(event) =>
                setQuickForm((prev) => ({
                  ...prev,
                  subjectIds: Array.from(event.target.selectedOptions).map((option) => option.value),
                }))
              }
              required
            >
              {departmentSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            <small className="muted small">Hold Cmd/Ctrl to pick multiple subjects.</small>
          </label>
        </>
      );
    }

    if (quickAction === 'scheduleClass') {
      return (
        <>
          <label>
            Day
            <select value={quickForm.day} onChange={(event) => setQuickForm((prev) => ({ ...prev, day: event.target.value }))} required>
              {daysOfWeek.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <label>
            Time Slot
            <select
              value={quickForm.timeSlotId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, timeSlotId: event.target.value }))}
              required
            >
              {timeSlots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <select
              value={quickForm.subjectId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, subjectId: event.target.value }))}
              required
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Faculty
            <select
              value={quickForm.facultyId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, facultyId: event.target.value }))}
              required
            >
              {faculty.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Room
            <select value={quickForm.roomId} onChange={(event) => setQuickForm((prev) => ({ ...prev, roomId: event.target.value }))} required>
              {rooms.map((room) => (
                <option key={room.id} value={room.id}>
                  {room.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Batch / Section
            <select
              value={quickForm.batchId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, batchId: event.target.value }))}
              required
            >
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.name}
                </option>
              ))}
            </select>
          </label>
        </>
      );
    }

    if (quickAction === 'createClass') {
      return (
        <>
          <label>
            Subject Name
            <input
              value={quickForm.name}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, name: event.target.value }))}
              required
            />
          </label>
          <label>
            Subject Code
            <input
              value={quickForm.code}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, code: event.target.value }))}
              required
            />
          </label>
          <label>
            Department
            <select
              value={quickForm.departmentId}
              onChange={(event) => setQuickForm((prev) => ({ ...prev, departmentId: event.target.value }))}
              required
            >
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
          </label>
        </>
      );
    }

    return null;
  };

  const computed = useMemo(() => {
    const totalStudents = students.length;
    const facultyCount = faculty.length;
    const nowDay = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(new Date());
    const todaySessions = classSessions.filter((session) => session.day === nowDay && session.status !== 'cancelled').length;
    const scheduledSessions = classSessions.filter((session) => session.status !== 'cancelled').length;

    const activities = attendanceRecords.slice(-3).map((record) => ({
      title: `Attendance marked`,
      subtitle: `Session ${record.sessionId}`,
      time: new Date(record.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    return {
      totalStudents,
      facultyCount,
      todaySessions,
      scheduledSessions,
      activities,
    };
  }, [students, faculty, classSessions, attendanceRecords]);

  const cards = statCards(computed);

  return (
    <div className="dashboard-screen">
      <section className="card stats-band">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="stat-card">
              <div className={`stat-icon ${card.accent}`}>
                <Icon />
              </div>
              <div>
                <p className="stat-label">{card.label}</p>
                <p className="stat-value">{card.value}</p>
                <p className="stat-sub">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="dashboard-panels">
        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-header-content">
              <h2 className="panel-title">Recent Activities</h2>
              <p className="panel-subtitle">Latest updates across the platform</p>
            </div>
            <span className="panel-meta">Today</span>
          </div>
          <div className="timeline">
            {computed.activities.map((activity, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-dot" />
                <div className="timeline-content">
                  <p className="timeline-title">{activity.title}</p>
                  <p className="timeline-subtitle">{activity.subtitle}</p>
                </div>
                <span className="timeline-time">{activity.time}</span>
              </div>
            ))}
            {!computed.activities.length && (
              <div className="timeline-empty">
                <p className="muted">No recent activities logged.</p>
              </div>
            )}
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div className="panel-header-content">
              <h2 className="panel-title">Quick Actions</h2>
              <p className="panel-subtitle">Common administrative tasks</p>
            </div>
            <span className="panel-meta">Always available</span>
          </div>
          <div className="quick-actions">
            <button className="quick-btn" type="button" onClick={() => openQuickAction('addStudent')}>
              Add Student
            </button>
            <button className="quick-btn" type="button" onClick={() => openQuickAction('addFaculty')}>
              Add Faculty
            </button>
            <button className="quick-btn" type="button" onClick={() => openQuickAction('scheduleClass')}>
              Schedule Class
            </button>
            <button className="quick-btn" type="button" onClick={() => openQuickAction('createClass')}>
              Create Class
            </button>
          </div>
          {quickMessage && (
            <div className="panel-message">
              <p className="alert success inline">{quickMessage}</p>
            </div>
          )}
          <div className="panel-footer">
            <p className="panel-footer-text">
              Logged in as <strong>{user.role}</strong>. Menu options adapt for demo roles.
            </p>
          </div>
        </div>
      </section>

      {quickAction && (
        <div className="drawer">
          <div className="drawer-content">
            <div className="drawer-header">
              <h3>{actionTitles[quickAction]}</h3>
              <button className="btn text" type="button" onClick={closeQuickAction}>
                Close
              </button>
            </div>
            <form className="drawer-form" onSubmit={handleQuickSubmit}>
              {renderQuickForm()}
              <div className="drawer-actions">
                <button className="btn ghost" type="button" onClick={closeQuickAction}>
                  Cancel
                </button>
                <button className="btn primary" type="submit">
                  Save
                </button>
              </div>
            </form>
            {quickError && <p className="alert error">{quickError}</p>}
            {quickConflicts.length > 0 && (
              <div className="alert error">
                <p>Conflicts detected:</p>
                <ul>
                  {quickConflicts.map((conflict) => (
                    <li key={conflict}>{conflict}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
