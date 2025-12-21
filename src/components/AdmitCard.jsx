import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { HiDownload } from 'react-icons/hi';

const AdmitCard = ({ student, exams, subjects, rooms, batches, onDownload }) => {
  const componentRef = useRef();

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
    documentTitle: `AdmitCard_${student.name}_${student.id}`,
    onAfterPrint: () => {
      if (onDownload) onDownload();
    },
  });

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

  const getBatchName = () => {
    const batch = batches.find((b) => b.id === student.batchId);
    return batch?.name || 'Unknown';
  };

  const getStudentExamInfo = (exam) => {
    const assignment = exam.studentAssignments.find((a) => a.studentId === student.id);
    if (!assignment) return null;
    
    const room = rooms.find((r) => r.id === assignment.roomId);
    return {
      roomName: room?.name || 'Unknown',
      rollNumber: assignment.rollNumber,
    };
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Not set';
    const [hours, minutes] = timeString.split(':');
    const hour12 = parseInt(hours, 10) % 12 || 12;
    const ampm = parseInt(hours, 10) >= 12 ? 'PM' : 'AM';
    return `${hour12}:${minutes} ${ampm}`;
  };

  return (
    <>
      <div className="admit-card-actions">
        <button className="btn primary" type="button" onClick={handlePrint}>
          <HiDownload />
          Download Admit Card
        </button>
      </div>
      
      <div ref={componentRef} className="admit-card">
        <div className="admit-card-header">
          <div className="admit-card-logo">
            <div className="admit-card-logo-placeholder">
              <span className="admit-card-logo-text">SCHOOL LOGO</span>
            </div>
          </div>
          <div className="admit-card-title">
            <h1>EXAMINATION ADMIT CARD</h1>
            <p className="admit-card-subtitle">Academic Year {new Date().getFullYear()}</p>
          </div>
        </div>

        <div className="admit-card-body">
          <div className="admit-card-section">
            <h2 className="admit-card-section-title">Student Information</h2>
            <div className="admit-card-info-grid">
              <div className="admit-card-info-item">
                <span className="admit-card-label">Name:</span>
                <span className="admit-card-value">{student.name}</span>
              </div>
              <div className="admit-card-info-item">
                <span className="admit-card-label">Roll Number:</span>
                <span className="admit-card-value">
                  {exams.length > 0 && getStudentExamInfo(exams[0])?.rollNumber || 'N/A'}
                </span>
              </div>
              <div className="admit-card-info-item">
                <span className="admit-card-label">Batch:</span>
                <span className="admit-card-value">{getBatchName()}</span>
              </div>
            </div>
          </div>

          <div className="admit-card-section">
            <h2 className="admit-card-section-title">Examination Details</h2>
            <div className="admit-card-exams-table">
              <table className="admit-card-table">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Code</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Room</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((exam, index) => {
                    const examInfo = getStudentExamInfo(exam);
                    if (!examInfo) return null;
                    
                    return (
                      <tr key={exam.id}>
                        <td>{getSubjectName(exam.subjectId)}</td>
                        <td>{getSubjectCode(exam.subjectId)}</td>
                        <td>{exam.examType}</td>
                        <td>{formatDate(exam.examDate)}</td>
                        <td>{formatTime(exam.examTime)}</td>
                        <td>{examInfo.roomName}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admit-card-instructions">
            <h3 className="admit-card-instructions-title">Important Instructions</h3>
            <ul className="admit-card-instructions-list">
              <li>Please bring this admit card to the examination hall.</li>
              <li>Arrive at least 30 minutes before the scheduled exam time.</li>
              <li>Carry a valid ID proof along with this admit card.</li>
              <li>Follow all examination rules and regulations.</li>
              <li>Mobile phones and electronic devices are not allowed.</li>
            </ul>
          </div>

          <div className="admit-card-footer">
            <div className="admit-card-signature">
              <div className="admit-card-signature-box">
                <p className="admit-card-signature-label">Student Signature</p>
              </div>
            </div>
            <div className="admit-card-signature">
              <div className="admit-card-signature-box">
                <p className="admit-card-signature-label">Authorized Signatory</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AdmitCard;

