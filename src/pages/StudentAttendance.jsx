import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { 
  HiCalendar, 
  HiCheckCircle, 
  HiXCircle, 
  HiClock, 
  HiUserGroup,
  HiClipboardCheck,
  HiPlus,
  HiEye,
  HiCheck,
  HiX,
  HiFilter
} from 'react-icons/hi';

const ADMIN_ROLES = ['SuperAdmin', 'TimetableAdmin'];
const REVIEWER_ROLES = ['SuperAdmin', 'TimetableAdmin', 'Faculty'];

const StudentAttendance = () => {
  const { user } = useAuth();
  const {
    students,
    batches,
    studentLeaveRequests,
    studentAttendance,
    applyStudentLeave,
    updateStudentLeaveStatus,
    markStudentAttendance,
  } = useData();

  const isAdmin = ADMIN_ROLES.includes(user.role);
  const isFaculty = user.role === 'Faculty';
  const isStudent = user.role === 'Student';
  const canReview = REVIEWER_ROLES.includes(user.role);
  // Find student by matching name or by linkedStudentId if available
  const currentStudentId = useMemo(() => {
    if (!isStudent) return null;
    if (user.linkedStudentId) {
      return user.linkedStudentId;
    }
    // Try to find student by matching name
    const student = students.find(s => s.name === user.name);
    if (student) return student.id;
    // Fallback: use first student in linked batch
    if (user.linkedBatchId) {
      const batchStudent = students.find(s => s.batchId === user.linkedBatchId);
      return batchStudent?.id || null;
    }
    return null;
  }, [isStudent, user, students]);

  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [showAttendanceForm, setShowAttendanceForm] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    studentId: currentStudentId || '',
    leaveDate: '',
    leaveType: 'sick',
    reason: '',
  });
  const [attendanceForm, setAttendanceForm] = useState({
    studentId: '',
    date: new Date().toISOString().split('T')[0],
    status: 'present',
  });
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [reviewReason, setReviewReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [viewMode, setViewMode] = useState('attendance');
  const [filterStatus, setFilterStatus] = useState('all');

  // Filter leave requests based on role
  const visibleLeaveRequests = useMemo(() => {
    let filtered = [];
    
    if (isStudent && currentStudentId) {
      // Students see only their own leave requests
      filtered = studentLeaveRequests.filter((leave) => leave.studentId === currentStudentId);
    } else if (canReview) {
      // Faculty and Admin see all leave requests (can filter by status)
      filtered = studentLeaveRequests;
      if (filterStatus !== 'all') {
        filtered = filtered.filter((leave) => leave.status === filterStatus);
      }
    }
    
    return filtered;
  }, [studentLeaveRequests, isStudent, currentStudentId, canReview, filterStatus]);

  // Filter student attendance based on role
  const visibleStudentAttendance = useMemo(() => {
    if (isStudent && currentStudentId) {
      return studentAttendance.filter((attendance) => attendance.studentId === currentStudentId);
    } else if (canReview) {
      return studentAttendance;
    }
    return [];
  }, [studentAttendance, isStudent, currentStudentId, canReview]);

  // Statistics
  const stats = useMemo(() => {
    const studentLeaves = isStudent && currentStudentId
      ? studentLeaveRequests.filter((l) => l.studentId === currentStudentId)
      : studentLeaveRequests;
    
    const pendingLeaves = studentLeaves.filter((l) => l.status === 'pending').length;
    const approvedLeaves = studentLeaves.filter((l) => l.status === 'approved').length;
    const rejectedLeaves = studentLeaves.filter((l) => l.status === 'rejected').length;
    
    const studentAtt = isStudent && currentStudentId
      ? studentAttendance.filter((a) => a.studentId === currentStudentId)
      : studentAttendance;
    
    const totalAttendance = studentAtt.length;
    const presentCount = studentAtt.filter((a) => a.status === 'present').length;
    
    return {
      pendingLeaves,
      approvedLeaves,
      rejectedLeaves,
      totalAttendance,
      presentCount,
      attendanceRate: totalAttendance > 0 ? Math.round((presentCount / totalAttendance) * 100) : 0,
    };
  }, [studentLeaveRequests, studentAttendance, isStudent, currentStudentId]);

  // Get student name helper
  const getStudentName = useCallback((studentId) => {
    const student = students.find((s) => s.id === studentId);
    return student?.name || 'Unknown';
  }, [students]);

  // Get batch name for student
  const getStudentBatch = useCallback((studentId) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return 'Unknown';
    const batch = batches.find((b) => b.id === student.batchId);
    return batch?.name || 'Unknown';
  }, [students, batches]);

  // Handle leave application
  const handleApplyLeave = (e) => {
    e.preventDefault();
    if (!leaveForm.studentId || !leaveForm.leaveDate) {
      setFeedback('Please fill in all required fields.');
      setTimeout(() => setFeedback(''), 3000);
      return;
    }

    applyStudentLeave(leaveForm);
    setFeedback('Leave application submitted successfully.');
    setLeaveForm({
      studentId: currentStudentId || '',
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
    
    updateStudentLeaveStatus(leaveId, status, user.id, reviewReason);
    setFeedback(`Leave request ${status} successfully.`);
    setSelectedLeave(null);
    setReviewReason('');
    setTimeout(() => setFeedback(''), 5000);
  }, [updateStudentLeaveStatus, user.id, reviewReason]);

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

  // Mark student attendance
  const handleMarkAttendance = (e) => {
    e.preventDefault();
    if (!attendanceForm.studentId || !attendanceForm.date) {
      setFeedback('Please fill in all required fields.');
      return;
    }
    markStudentAttendance(attendanceForm.studentId, attendanceForm.date, attendanceForm.status, user.id);
    setFeedback('Attendance marked successfully.');
    setAttendanceForm({
      studentId: '',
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
          <h1 className="staff-title">Student Attendance & Leave Management</h1>
          <p className="staff-subtitle">
            {isStudent
              ? 'View your attendance and apply for leave'
              : 'Manage student attendance and review leave requests'}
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
              <p className="staff-section-subtitle">
                {isStudent ? 'Your attendance history' : 'Track student attendance history'}
              </p>
            </div>
            {canReview && (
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
          
          {visibleStudentAttendance.length === 0 ? (
            <div className="staff-empty-state">
              <HiClipboardCheck className="staff-empty-icon" />
              <p className="staff-empty-text">No attendance records found</p>
              <p className="staff-empty-subtext">
                {isStudent ? 'Your attendance will appear here once marked' : 'Start marking attendance to see records here'}
              </p>
            </div>
          ) : (
            <div className="staff-table-container">
              <table className="staff-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    {!isStudent && <th>Student</th>}
                    {!isStudent && <th>Batch</th>}
                    <th>Status</th>
                    {canReview && <th>Marked By</th>}
                  </tr>
                </thead>
                <tbody>
                  {visibleStudentAttendance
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
                        {!isStudent && (
                          <td>
                            <div className="staff-table-cell-primary">
                              {getStudentName(record.studentId)}
                            </div>
                          </td>
                        )}
                        {!isStudent && (
                          <td>
                            <div className="staff-table-cell-muted">
                              {getStudentBatch(record.studentId)}
                            </div>
                          </td>
                        )}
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
                        {canReview && (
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
          {isStudent && (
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
                      studentId: currentStudentId || '',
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
                  {isStudent ? 'My Leave Requests' : 'All Student Leave Requests'}
                </h2>
                <p className="staff-section-subtitle">
                  {visibleLeaveRequests.length} request{visibleLeaveRequests.length !== 1 ? 's' : ''} found
                </p>
              </div>
              {canReview && (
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
                  {isStudent ? 'Apply for leave to get started' : 'No leave requests match your filters'}
                </p>
              </div>
            ) : (
              <div className="staff-leaves-grid">
                {visibleLeaveRequests
                  .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
                  .map((leave) => (
                    <div key={leave.id} className="staff-leave-card">
                      <div className="staff-leave-header">
                        <div className="staff-leave-header-left">
                          <div className="staff-leave-faculty">
                            {isStudent ? 'My Leave Request' : getStudentName(leave.studentId)}
                          </div>
                          {!isStudent && (
                            <div className="staff-leave-date" style={{ marginTop: '4px' }}>
                              Batch: {getStudentBatch(leave.studentId)}
                            </div>
                          )}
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
                        {leave.reviewReason && (
                          <div className="staff-leave-conflict" style={{ background: '#e0e7ff', color: '#4338ca' }}>
                            <strong>Review Note:</strong> {leave.reviewReason}
                          </div>
                        )}
                      </div>

                      <div className="staff-leave-actions">
                        {canReview && leave.status === 'pending' && (
                          <>
                            <button
                              className="btn success small"
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setSelectedLeave(leave);
                                setReviewReason('');
                              }}
                              onMouseDown={(e) => e.stopPropagation()}
                            >
                              <HiCheck />
                              Approve
                            </button>
                            <button
                              className="btn danger small"
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setSelectedLeave(leave);
                                setReviewReason('');
                              }}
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
                            setReviewReason(leave.reviewReason || '');
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <HiEye />
                          View Details
                        </button>
                      </div>
                    </div>
                  ))}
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

      {/* Leave Details/Review Modal */}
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
                  <span className="staff-leave-detail-label">Student</span>
                  <span className="staff-leave-detail-value">
                    {getStudentName(selectedLeave.studentId)} ({getStudentBatch(selectedLeave.studentId)})
                  </span>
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
                {selectedLeave.reviewReason && (
                  <div className="staff-leave-detail-item">
                    <span className="staff-leave-detail-label">Review Note</span>
                    <span className="staff-leave-detail-value">{selectedLeave.reviewReason}</span>
                  </div>
                )}
              </div>
              {canReview && selectedLeave.status === 'pending' && (
                <>
                  <label>
                    Review Reason (Optional)
                    <textarea
                      value={reviewReason}
                      onChange={(e) => setReviewReason(e.target.value)}
                      rows={3}
                      placeholder="Add a note for the student (optional)..."
                    />
                  </label>
                  <div className="drawer-actions">
                    <button
                      type="button"
                      className="btn ghost"
                      onClick={() => {
                        setSelectedLeave(null);
                        setReviewReason('');
                      }}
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
                </>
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
              <h3>Mark Student Attendance</h3>
              <button className="btn text" type="button" onClick={() => setShowAttendanceForm(false)}>
                <HiX />
              </button>
            </div>
            <form className="drawer-form" onSubmit={handleMarkAttendance}>
              <label>
                Student
                <select
                  value={attendanceForm.studentId}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, studentId: e.target.value })}
                  required
                >
                  <option value="" disabled>Select student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.name} ({batches.find(b => b.id === student.batchId)?.name || 'Unknown'})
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

export default StudentAttendance;

