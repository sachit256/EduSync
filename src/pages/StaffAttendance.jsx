import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { 
  HiCalendar, 
  HiCheckCircle, 
  HiXCircle, 
  HiClock, 
  HiExclamation,
  HiUserGroup,
  HiClipboardCheck,
  HiPlus,
  HiEye,
  HiCheck,
  HiX,
  HiFilter
} from 'react-icons/hi';

const ADMIN_ROLES = ['SuperAdmin', 'TimetableAdmin'];

const StaffAttendance = () => {
  const { user } = useAuth();
  const {
    faculty,
    leaveRequests,
    staffAttendance,
    classSessions,
    subjects,
    batches,
    timeSlots,
    daysOfWeek,
    applyLeave,
    updateLeaveStatus,
    getLeaveConflicts,
    markStaffAttendance,
  } = useData();

  const isAdmin = ADMIN_ROLES.includes(user.role);
  const isFaculty = user.role === 'Faculty';
  const currentFacultyId = user.linkedFacultyId;

  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    facultyId: currentFacultyId || '',
    leaveDate: '',
    leaveType: 'sick',
    reason: '',
  });
  const [attendanceForm, setAttendanceForm] = useState({
    facultyId: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
  });
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [viewMode, setViewMode] = useState('attendance');
  const [filterStatus, setFilterStatus] = useState('all');

  // Filter leave requests based on role
  const visibleLeaveRequests = useMemo(() => {
    let filtered = isAdmin 
      ? leaveRequests 
      : (isFaculty && currentFacultyId) 
        ? leaveRequests.filter((leave) => leave.facultyId === currentFacultyId)
        : [];
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter((leave) => leave.status === filterStatus);
    }
    
    return filtered;
  }, [leaveRequests, isAdmin, isFaculty, currentFacultyId, filterStatus]);

  // Memoize conflicts for all leave requests
  const leaveConflictsMap = useMemo(() => {
    const map = new Map();
    visibleLeaveRequests.forEach((leave) => {
      map.set(leave.id, getLeaveConflicts(leave.facultyId, leave.leaveDate));
    });
    return map;
  }, [visibleLeaveRequests, getLeaveConflicts]);

  // Filter staff attendance based on role
  const visibleStaffAttendance = useMemo(() => {
    if (isAdmin) {
      return staffAttendance;
    }
    if (isFaculty && currentFacultyId) {
      return staffAttendance.filter((attendance) => attendance.facultyId === currentFacultyId);
    }
    return [];
  }, [staffAttendance, isAdmin, isFaculty, currentFacultyId]);

  // Statistics
  const stats = useMemo(() => {
    const pendingLeaves = leaveRequests.filter((l) => l.status === 'pending').length;
    const approvedLeaves = leaveRequests.filter((l) => l.status === 'approved').length;
    const totalAttendance = staffAttendance.length;
    const presentCount = staffAttendance.filter((a) => a.status === 'present').length;
    
    return {
      pendingLeaves,
      approvedLeaves,
      totalAttendance,
      presentCount,
      attendanceRate: totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0,
    };
  }, [leaveRequests, staffAttendance]);

  // Get faculty name helper
  const getFacultyName = useCallback((facultyId) => {
    const member = faculty.find((f) => f.id === facultyId);
    return member?.name || 'Unknown';
  }, [faculty]);

  // Get leave conflicts
  const getConflictsForLeave = useCallback((leave) => {
    return leaveConflictsMap.get(leave.id) || [];
  }, [leaveConflictsMap]);

  // Handle leave application
  const handleApplyLeave = (e) => {
    e.preventDefault();
    if (!leaveForm.facultyId || !leaveForm.leaveDate) {
      setFeedback('Please fill in all required fields.');
      setTimeout(() => setFeedback(''), 3000);
      return;
    }

    const conflicts = getLeaveConflicts(leaveForm.facultyId, leaveForm.leaveDate);
    let warningMessage = '';
    
    if (conflicts.length > 0) {
      warningMessage = `Warning: You have ${conflicts.length} lecture(s) scheduled on this date. Please adjust the allocation.`;
    }

    applyLeave(leaveForm);
    const successMessage = conflicts.length > 0
      ? `Leave application submitted successfully. ${warningMessage}`
      : 'Leave application submitted successfully.';
    
    setFeedback(successMessage);
    setLeaveForm({
      facultyId: currentFacultyId || '',
      leaveDate: '',
      leaveType: 'sick',
      reason: '',
    });
    setShowLeaveForm(false);
    setTimeout(() => setFeedback(''), 5000);
  };

  // Handle leave approval/rejection
  const handleLeaveAction = useCallback((leaveId, status, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const leave = leaveRequests.find((l) => l.id === leaveId);
    if (!leave) return;

    const conflicts = leaveConflictsMap.get(leaveId) || [];
    let warningMessage = '';
    
    if (status === 'approved' && conflicts.length > 0) {
      warningMessage = ` Warning: This faculty has ${conflicts.length} lecture(s) scheduled on the leave date. Please adjust the allocation.`;
    }

    updateLeaveStatus(leaveId, status, user.id);
    const successMessage = conflicts.length > 0 && status === 'approved'
      ? `Leave request ${status} successfully.${warningMessage}`
      : `Leave request ${status} successfully.`;
    
    setFeedback(successMessage);
    setSelectedLeave(null);
    setTimeout(() => setFeedback(''), 5000);
  }, [leaveRequests, leaveConflictsMap, updateLeaveStatus, user.id]);

  // Get status badge
  const getStatusBadge = (status) => {
    const styles = {
      pending: { className: 'leave-status-badge pending', icon: HiClock, text: 'Pending' },
      approved: { className: 'leave-status-badge approved', icon: HiCheckCircle, text: 'Approved' },
      rejected: { className: 'leave-status-badge rejected', icon: HiXCircle, text: 'Rejected' },
    };
    const style = styles[status] || styles.pending;
    const Icon = style.icon;
    return (
      <span className={style.className}>
        <Icon />
        {style.text}
      </span>
    );
  };

  // Mark staff attendance
  const handleMarkAttendance = (e) => {
    e.preventDefault();
    if (!attendanceForm.facultyId || !attendanceForm.date) {
      setFeedback('Please fill in all required fields.');
      return;
    }
    markStaffAttendance(attendanceForm.facultyId, attendanceForm.date, attendanceForm.status, user.id);
    setFeedback('Attendance marked successfully.');
    setAttendanceForm({
      facultyId: '',
      date: new Date().toISOString().split('T')[0],
      status: 'present',
    });
    setShowAttendanceForm(false);
    setTimeout(() => setFeedback(''), 3000);
  };

  return (
    <div className="staff-attendance-screen">
      {/* Header Section */}
      <div className="staff-header">
        <div>
          <h1 className="staff-title">Staff Attendance & Leave Management</h1>
          <p className="staff-subtitle">
            {isAdmin
              ? 'Manage staff attendance and review leave requests'
              : 'View your attendance and apply for leave'}
          </p>
        </div>
        <div className="staff-header-actions">
          <div className="segmented">
            <button
              className={viewMode === 'attendance' ? 'active' : ''}
              type="button"
              onClick={() => setViewMode('attendance')}
            >
              <HiClipboardCheck />
              Attendance
            </button>
            <button
              className={viewMode === 'leaves' ? 'active' : ''}
              type="button"
              onClick={() => setViewMode('leaves')}
            >
              <HiCalendar />
              Leave Requests
            </button>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="staff-stats-grid">
        <div className="staff-stat-card">
          <div className="staff-stat-icon primary">
            <HiClock />
          </div>
          <div className="staff-stat-content">
            <p className="staff-stat-label">Pending Leaves</p>
            <p className="staff-stat-value">{stats.pendingLeaves}</p>
            <p className="staff-stat-sub">Awaiting review</p>
          </div>
        </div>
        <div className="staff-stat-card">
          <div className="staff-stat-icon success">
            <HiCheckCircle />
          </div>
          <div className="staff-stat-content">
            <p className="staff-stat-label">Approved Leaves</p>
            <p className="staff-stat-value">{stats.approvedLeaves}</p>
            <p className="staff-stat-sub">This period</p>
          </div>
        </div>
        <div className="staff-stat-card">
          <div className="staff-stat-icon info">
            <HiUserGroup />
          </div>
          <div className="staff-stat-content">
            <p className="staff-stat-label">Total Attendance</p>
            <p className="staff-stat-value">{stats.totalAttendance}</p>
            <p className="staff-stat-sub">Records logged</p>
          </div>
        </div>
        <div className="staff-stat-card">
          <div className="staff-stat-icon warning">
            <HiClipboardCheck />
          </div>
          <div className="staff-stat-content">
            <p className="staff-stat-label">Attendance Rate</p>
            <p className="staff-stat-value">{stats.attendanceRate}%</p>
            <p className="staff-stat-sub">{stats.presentCount} present</p>
          </div>
        </div>
      </div>

      {/* Attendance View */}
      {viewMode === 'attendance' && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Attendance Records</h2>
              <p className="staff-section-subtitle">Track staff attendance history</p>
            </div>
            {isAdmin && (
              <button 
                className="btn primary" 
                type="button" 
                onClick={() => setShowAttendanceForm(true)}
              >
                <HiPlus />
                Mark Attendance
              </button>
            )}
          </div>
          
          {visibleStaffAttendance.length === 0 ? (
            <div className="staff-empty-state">
              <HiClipboardCheck className="staff-empty-icon" />
              <p className="staff-empty-text">No attendance records found</p>
              <p className="staff-empty-subtext">Start marking attendance to see records here</p>
            </div>
          ) : (
            <div className="staff-table-container">
              <table className="staff-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Faculty</th>
                    <th>Status</th>
                    {isAdmin && <th>Marked By</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleStaffAttendance
                    .sort((a, b) => new Date(b.date) - new Date(a.date))
                    .map((record) => (
                      <tr key={record.id}>
                        <td>
                          <div className="staff-table-cell">
                            <HiCalendar className="staff-table-icon" />
                            {new Date(record.date).toLocaleDateString('en-US', { 
                              month: 'short', 
                              day: 'numeric', 
                              year: 'numeric' 
                            })}
                          </div>
                        </td>
                        <td>
                          <div className="staff-table-cell-primary">
                            {getFacultyName(record.facultyId)}
                          </div>
                        </td>
                        <td>
                          <span className={`staff-attendance-badge ${record.status === 'present' ? 'present' : 'absent'}`}>
                            {record.status === 'present' ? (
                              <>
                                <HiCheckCircle />
                                Present
                              </>
                            ) : (
                              <>
                                <HiXCircle />
                                Absent
                              </>
                            )}
                          </span>
                        </td>
                        {isAdmin && (
                          <td>
                            <div className="staff-table-cell-muted">
                              {record.markedBy || 'System'}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Leave Requests View */}
      {viewMode === 'leaves' && (
        <>
          {isFaculty && (
            <section className="staff-section-card">
              <div className="staff-section-header">
                <div>
                  <h2 className="staff-section-title">Apply for Leave</h2>
                  <p className="staff-section-subtitle">Submit a new leave request</p>
                </div>
                <button
                  className="btn primary"
                  type="button"
                  onClick={() => {
                    setShowLeaveForm(true);
                    setLeaveForm({
                      facultyId: currentFacultyId || '',
                      leaveDate: '',
                      leaveType: 'sick',
                      reason: '',
                    });
                  }}
                >
                  <HiPlus />
                  Apply Leave
                </button>
              </div>
            </section>
          )}

          <section className="staff-section-card">
            <div className="staff-section-header">
              <div>
                <h2 className="staff-section-title">
                  {isAdmin ? 'All Leave Requests' : 'My Leave Requests'}
                </h2>
                <p className="staff-section-subtitle">
                  {visibleLeaveRequests.length} request{visibleLeaveRequests.length !== 1 ? 's' : ''} found
                </p>
              </div>
              {isAdmin && (
                <div className="staff-filter-group">
                  <HiFilter className="staff-filter-icon" />
                  <select
                    className="staff-filter-select"
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                  >
                    <option value="all">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              )}
            </div>

            {visibleLeaveRequests.length === 0 ? (
              <div className="staff-empty-state">
                <HiCalendar className="staff-empty-icon" />
                <p className="staff-empty-text">No leave requests found</p>
                <p className="staff-empty-subtext">
                  {isFaculty ? 'Apply for leave to get started' : 'No leave requests match your filters'}
                </p>
              </div>
            ) : (
              <div className="staff-leaves-grid">
                {visibleLeaveRequests
                  .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
                  .map((leave) => {
                    const conflicts = leaveConflictsMap.get(leave.id) || [];
                    return (
                      <div key={leave.id} className="staff-leave-card">
                        <div className="staff-leave-header">
                          <div className="staff-leave-header-left">
                            <div className="staff-leave-faculty">
                              {getFacultyName(leave.facultyId)}
                            </div>
                            <div className="staff-leave-date">
                              <HiCalendar />
                              {new Date(leave.leaveDate).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric'
                              })}
                            </div>
                          </div>
                          {getStatusBadge(leave.status)}
                        </div>
                        
                        <div className="staff-leave-body">
                          <div className="staff-leave-type">
                            <span className="staff-leave-type-label">Type:</span>
                            <span className="staff-leave-type-value capitalize">{leave.leaveType}</span>
                          </div>
                          <div className="staff-leave-reason">
                            <span className="staff-leave-reason-label">Reason:</span>
                            <p className="staff-leave-reason-text">
                              {leave.reason || 'No reason provided'}
                            </p>
                          </div>
                          {conflicts.length > 0 && (
                            <div className="staff-leave-conflict">
                              <HiExclamation />
                              <span>{conflicts.length} lecture(s) scheduled on this date</span>
                            </div>
                          )}
                        </div>

                        <div className="staff-leave-actions">
                          {isAdmin && leave.status === 'pending' && (
                            <>
                              <button
                                className="btn success small"
                                type="button"
                                onClick={(e) => handleLeaveAction(leave.id, 'approved', e)}
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <HiCheck />
                                Approve
                              </button>
                              <button
                                className="btn danger small"
                                type="button"
                                onClick={(e) => handleLeaveAction(leave.id, 'rejected', e)}
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <HiX />
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            className="btn ghost small"
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSelectedLeave(leave);
                            }}
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <HiEye />
                            View Details
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Leave Application Form */}
      {showLeaveForm && (
        <div className="drawer" onClick={() => setShowLeaveForm(false)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>Apply for Leave</h3>
              <button className="btn text" type="button" onClick={() => setShowLeaveForm(false)}>
                <HiX />
              </button>
            </div>
            <form className="drawer-form" onSubmit={handleApplyLeave}>
              {isAdmin && (
                <label>
                  Faculty
                  <select
                    value={leaveForm.facultyId}
                    onChange={(e) => setLeaveForm({ ...leaveForm, facultyId: e.target.value })}
                    required
                  >
                    <option value="" disabled>Select faculty</option>
                    {faculty.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Leave Date
                <input
                  type="date"
                  value={leaveForm.leaveDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveDate: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </label>
              <label>
                Leave Type
                <select
                  value={leaveForm.leaveType}
                  onChange={(e) => setLeaveForm({ ...leaveForm, leaveType: e.target.value })}
                  required
                >
                  <option value="sick">Sick Leave</option>
                  <option value="casual">Casual Leave</option>
                  <option value="personal">Personal Leave</option>
                  <option value="emergency">Emergency</option>
                </select>
              </label>
              <label>
                Reason
                <textarea
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                  rows={4}
                  placeholder="Please provide a reason for your leave request..."
                />
              </label>
              {leaveForm.facultyId && leaveForm.leaveDate && (
                (() => {
                  const conflicts = getLeaveConflicts(leaveForm.facultyId, leaveForm.leaveDate);
                  if (conflicts.length > 0) {
                    return (
                      <div className="alert warning">
                        <HiExclamation />
                        <div>
                          <strong>Warning: Lecture Conflict Detected</strong>
                          <p>You have {conflicts.length} lecture(s) scheduled on this date:</p>
                          <ul>
                            {conflicts.map((session) => {
                              const subject = subjects.find((s) => s.id === session.subjectId);
                              const batch = batches.find((b) => b.id === session.batchId);
                              const slot = timeSlots.find((s) => s.id === session.timeSlotId);
                              return (
                                <li key={session.id}>
                                  {subject?.name} - {batch?.name} - {session.day} {slot?.label}
                                </li>
                              );
                            })}
                          </ul>
                          <p className="mt-sm">
                            <strong>You can still apply for leave, but please adjust the allocation.</strong>
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()
              )}
              <div className="drawer-actions">
                <button type="button" className="btn ghost" onClick={() => setShowLeaveForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Submit Leave Request
                </button>
              </div>
            </form>
            {feedback && <p className="alert success inline">{feedback}</p>}
          </div>
        </div>
      )}

      {/* Leave Details Modal */}
      {selectedLeave && (
        <div className="drawer" onClick={() => setSelectedLeave(null)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>Leave Request Details</h3>
              <button className="btn text" type="button" onClick={() => setSelectedLeave(null)}>
                <HiX />
              </button>
            </div>
            <div className="drawer-form">
              <div className="staff-leave-details">
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Faculty</span>
                  <span className="staff-leave-detail-value">{getFacultyName(selectedLeave.facultyId)}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Leave Date</span>
                  <span className="staff-leave-detail-value">
                    {new Date(selectedLeave.leaveDate).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Leave Type</span>
                  <span className="staff-leave-detail-value capitalize">{selectedLeave.leaveType}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Reason</span>
                  <span className="staff-leave-detail-value">{selectedLeave.reason || 'No reason provided'}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Status</span>
                  <span className="staff-leave-detail-value">{getStatusBadge(selectedLeave.status)}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Applied At</span>
                  <span className="staff-leave-detail-value">
                    {new Date(selectedLeave.appliedAt).toLocaleString()}
                  </span>
                </div>
                {selectedLeave.reviewedAt && (
                  <div className="staff-leave-detail-item">
                    <span className="staff-leave-detail-label">Reviewed At</span>
                    <span className="staff-leave-detail-value">
                      {new Date(selectedLeave.reviewedAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
              {(() => {
                const conflicts = getConflictsForLeave(selectedLeave);
                if (conflicts.length > 0) {
                  return (
                    <div className="alert warning">
                      <HiExclamation />
                      <div>
                        <strong>Lecture Conflict Detected</strong>
                        <p>This faculty has {conflicts.length} lecture(s) scheduled on the leave date:</p>
                        <ul>
                          {conflicts.map((session) => {
                            const subject = subjects.find((s) => s.id === session.subjectId);
                            const batch = batches.find((b) => b.id === session.batchId);
                            const slot = timeSlots.find((s) => s.id === session.timeSlotId);
                            return (
                              <li key={session.id}>
                                <strong>{subject?.name}</strong> - {batch?.name} - {session.day} {slot?.label}
                              </li>
                            );
                          })}
                        </ul>
                        <p className="mt-sm">
                          <strong>You can still approve this leave, but please adjust the allocation.</strong>
                        </p>
                      </div>
                    </div>
                  );
                }
                return null;
              })()}
              {isAdmin && selectedLeave.status === 'pending' && (
                <div className="drawer-actions">
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setSelectedLeave(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn danger"
                    onClick={(e) => handleLeaveAction(selectedLeave.id, 'rejected', e)}
                  >
                    <HiX />
                    Reject
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    onClick={(e) => handleLeaveAction(selectedLeave.id, 'approved', e)}
                  >
                    <HiCheck />
                    Approve
                  </button>
                </div>
              )}
            </div>
            {feedback && <p className="alert success inline">{feedback}</p>}
          </div>
        </div>
      )}

      {/* Attendance Form */}
      {showAttendanceForm && (
        <div className="drawer" onClick={() => setShowAttendanceForm(false)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <h3>Mark Staff Attendance</h3>
              <button className="btn text" type="button" onClick={() => setShowAttendanceForm(false)}>
                <HiX />
              </button>
            </div>
            <form className="drawer-form" onSubmit={handleMarkAttendance}>
              <label>
                Faculty
                <select
                  value={attendanceForm.facultyId}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, facultyId: e.target.value })}
                  required
                >
                  <option value="" disabled>Select faculty</option>
                  {faculty.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input
                  type="date"
                  value={attendanceForm.date}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                  required
                />
              </label>
              <label>
                Status
                <select
                  value={attendanceForm.status}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                  required
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                </select>
              </label>
              <div className="drawer-actions">
                <button type="button" className="btn ghost" onClick={() => setShowAttendanceForm(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary">
                  Mark Attendance
                </button>
              </div>
            </form>
            {feedback && <p className="alert success inline">{feedback}</p>}
          </div>
        </div>
      )}

      {/* Feedback Toast */}
      {feedback && !showLeaveForm && !selectedLeave && !showAttendanceForm && (
        <div className="staff-feedback-toast">
          <div className="alert success">{feedback}</div>
        </div>
      )}
    </div>
  );
};

export default StaffAttendance;
