import { useMemo, useState } from 'react';
import { useData } from '../context/DataContext.jsx';
import {
  HiChartBar,
  HiCheckCircle,
  HiPause,
  HiUsers,
  HiDownload,
  HiStar,
  HiLocationMarker,
  HiBookOpen,
  HiUserGroup
} from 'react-icons/hi';

const Reports = () => {
  const { analytics, attendanceRecords, classSessions, subjects, batches, rooms, faculty, students } = useData();
  const [selectedPeriod, setSelectedPeriod] = useState('all');

  const attendanceStats = useMemo(() => {
    const totalSessions = classSessions.length;
    const markedSessions = attendanceRecords.length;
    const cancelledSessions = classSessions.filter((session) => session.status === 'cancelled').length;
    const activeSessions = totalSessions - cancelledSessions;
    const attendanceRate = totalSessions > 0 ? Math.round((markedSessions / activeSessions) * 100) : 0;
    
    const subjectHeatmap = subjects.map((subject) => {
      const matches = classSessions.filter((session) => session.subjectId === subject.id && session.status !== 'cancelled');
      return { subject: subject.name, sessions: matches.length };
    }).sort((a, b) => b.sessions - a.sessions);
    
    return { totalSessions, markedSessions, cancelledSessions, activeSessions, attendanceRate, subjectHeatmap };
  }, [attendanceRecords, classSessions, subjects]);

  const busiestRooms = useMemo(() => {
    return rooms
      .map((room) => ({
        room: room.name,
        sessions: classSessions.filter((session) => session.roomId === room.id && session.status !== 'cancelled').length,
        utilization: analytics.roomUtilization.find((r) => r.roomId === room.id)?.utilization || 0,
      }))
      .sort((a, b) => b.sessions - a.sessions);
  }, [rooms, classSessions, analytics]);

  const batchLoad = useMemo(() => {
    return batches.map((batch) => ({
      batch: batch.name,
      sessions: classSessions.filter((session) => session.batchId === batch.id && session.status !== 'cancelled').length,
      students: students.filter((s) => s.batchId === batch.id).length,
    })).sort((a, b) => b.sessions - a.sessions);
  }, [batches, classSessions, students]);

  const facultyStats = useMemo(() => {
    return analytics.facultyWorkload
      .map((fac) => {
        const facultyMember = faculty.find((f) => f.id === fac.facultyId);
        return {
          ...fac,
          subjects: facultyMember?.subjects?.length || 0,
        };
      })
      .sort((a, b) => b.totalSessions - a.totalSessions);
  }, [analytics.facultyWorkload, faculty]);

  const getMaxValue = (data, key) => {
    if (!data.length) return 1;
    return Math.max(...data.map((item) => item[key]), 1);
  };

  const maxSessions = getMaxValue(busiestRooms, 'sessions');
  const maxUtilization = getMaxValue(analytics.roomUtilization, 'utilization');

  return (
    <div className="reports-screen">
      <div className="reports-header">
        <div>
          <h1 className="reports-title">Reports & Analytics</h1>
          <p className="reports-subtitle">Comprehensive insights into your attendance and scheduling data</p>
        </div>
        <div className="reports-actions">
          <select 
            className="period-selector"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="all">All Time</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="quarter">This Quarter</option>
          </select>
          <button className="btn primary export-btn">
            <HiDownload />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      <section className="stats-overview">
        <div className="stat-card-large">
          <div className="stat-icon-large success">
            <HiChartBar />
          </div>
          <div className="stat-content">
            <p className="stat-label">Total Sessions</p>
            <p className="stat-value-large">{attendanceStats.totalSessions}</p>
            <p className="stat-sub">Across all batches and subjects</p>
          </div>
        </div>
        <div className="stat-card-large">
          <div className="stat-icon-large primary">
            <HiCheckCircle />
          </div>
          <div className="stat-content">
            <p className="stat-label">Attendance Marked</p>
            <p className="stat-value-large">{attendanceStats.markedSessions}</p>
            <p className="stat-sub">{attendanceStats.attendanceRate}% coverage rate</p>
          </div>
        </div>
        <div className="stat-card-large">
          <div className="stat-icon-large warning">
            <HiPause />
          </div>
          <div className="stat-content">
            <p className="stat-label">Cancelled Sessions</p>
            <p className="stat-value-large">{attendanceStats.cancelledSessions}</p>
            <p className="stat-sub">Pending reschedule</p>
          </div>
        </div>
        <div className="stat-card-large">
          <div className="stat-icon-large info">
            <HiUsers />
          </div>
          <div className="stat-content">
            <p className="stat-label">Active Students</p>
            <p className="stat-value-large">{students.length}</p>
            <p className="stat-sub">Across {batches.length} batches</p>
          </div>
        </div>
      </section>

      <div className="reports-grid">
        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Faculty Workload</h2>
              <p className="report-card-subtitle">Teaching hours and session distribution</p>
            </div>
          </div>
          <div className="report-table-container">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Faculty Member</th>
                  <th>Sessions</th>
                  <th>Hours</th>
                  <th>Subjects</th>
                </tr>
              </thead>
              <tbody>
                {facultyStats.map((row) => (
                  <tr key={row.facultyId}>
                    <td>
                      <div className="table-cell-primary">{row.name}</div>
                    </td>
                    <td>
                      <div className="table-cell-value">{row.totalSessions}</div>
                    </td>
                    <td>
                      <div className="table-cell-value">{row.totalHours}h</div>
                    </td>
                    <td>
                      <div className="table-cell-badge">{row.subjects}</div>
                    </td>
                  </tr>
                ))}
                {facultyStats.length === 0 && (
                  <tr>
                    <td colSpan="4" className="table-empty">
                      No faculty data available
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Room Utilization</h2>
              <p className="report-card-subtitle">Space usage and efficiency metrics</p>
            </div>
          </div>
          <div className="utilization-list">
            {analytics.roomUtilization.map((room) => {
              const percentage = room.utilization || 0;
              return (
                <div key={room.roomId} className="utilization-item">
                  <div className="utilization-header">
                    <span className="utilization-name">{room.name}</span>
                    <span className="utilization-percentage">{percentage}%</span>
                  </div>
                  <div className="utilization-bar">
                    <div 
                      className="utilization-fill"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <div className="utilization-meta">
                    <span>{room.used} of {analytics.totalSlots} slots used</span>
                  </div>
                </div>
              );
            })}
            {analytics.roomUtilization.length === 0 && (
              <div className="table-empty">No room data available</div>
            )}
          </div>
        </div>

        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Top Performing Rooms</h2>
              <p className="report-card-subtitle">Most frequently used teaching spaces</p>
            </div>
          </div>
          <div className="top-rooms-list">
            {busiestRooms.slice(0, 5).map((room, index) => (
              <div key={room.room} className="top-room-item">
                <div className="top-room-rank">{index + 1}</div>
                <div className="top-room-content">
                  <div className="top-room-name">{room.room}</div>
                  <div className="top-room-stats">
                    <span>{room.sessions} sessions</span>
                    <span className="top-room-util">{room.utilization}% utilized</span>
                  </div>
                </div>
                <div className="top-room-bar">
                  <div 
                    className="top-room-fill"
                    style={{ width: `${(room.sessions / maxSessions) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {busiestRooms.length === 0 && (
              <div className="table-empty">No room data available</div>
            )}
          </div>
        </div>

        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Batch Performance</h2>
              <p className="report-card-subtitle">Session distribution across batches</p>
            </div>
          </div>
          <div className="batch-list">
            {batchLoad.map((batch) => (
              <div key={batch.batch} className="batch-item">
                <div className="batch-header">
                  <span className="batch-name">{batch.batch}</span>
                  <span className="batch-sessions">{batch.sessions} sessions</span>
                </div>
                <div className="batch-bar">
                  <div 
                    className="batch-fill"
                    style={{ width: `${(batch.sessions / maxSessions) * 100}%` }}
                  />
                </div>
                <div className="batch-meta">
                  <span>{batch.students} students enrolled</span>
                </div>
              </div>
            ))}
            {batchLoad.length === 0 && (
              <div className="table-empty">No batch data available</div>
            )}
          </div>
        </div>

        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Subject Distribution</h2>
              <p className="report-card-subtitle">Sessions by subject area</p>
            </div>
          </div>
          <div className="subject-list">
            {attendanceStats.subjectHeatmap.slice(0, 6).map((subject) => (
              <div key={subject.subject} className="subject-item">
                <div className="subject-header">
                  <span className="subject-name">{subject.subject}</span>
                  <span className="subject-count">{subject.sessions}</span>
                </div>
                <div className="subject-bar">
                  <div 
                    className="subject-fill"
                    style={{ width: `${(subject.sessions / maxSessions) * 100}%` }}
                  />
                </div>
              </div>
            ))}
            {attendanceStats.subjectHeatmap.length === 0 && (
              <div className="table-empty">No subject data available</div>
            )}
          </div>
        </div>

        <div className="report-card">
          <div className="report-card-header">
            <div>
              <h2 className="report-card-title">Quick Insights</h2>
              <p className="report-card-subtitle">Key metrics at a glance</p>
            </div>
          </div>
          <div className="insights-grid">
            <div className="insight-item">
              <div className="insight-icon">
                <HiStar />
              </div>
              <div className="insight-content">
                <div className="insight-label">Most Active Faculty</div>
                <div className="insight-value">
                  {facultyStats[0]?.name || 'N/A'}
                </div>
                <div className="insight-sub">{facultyStats[0]?.totalSessions || 0} sessions</div>
              </div>
            </div>
            <div className="insight-item">
              <div className="insight-icon">
                <HiLocationMarker />
              </div>
              <div className="insight-content">
                <div className="insight-label">Most Used Room</div>
                <div className="insight-value">
                  {busiestRooms[0]?.room || 'N/A'}
                </div>
                <div className="insight-sub">{busiestRooms[0]?.sessions || 0} sessions</div>
              </div>
            </div>
            <div className="insight-item">
              <div className="insight-icon">
                <HiBookOpen />
              </div>
              <div className="insight-content">
                <div className="insight-label">Top Subject</div>
                <div className="insight-value">
                  {attendanceStats.subjectHeatmap[0]?.subject || 'N/A'}
                </div>
                <div className="insight-sub">{attendanceStats.subjectHeatmap[0]?.sessions || 0} sessions</div>
              </div>
            </div>
            <div className="insight-item">
              <div className="insight-icon">
                <HiUserGroup />
              </div>
              <div className="insight-content">
                <div className="insight-label">Largest Batch</div>
                <div className="insight-value">
                  {batchLoad[0]?.batch || 'N/A'}
                </div>
                <div className="insight-sub">{batchLoad[0]?.students || 0} students</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;


