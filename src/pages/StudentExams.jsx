import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import AdmitCard from '../components/AdmitCard.jsx';
import { 
  HiCalendar,
  HiClock,
  HiOfficeBuilding,
  HiBookOpen,
  HiDownload,
  HiAcademicCap,
  HiCheckCircle
} from 'react-icons/hi';

const StudentExams = () => {
  const { user } = useAuth();
  const {
    students,
    batches,
    subjects,
    rooms,
    exams,
  } = useData();

  // Find current student
  const currentStudent = useMemo(() => {
    if (user.role !== 'Student') return null;
    if (user.linkedStudentId) {
      return students.find((s) => s.id === user.linkedStudentId);
    }
    const student = students.find((s) => s.name === user.name);
    if (student) return student;
    if (user.linkedBatchId) {
      return students.find((s) => s.batchId === user.linkedBatchId);
    }
    return null;
  }, [user, students]);

  // Get exams for current student
  const studentExams = useMemo(() => {
    if (!currentStudent) return [];
    
    return exams.filter((exam) => {
      return exam.studentAssignments.some(
        (assignment) => assignment.studentId === currentStudent.id
      );
    }).sort((a, b) => {
      const dateA = a.examDate ? new Date(a.examDate).getTime() : 0;
      const dateB = b.examDate ? new Date(b.examDate).getTime() : 0;
      return dateA - dateB;
    });
  }, [exams, currentStudent]);

  // Separate upcoming and past exams
  const upcomingExams = useMemo(() => {
    const now = new Date();
    return studentExams.filter((exam) => {
      if (!exam.examDate) return false;
      const examDate = new Date(exam.examDate);
      return examDate >= now;
    });
  }, [studentExams]);

  const pastExams = useMemo(() => {
    const now = new Date();
    return studentExams.filter((exam) => {
      if (!exam.examDate) return true;
      const examDate = new Date(exam.examDate);
      return examDate < now;
    });
  }, [studentExams]);

  const getSubjectName = (subjectId) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.name || 'Unknown';
  };

  const getSubjectCode = (subjectId) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.code || '';
  };

  const getRoomName = (roomId) => {
    const room = rooms.find((r) => r.id === roomId);
    return room?.name || 'Unknown';
  };

  const getStudentExamInfo = (exam) => {
    if (!currentStudent) return null;
    const assignment = exam.studentAssignments.find(
      (a) => a.studentId === currentStudent.id
    );
    if (!assignment) return null;
    
    return {
      roomName: getRoomName(assignment.roomId),
      rollNumber: assignment.rollNumber,
    };
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Not set';
    const [hours, minutes] = timeString.split(':');
    const hour12 = parseInt(hours, 10) % 12 || 12;
    const ampm = parseInt(hours, 10) >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  if (user.role !== 'Student') {
    return (
      <div className="staff-empty-state">
        <HiAcademicCap className="staff-empty-icon" />
        <p className="staff-empty-text">Access Denied</p>
        <p className="staff-empty-subtext">This page is only accessible to students.</p>
      </div>
    );
  }

  if (!currentStudent) {
    return (
      <div className="staff-empty-state">
        <HiAcademicCap className="staff-empty-icon" />
        <p className="staff-empty-text">Student Not Found</p>
        <p className="staff-empty-subtext">Unable to find your student profile.</p>
      </div>
    );
  }

  return (
    <div className="staff-attendance-screen">
      {/* Header */}
      <div className="staff-header">
        <div>
          <h1 className="staff-title">My Exams</h1>
          <p className="staff-subtitle">View your upcoming exams and download admit cards</p>
        </div>
      </div>

      {/* Admit Card Section */}
      {studentExams.length > 0 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Admit Card</h2>
              <p className="staff-section-subtitle">
                Download your admit card for all enrolled exams
              </p>
            </div>
          </div>
          <AdmitCard
            student={currentStudent}
            exams={studentExams}
            subjects={subjects}
            rooms={rooms}
            batches={batches}
          />
        </section>
      )}

      {/* Upcoming Exams */}
      <section className="staff-section-card">
        <div className="staff-section-header">
          <div>
            <h2 className="staff-section-title">Upcoming Exams</h2>
            <p className="staff-section-subtitle">
              {upcomingExams.length} exam{upcomingExams.length !== 1 ? 's' : ''} scheduled
            </p>
          </div>
        </div>
        {upcomingExams.length === 0 ? (
          <div className="staff-empty-state">
            <HiCalendar className="staff-empty-icon" />
            <p className="staff-empty-text">No upcoming exams</p>
            <p className="staff-empty-subtext">You don't have any scheduled exams at the moment</p>
          </div>
        ) : (
          <div className="exam-list-grid">
            {upcomingExams.map((exam) => {
              const examInfo = getStudentExamInfo(exam);
              
              return (
                <div key={exam.id} className="exam-list-card">
                  <div className="exam-list-header">
                    <div className="exam-list-title">
                      <HiBookOpen className="exam-list-icon" />
                      <div>
                        <h3 className="exam-list-name">{getSubjectName(exam.subjectId)}</h3>
                        <p className="exam-list-meta">
                          {getSubjectCode(exam.subjectId)} • {exam.examType}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="exam-list-body">
                    <div className="exam-list-stats">
                      <div className="exam-list-stat">
                        <HiCalendar />
                        <span>{formatDate(exam.examDate)}</span>
                      </div>
                      <div className="exam-list-stat">
                        <HiClock />
                        <span>{formatTime(exam.examTime)}</span>
                      </div>
                      <div className="exam-list-stat">
                        <HiOfficeBuilding />
                        <span>{examInfo?.roomName || 'Not assigned'}</span>
                      </div>
                      {examInfo && (
                        <div className="exam-list-stat">
                          <span>Roll #: {examInfo.rollNumber}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Past Exams */}
      {pastExams.length > 0 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Past Exams</h2>
              <p className="staff-section-subtitle">
                {pastExams.length} completed exam{pastExams.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="exam-list-grid">
            {pastExams.map((exam) => {
              const examInfo = getStudentExamInfo(exam);
              
              return (
                <div key={exam.id} className="exam-list-card" style={{ opacity: 0.7 }}>
                  <div className="exam-list-header">
                    <div className="exam-list-title">
                      <HiBookOpen className="exam-list-icon" />
                      <div>
                        <h3 className="exam-list-name">{getSubjectName(exam.subjectId)}</h3>
                        <p className="exam-list-meta">
                          {getSubjectCode(exam.subjectId)} • {exam.examType}
                        </p>
                      </div>
                    </div>
                    <div className="status-badge success">
                      <HiCheckCircle />
                      Completed
                    </div>
                  </div>
                  <div className="exam-list-body">
                    <div className="exam-list-stats">
                      <div className="exam-list-stat">
                        <HiCalendar />
                        <span>{formatDate(exam.examDate)}</span>
                      </div>
                      <div className="exam-list-stat">
                        <HiClock />
                        <span>{formatTime(exam.examTime)}</span>
                      </div>
                      <div className="exam-list-stat">
                        <HiOfficeBuilding />
                        <span>{examInfo?.roomName || 'Not assigned'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {studentExams.length === 0 && (
        <section className="staff-section-card">
          <div className="staff-empty-state">
            <HiBookOpen className="staff-empty-icon" />
            <p className="staff-empty-text">No exams found</p>
            <p className="staff-empty-subtext">You are not enrolled in any exams at the moment</p>
          </div>
        </section>
      )}
    </div>
  );
};

export default StudentExams;

