import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../context/DataContext.jsx';

const MARK_ROLES = ['SuperAdmin', 'AttendanceManager', 'Faculty'];

const Attendance = () => {
  const { user } = useAuth();
  const {
    classSessions,
    attendanceRecords,
    students,
    batches,
    subjects,
    faculty,
    daysOfWeek,
    timeSlots,
    markAttendance,
  } = useData();

  const canMark = MARK_ROLES.includes(user.role);

  const roleSessions = useMemo(() => {
    if (user.role === 'Faculty' && user.linkedFacultyId) {
      return classSessions.filter((session) => session.facultyId === user.linkedFacultyId);
    }
    if (user.role === 'Student' && user.linkedBatchId) {
      return classSessions.filter((session) => session.batchId === user.linkedBatchId);
    }
    return classSessions;
  }, [classSessions, user]);

  const [selectedDay, setSelectedDay] = useState(daysOfWeek[0]);
  const sessionsForDay = useMemo(
    () => roleSessions.filter((session) => session.day === selectedDay && session.status !== 'cancelled'),
    [roleSessions, selectedDay],
  );
  const [selectedSessionId, setSelectedSessionId] = useState(sessionsForDay[0]?.id || '');
  const [recordsState, setRecordsState] = useState([]);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!sessionsForDay.some((session) => session.id === selectedSessionId)) {
      setSelectedSessionId(sessionsForDay[0]?.id || '');
    }
  }, [sessionsForDay, selectedSessionId]);

  const selectedSession = sessionsForDay.find((session) => session.id === selectedSessionId);
  const selectedSubject = subjects.find((subject) => subject.id === selectedSession?.subjectId);
  const selectedFaculty = faculty.find((member) => member.id === selectedSession?.facultyId);
  const selectedSlot = timeSlots.find((slot) => slot.id === selectedSession?.timeSlotId);

  useEffect(() => {
    if (!selectedSession) {
      setRecordsState([]);
      return;
    }
    const roster = students.filter((student) => student.batchId === selectedSession.batchId);
    const existingRecord = attendanceRecords.find((record) => record.sessionId === selectedSession.id);
    const combined = roster.map((student) => ({
      studentId: student.id,
      name: student.name,
      status: existingRecord?.records.find((entry) => entry.studentId === student.id)?.status || 'present',
    }));
    setRecordsState(combined);
  }, [selectedSession, attendanceRecords, students]);

  const handleStatusToggle = (studentId, status) => {
    setRecordsState((prev) => prev.map((record) => (record.studentId === studentId ? { ...record, status } : record)));
  };

  const handleSaveAttendance = () => {
    if (!selectedSession) return;
    markAttendance(
      selectedSession.id,
      recordsState.map((record) => ({ studentId: record.studentId, status: record.status })),
      user.id,
    );
    setFeedback('Attendance saved successfully.');
  };

  const batchAttendanceSummary = useMemo(() => {
    return batches.map((batch) => {
      const batchSessions = classSessions.filter((session) => session.batchId === batch.id);
      const batchRecords = attendanceRecords.filter((record) =>
        batchSessions.some((session) => session.id === record.sessionId),
      );
      const totalEntries = batchRecords.reduce((sum, record) => sum + record.records.length, 0);
      const presentEntries = batchRecords.reduce(
        (sum, record) => sum + record.records.filter((entry) => entry.status === 'present').length,
        0,
      );
      const percentage = totalEntries ? Math.round((presentEntries / totalEntries) * 100) : 0;
      return {
        batchId: batch.id,
        batchName: batch.name,
        sessionsMarked: batchRecords.length,
        averageAttendance: percentage,
      };
    });
  }, [attendanceRecords, batches, classSessions]);

  return (
    <div className="grid gap-lg">
      <section className="card">
        <div className="section-header">
          <div>
            <h2>Attendance Center</h2>
            <p>{canMark ? 'Mark attendance for scheduled sessions.' : 'View attendance insights for your classes.'}</p>
          </div>
          <div className="segmented">
            {daysOfWeek.map((day) => (
              <button key={day} className={day === selectedDay ? 'active' : ''} type="button" onClick={() => setSelectedDay(day)}>
                {day}
              </button>
            ))}
          </div>
        </div>
        <div className="attendance-layout">
          <div className="attendance-panel">
            <label>
              Session
              <select value={selectedSessionId} onChange={(event) => setSelectedSessionId(event.target.value)}>
                {sessionsForDay.map((session) => {
                  const subject = subjects.find((item) => item.id === session.subjectId);
                  const slot = timeSlots.find((item) => item.id === session.timeSlotId);
                  return (
                    <option key={session.id} value={session.id}>
                      {subject?.name} — {slot?.label}
                    </option>
                  );
                })}
              </select>
            </label>
            {selectedSession ? (
              <>
                <div className="session-summary">
                  <p>
                    <strong>Subject:</strong> {selectedSubject?.name}
                  </p>
                  <p>
                    <strong>Faculty:</strong> {selectedFaculty?.name}
                  </p>
                  <p>
                    <strong>Time:</strong> {selectedSlot?.label}
                  </p>
                </div>
                <div className="table compact">
                  <div className="table-header">
                    <span>Student</span>
                    <span>Status</span>
                  </div>
                  {recordsState.map((record) => (
                    <div key={record.studentId} className="table-row">
                      <span>{record.name}</span>
                      <div className="segmented tiny">
                        <button
                          type="button"
                          className={record.status === 'present' ? 'active' : ''}
                          onClick={() => handleStatusToggle(record.studentId, 'present')}
                          disabled={!canMark}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          className={record.status === 'absent' ? 'active' : ''}
                          onClick={() => handleStatusToggle(record.studentId, 'absent')}
                          disabled={!canMark}
                        >
                          Absent
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {canMark && (
                  <button className="btn primary" type="button" onClick={handleSaveAttendance}>
                    Save Attendance
                  </button>
                )}
              </>
            ) : (
              <p className="muted">No sessions scheduled for this day.</p>
            )}
            {feedback && <p className="alert success inline">{feedback}</p>}
          </div>
          <div className="attendance-panel secondary">
            <h3>Batch Attendance Overview</h3>
            <div className="table compact">
              <div className="table-header">
                <span>Batch</span>
                <span>Sessions</span>
                <span>Avg %</span>
              </div>
              {batchAttendanceSummary.map((row) => (
                <div key={row.batchId} className="table-row">
                  <span>{row.batchName}</span>
                  <span>{row.sessionsMarked}</span>
                  <span>{row.averageAttendance}%</span>
                </div>
              ))}
            </div>
            <p className="muted small">Percentages are based on dummy attendance data stored in-memory.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Attendance;


