import { useMemo, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../hooks/useData.js';

const ADMIN_ROLES = ['SuperAdmin', 'TimetableAdmin'];

const initialForm = (overrides = {}) => ({
  id: '',
  day: '',
  timeSlotId: '',
  subjectId: '',
  facultyId: '',
  roomId: '',
  batchId: '',
  status: 'scheduled',
  ...overrides,
});

const Timetable = () => {
  const { user } = useAuth();
  const {
    departments,
    batches,
    subjects,
    faculty,
    rooms,
    timeSlots,
    daysOfWeek,
    classSessions,
    createSession,
    updateSession,
    deleteSession,
    cancelSession,
    analytics,
  } = useData();

  const userDeptFromBatch = useMemo(() => {
    if (!user?.linkedBatchId) return '';
    const batch = batches.find((item) => item.id === user.linkedBatchId);
    return batch?.departmentId ?? '';
  }, [batches, user]);

  const [filters, setFilters] = useState({
    departmentId: userDeptFromBatch || departments[0]?.id || '',
    batchId: user.linkedBatchId || batches[0]?.id || '',
    view: 'grid',
  });
  const [formState, setFormState] = useState(null);
  const [conflicts, setConflicts] = useState([]);
  const [feedback, setFeedback] = useState('');

  const isAdmin = ADMIN_ROLES.includes(user.role);
  const isFaculty = user.role === 'Faculty';
  const isStudent = user.role === 'Student';

  const availableBatches = useMemo(
    () => batches.filter((batch) => batch.departmentId === filters.departmentId),
    [batches, filters.departmentId],
  );

  const filteredSessions = useMemo(() => {
    if (isFaculty && user.linkedFacultyId) {
      return classSessions.filter((session) => session.facultyId === user.linkedFacultyId);
    }
    if (isStudent && user.linkedBatchId) {
      return classSessions.filter((session) => session.batchId === user.linkedBatchId);
    }
    return classSessions.filter((session) => session.batchId === filters.batchId);
  }, [classSessions, filters.batchId, isFaculty, isStudent, user]);

  const getSessionDetails = (session) => {
    if (!session) return null;
    return {
      ...session,
      subject: subjects.find((subject) => subject.id === session.subjectId),
      faculty: faculty.find((member) => member.id === session.facultyId),
      room: rooms.find((room) => room.id === session.roomId),
      batch: batches.find((batch) => batch.id === session.batchId),
      slot: timeSlots.find((slot) => slot.id === session.timeSlotId),
    };
  };

  const sessionMap = useMemo(() => {
    const map = new Map();
    filteredSessions.forEach((session) => {
      map.set(`${session.day}-${session.timeSlotId}`, session);
    });
    return map;
  }, [filteredSessions]);

  // Calculate available capacity for a room at a specific day/time slot
  const getAvailableCapacity = useCallback((roomId, day, timeSlotId, excludeSessionId = null) => {
    const room = rooms.find((r) => r.id === roomId);
    if (!room) return 0;

    // Find all sessions in this room at the same day/time slot (excluding cancelled and the current session being edited)
    const conflictingSessions = classSessions.filter(
      (session) =>
        session.roomId === roomId &&
        session.day === day &&
        session.timeSlotId === timeSlotId &&
        session.status !== 'cancelled' &&
        session.id !== excludeSessionId
    );

    // Calculate total capacity used by batch sizes
    const usedCapacity = conflictingSessions.reduce((total, session) => {
      const batch = batches.find((b) => b.id === session.batchId);
      return total + (batch?.size || 0);
    }, 0);

    return Math.max(0, room.capacity - usedCapacity);
  }, [rooms, classSessions, batches]);

  const openForm = (sessionOrSlot) => {
    if (!isAdmin) return;
    setFeedback('');
    setConflicts([]);
    if (!sessionOrSlot?.id) {
      setFormState(
        initialForm({
          day: sessionOrSlot.day,
          timeSlotId: sessionOrSlot.timeSlotId,
          batchId: filters.batchId,
        }),
      );
      return;
    }
    setFormState(initialForm(sessionOrSlot));
  };

  const closeForm = () => {
    setFormState(null);
    setConflicts([]);
    setFeedback('');
  };

  const handleSessionSubmit = (event) => {
    event.preventDefault();
    if (!formState) return;

    const payload = {
      ...formState,
      batchId: formState.batchId || filters.batchId,
    };
    const handler = formState.id ? updateSession : createSession;
    const result = handler(payload);

    if (!result.ok) {
      setConflicts(result.conflicts);
      setFeedback('');
      return;
    }

    const nextBatch = batches.find((batch) => batch.id === payload.batchId);
    setFilters((prev) => ({
      ...prev,
      departmentId: nextBatch?.departmentId ?? prev.departmentId,
      batchId: payload.batchId,
    }));

    setFeedback(formState.id ? 'Session updated successfully.' : 'Session created successfully.');
    setFormState(null);
    setConflicts([]);
  };

  const handleCancelSession = (sessionId) => {
    cancelSession(sessionId);
    setFeedback('Session marked as cancelled.');
  };

  const handleDeleteSession = (sessionId) => {
    deleteSession(sessionId);
    setFeedback('Session removed from timetable.');
  };

  const handleReschedule = (session) => {
    openForm(session);
  };

  const timetableGrid = (
    <div className="timetable-grid">
      <div className="grid-header">
        <span>Day / Slot</span>
        {timeSlots.map((slot) => (
          <span key={slot.id}>{slot.label}</span>
        ))}
      </div>
      {daysOfWeek.map((day) => (
        <div key={day} className="grid-row">
          <span className="day-cell">{day}</span>
          {timeSlots.map((slot) => {
            const session = sessionMap.get(`${day}-${slot.id}`);
            const details = getSessionDetails(session);
            return (
              <div
                key={`${day}-${slot.id}`}
                className={`slot-card ${session ? 'filled' : 'empty'} ${session?.status === 'cancelled' ? 'cancelled' : ''}`}
                onClick={() => !session && isAdmin && openForm({ day, timeSlotId: slot.id })}
              >
                {details ? (
                  <>
                    <p className="slot-subject">{details.subject?.name}</p>
                    <p className="slot-meta">
                      {details.faculty?.name} • {details.room?.name}
                    </p>
                    <p className="slot-meta">
                      {details.batch?.name}
                      {details.room && (() => {
                        const availableCapacity = getAvailableCapacity(
                          details.room.id,
                          details.day,
                          details.timeSlotId,
                          details.id
                        );
                        return (
                          <span className="slot-capacity">
                            • {availableCapacity}/{details.room.capacity} available
                          </span>
                        );
                      })()}
                    </p>
                    <div className="slot-actions">
                      {details.status === 'cancelled' && <span className="status-tag">Cancelled</span>}
                      {isAdmin && (
                        <>
                          <button type="button" className="btn text" onClick={() => handleReschedule(details)}>
                            Edit
                          </button>
                          <button type="button" className="btn text" onClick={() => handleCancelSession(details.id)}>
                            Cancel
                          </button>
                          <button type="button" className="btn text danger" onClick={() => handleDeleteSession(details.id)}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  isAdmin && <span className="muted">+ Assign session</span>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  const calendarView = (
    <div className="calendar-view">
      {daysOfWeek.map((day) => (
        <div key={day} className="calendar-column">
          <h3>{day}</h3>
          {timeSlots.map((slot) => {
            const session = sessionMap.get(`${day}-${slot.id}`);
            const details = getSessionDetails(session);
            if (!details) return <div key={`${day}-${slot.id}`} className="calendar-slot empty" />;
            return (
              <div key={`${day}-${slot.id}`} className="calendar-slot">
                <p className="slot-time">{slot.label}</p>
                <p className="slot-subject">{details.subject?.name}</p>
                <p className="slot-meta">{details.faculty?.name}</p>
                <p className="slot-meta">
                  {details.room?.name} • {details.batch?.name}
                  {details.room && (() => {
                    const availableCapacity = getAvailableCapacity(
                      details.room.id,
                      details.day,
                      details.timeSlotId,
                      details.id
                    );
                    return (
                      <span className="slot-capacity">
                        • {availableCapacity}/{details.room.capacity} available
                      </span>
                    );
                  })()}
                </p>
                {details.status === 'cancelled' && <span className="status-tag">Cancelled</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  const workloadHighlights = (
    <div className="grid two-column gap-md">
      <div className="card subtle">
        <h3>Faculty Workload</h3>
        <ul className="compact-list">
          {analytics.facultyWorkload.map((row) => (
            <li key={row.facultyId}>
              <span>{row.name}</span>
              <span>
                {row.totalSessions} sessions ({row.totalHours} hrs)
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="card subtle">
        <h3>Room Utilization</h3>
        <ul className="compact-list">
          {analytics.roomUtilization.map((row) => (
            <li key={row.roomId}>
              <span>{row.name}</span>
              <span>{row.utilization}% utilized</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <div className="grid gap-lg">
      <section className="card">
        <div className="filters">
          <div className="filter-group">
            <label>
              Department
              <select
                value={filters.departmentId}
                onChange={(event) => {
                  const nextDept = event.target.value;
                  const nextBatchList = batches.filter((batch) => batch.departmentId === nextDept);
                  setFilters((prev) => ({
                    ...prev,
                    departmentId: nextDept,
                    batchId: nextBatchList[0]?.id ?? '',
                  }));
                }}
                disabled={isFaculty || isStudent}
              >
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Batch / Section
              <select
                value={filters.batchId}
                onChange={(event) => setFilters((prev) => ({ ...prev, batchId: event.target.value }))}
                disabled={isFaculty || isStudent}
              >
                {availableBatches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="filter-actions">
            <div className="segmented">
              <button
                className={filters.view === 'grid' ? 'active' : ''}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, view: 'grid' }))}
              >
                Table View
              </button>
              <button
                className={filters.view === 'calendar' ? 'active' : ''}
                type="button"
                onClick={() => setFilters((prev) => ({ ...prev, view: 'calendar' }))}
              >
                Calendar View
              </button>
            </div>
            {isAdmin && (
              <button className="btn primary" type="button" onClick={() => openForm({ day: daysOfWeek[0], timeSlotId: timeSlots[0]?.id })}>
                + Create Session
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="card">{filters.view === 'grid' ? timetableGrid : calendarView}</section>

      {workloadHighlights}

      {formState && (
        <div className="drawer">
          <div className="drawer-content">
            <div className="drawer-header">
              <h3>{formState.id ? 'Edit Class Session' : 'Create Class Session'}</h3>
              <button className="btn text" type="button" onClick={closeForm}>
                Close
              </button>
            </div>
            <form className="drawer-form" onSubmit={handleSessionSubmit}>
              <label>
                Day
                <select value={formState.day} onChange={(event) => setFormState({ ...formState, day: event.target.value })} required>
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
                  value={formState.timeSlotId}
                  onChange={(event) => setFormState({ ...formState, timeSlotId: event.target.value })}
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
                  value={formState.subjectId}
                  onChange={(event) => setFormState({ ...formState, subjectId: event.target.value })}
                  required
                >
                  <option value="" disabled>
                    Select subject
                  </option>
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
                  value={formState.facultyId}
                  onChange={(event) => setFormState({ ...formState, facultyId: event.target.value })}
                  required
                >
                  <option value="" disabled>
                    Select faculty
                  </option>
                  {faculty.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Room
                <select value={formState.roomId} onChange={(event) => setFormState({ ...formState, roomId: event.target.value })} required>
                  <option value="" disabled>
                    Select room
                  </option>
                  {rooms.map((room) => {
                    // Only calculate available capacity if day and timeSlotId are selected
                    const canCalculateCapacity = formState.day && formState.timeSlotId;
                    const availableCapacity = canCalculateCapacity
                      ? getAvailableCapacity(
                          room.id,
                          formState.day,
                          formState.timeSlotId,
                          formState.id
                        )
                      : room.capacity;
                    const selectedBatch = batches.find((b) => b.id === formState.batchId);
                    const batchSize = selectedBatch?.size || 0;
                    const willBeAvailable = availableCapacity - batchSize;
                    const isOverCapacity = willBeAvailable < 0;
                    
                    return (
                      <option key={room.id} value={room.id}>
                        {room.name} - Capacity: {room.capacity}
                        {canCalculateCapacity && (
                          <>
                            {`, Available: ${availableCapacity}`}
                            {formState.batchId && ` → ${willBeAvailable >= 0 ? willBeAvailable : 0} after booking`}
                            {isOverCapacity && ' ⚠️'}
                          </>
                        )}
                      </option>
                    );
                  })}
                </select>
                {formState.roomId && formState.day && formState.timeSlotId && formState.batchId && (
                  <div className="room-capacity-info">
                    {(() => {
                      const room = rooms.find((r) => r.id === formState.roomId);
                      const selectedBatch = batches.find((b) => b.id === formState.batchId);
                      const availableCapacity = getAvailableCapacity(
                        formState.roomId,
                        formState.day,
                        formState.timeSlotId,
                        formState.id
                      );
                      const batchSize = selectedBatch?.size || 0;
                      const willBeAvailable = availableCapacity - batchSize;
                      const isOverCapacity = willBeAvailable < 0;
                      
                      return (
                        <div className={`capacity-indicator ${isOverCapacity ? 'warning' : 'success'}`}>
                          <strong>Room Capacity:</strong> {room?.capacity || 0} seats
                          <br />
                          <strong>Currently Available:</strong> {availableCapacity} seats
                          <br />
                          <strong>Batch Size:</strong> {batchSize} students
                          <br />
                          <strong>After Booking:</strong> {willBeAvailable >= 0 ? willBeAvailable : 0} seats available
                          {isOverCapacity && (
                            <div className="capacity-warning">
                              ⚠️ Room will be over capacity by {Math.abs(willBeAvailable)} seats
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </label>
              <label>
                Batch
                <select value={formState.batchId} onChange={(event) => setFormState({ ...formState, batchId: event.target.value })} required>
                  {availableBatches.map((batch) => (
                    <option key={batch.id} value={batch.id}>
                      {batch.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="drawer-actions">
                <button type="button" className="btn ghost" onClick={closeForm}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  {formState.id ? 'Update Session' : 'Create Session'}
                </button>
              </div>
            </form>
            {conflicts.length > 0 && (
              <div className="alert error">
                <p>Conflicts detected:</p>
                <ul>
                  {conflicts.map((conflict) => (
                    <li key={conflict}>{conflict}</li>
                  ))}
                </ul>
              </div>
            )}
            {feedback && <p className="alert success">{feedback}</p>}
          </div>
        </div>
      )}

      {feedback && !formState && <div className="alert success inline">{feedback}</div>}
    </div>
  );
};

export default Timetable;


