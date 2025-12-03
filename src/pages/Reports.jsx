import { useMemo } from 'react';
import { useData } from '../context/DataContext.jsx';

const Reports = () => {
  const { analytics, attendanceRecords, classSessions, subjects, batches, rooms } = useData();

  const attendanceStats = useMemo(() => {
    const totalSessions = classSessions.length;
    const markedSessions = attendanceRecords.length;
    const cancelledSessions = classSessions.filter((session) => session.status === 'cancelled').length;
    const subjectHeatmap = subjects.map((subject) => {
      const matches = classSessions.filter((session) => session.subjectId === subject.id && session.status !== 'cancelled');
      return { subject: subject.name, sessions: matches.length };
    });
    return { totalSessions, markedSessions, cancelledSessions, subjectHeatmap };
  }, [attendanceRecords, classSessions, subjects]);

  const busiestRooms = useMemo(() => {
    return rooms
      .map((room) => ({
        room: room.name,
        sessions: classSessions.filter((session) => session.roomId === room.id && session.status !== 'cancelled').length,
      }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 3);
  }, [rooms, classSessions]);

  const batchLoad = useMemo(() => {
    return batches.map((batch) => ({
      batch: batch.name,
      sessions: classSessions.filter((session) => session.batchId === batch.id && session.status !== 'cancelled').length,
    }));
  }, [batches, classSessions]);

  return (
    <div className="grid gap-lg">
      <section className="card stats-grid">
        <div className="stat-card">
          <p className="stat-label">Weekly Sessions</p>
          <p className="stat-value">{attendanceStats.totalSessions}</p>
          <p className="stat-sub">Across all batches</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Attendance Marked</p>
          <p className="stat-value">{attendanceStats.markedSessions}</p>
          <p className="stat-sub">Sessions with records</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Cancelled Sessions</p>
          <p className="stat-value">{attendanceStats.cancelledSessions}</p>
          <p className="stat-sub">Pending reschedule</p>
        </div>
      </section>

      <section className="card">
        <div className="section-header">
          <h2>Faculty Workload</h2>
          <p>Hours computed from the timetable dataset.</p>
        </div>
        <div className="table compact">
          <div className="table-header">
            <span>Faculty</span>
            <span>Sessions</span>
            <span>Hours</span>
          </div>
          {analytics.facultyWorkload.map((row) => (
            <div key={row.facultyId} className="table-row">
              <span>{row.name}</span>
              <span>{row.totalSessions}</span>
              <span>{row.totalHours}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="grid two-column gap-lg">
        <div className="card">
          <div className="section-header">
            <h2>Room Utilization</h2>
            <p>Shows how many slots are in use.</p>
          </div>
          <div className="table compact">
            <div className="table-header">
              <span>Room</span>
              <span>Usage</span>
            </div>
            {analytics.roomUtilization.map((row) => (
              <div key={row.roomId} className="table-row">
                <span>{row.name}</span>
                <span>{row.utilization}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="section-header">
            <h2>Top Rooms</h2>
            <p>Most frequently used teaching spaces.</p>
          </div>
          <ul className="compact-list">
            {busiestRooms.map((room) => (
              <li key={room.room}>
                <span>{room.room}</span>
                <span>{room.sessions} sessions</span>
              </li>
            ))}
          </ul>
          <h3>Batch Load</h3>
          <ul className="compact-list muted">
            {batchLoad.map((row) => (
              <li key={row.batch}>
                <span>{row.batch}</span>
                <span>{row.sessions} sessions</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};

export default Reports;


