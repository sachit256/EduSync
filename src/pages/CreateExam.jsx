import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useData } from '../hooks/useData.js';
import { 
  HiBookOpen,
  HiAcademicCap,
  HiUsers,
  HiOfficeBuilding,
  HiCheckCircle,
  HiPlus,
  HiX,
  HiArrowRight,
  HiEye,
  HiClipboard,
  HiCalendar,
  HiClock
} from 'react-icons/hi';

const ADMIN_ROLES = ['SuperAdmin', 'TimetableAdmin'];

const CreateExam = () => {
  const { user } = useAuth();
  const {
    subjects,
    students,
    batches,
    rooms,
    classSessions,
    exams,
    createExam,
    examAttendance,
    markExamAttendance,
    getExamAttendance,
  } = useData();

  const isAdmin = ADMIN_ROLES.includes(user.role);

  const [step, setStep] = useState(0); // 0: Exam List, 1: Subject, 2: Exam Type, 3: Date/Time, 4: Students, 5: Room Mapping
  const [selectedSubject, setSelectedSubject] = useState('');
  const [examType, setExamType] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examTime, setExamTime] = useState('');
  const [roomMappings, setRoomMappings] = useState([]); // [{roomId, startRoll, endRoll}]
  const [feedback, setFeedback] = useState('');
  const [selectedExam, setSelectedExam] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'create'
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [attendanceEntries, setAttendanceEntries] = useState({});

  // Get students enrolled in the selected subject
  const enrolledStudents = useMemo(() => {
    if (!selectedSubject) return [];

    // Find all batches that have sessions for this subject
    const subjectSessions = classSessions.filter(
      (session) => session.subjectId === selectedSubject && session.status !== 'cancelled'
    );
    const batchIds = [...new Set(subjectSessions.map((s) => s.batchId))];

    // Get all students from those batches
    const enrolled = students.filter((student) => batchIds.includes(student.batchId));

    // Sort by name for roll number assignment
    return enrolled.sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedSubject, students, classSessions]);

  // Get subject name
  const getSubjectName = (subjectId) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.name || 'Unknown';
  };

  // Get subject code
  const getSubjectCode = (subjectId) => {
    const subject = subjects.find((s) => s.id === subjectId);
    return subject?.code || '';
  };

  // Get room name
  const getRoomName = (roomId) => {
    const room = rooms.find((r) => r.id === roomId);
    return room?.name || 'Unknown';
  };

  // Get batch name for student
  const getStudentBatch = (studentId) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return 'Unknown';
    const batch = batches.find((b) => b.id === student.batchId);
    return batch?.name || 'Unknown';
  };

  // Handle subject selection
  const handleSubjectSelect = (subjectId) => {
    setSelectedSubject(subjectId);
    setStep(2);
    setExamType('');
    setRoomMappings([]);
    setViewMode('create');
  };

  // Start creating new exam
  const handleCreateNew = () => {
    setViewMode('create');
    setStep(1);
    setSelectedSubject('');
    setExamType('');
    setExamDate('');
    setExamTime('');
    setRoomMappings([]);
    setSelectedExam(null);
  };

  // Handle exam type selection
  const handleExamTypeSelect = (type) => {
    setExamType(type);
    setStep(3);
    setRoomMappings([]);
  };

  // Handle date/time selection
  const handleDateTimeSelect = () => {
    if (!examDate || !examTime) {
      setFeedback('Please select both date and time');
      return;
    }
    setStep(4);
  };

  // Auto-map students to rooms
  const handleAutoMapRooms = () => {
    if (enrolledStudents.length === 0) {
      setFeedback('No students enrolled in this subject.');
      return;
    }

    // Sort rooms by capacity (largest first)
    const sortedRooms = [...rooms].sort((a, b) => b.capacity - a.capacity);
    
    if (sortedRooms.length === 0) {
      setFeedback('No rooms available.');
      return;
    }

    const mappings = [];
    let currentRoll = 1;
    let roomIndex = 0;

    while (currentRoll <= enrolledStudents.length && roomIndex < sortedRooms.length) {
      const room = sortedRooms[roomIndex];
      const endRoll = Math.min(currentRoll + room.capacity - 1, enrolledStudents.length);
      
      mappings.push({
        roomId: room.id,
        startRoll: currentRoll,
        endRoll: endRoll,
      });

      currentRoll = endRoll + 1;
      roomIndex++;
    }

    // If there are remaining students and no more rooms, put them in the last room
    if (currentRoll <= enrolledStudents.length && mappings.length > 0) {
      const lastMapping = mappings[mappings.length - 1];
      lastMapping.endRoll = enrolledStudents.length;
    }

    setRoomMappings(mappings);
    setStep(5);
    setFeedback('Students automatically mapped to rooms. You can adjust the mapping if needed.');
  };

  // Manual room mapping
  const handleAddRoomMapping = () => {
    if (rooms.length === 0) {
      setFeedback('No rooms available.');
      return;
    }
    setRoomMappings([
      ...roomMappings,
      {
        roomId: rooms[0].id,
        startRoll: 1,
        endRoll: 1,
      },
    ]);
  };

  // Update room mapping
  const handleUpdateMapping = (index, field, value) => {
    const updated = [...roomMappings];
    updated[index] = {
      ...updated[index],
      [field]: field === 'roomId' ? value : parseInt(value, 10) || 1,
    };
    setRoomMappings(updated);
  };

  // Remove room mapping
  const handleRemoveMapping = (index) => {
    setRoomMappings(roomMappings.filter((_, i) => i !== index));
  };

  // Validate mappings
  const validateMappings = () => {
    if (roomMappings.length === 0) {
      return { valid: false, error: 'Please map at least one room.' };
    }

    // Check for overlaps and gaps
    const sortedMappings = [...roomMappings].sort((a, b) => a.startRoll - b.startRoll);
    const coveredRolls = new Set();

    for (let i = 0; i < sortedMappings.length; i++) {
      const mapping = sortedMappings[i];
      
      if (mapping.startRoll < 1 || mapping.endRoll > enrolledStudents.length) {
        return { valid: false, error: `Roll numbers must be between 1 and ${enrolledStudents.length}.` };
      }

      if (mapping.startRoll > mapping.endRoll) {
        return { valid: false, error: 'Start roll number must be less than or equal to end roll number.' };
      }

      // Check for overlaps
      for (let roll = mapping.startRoll; roll <= mapping.endRoll; roll++) {
        if (coveredRolls.has(roll)) {
          return { valid: false, error: `Roll number ${roll} is mapped to multiple rooms.` };
        }
        coveredRolls.add(roll);
      }
    }

    // Check for gaps
    for (let roll = 1; roll <= enrolledStudents.length; roll++) {
      if (!coveredRolls.has(roll)) {
        return { valid: false, error: `Roll number ${roll} is not mapped to any room.` };
      }
    }

    return { valid: true };
  };

  // Create exam
  const handleCreateExam = () => {
    const validation = validateMappings();
    if (!validation.valid) {
      setFeedback(validation.error);
      return;
    }

    // Build student-room assignments
    const studentAssignments = [];
    roomMappings.forEach((mapping) => {
      for (let roll = mapping.startRoll; roll <= mapping.endRoll; roll++) {
        const student = enrolledStudents[roll - 1];
        if (student) {
          studentAssignments.push({
            studentId: student.id,
            roomId: mapping.roomId,
            rollNumber: roll,
          });
        }
      }
    });

    const examData = {
      subjectId: selectedSubject,
      examType,
      examDate,
      examTime,
      studentAssignments,
      roomMappings,
      totalStudents: enrolledStudents.length,
      createdBy: user.id,
    };

    createExam(examData);
    setFeedback('Exam created successfully!');
    
    // Reset form and go back to list
    setTimeout(() => {
      setSelectedSubject('');
      setExamType('');
      setExamDate('');
      setExamTime('');
      setRoomMappings([]);
      setStep(0);
      setViewMode('list');
      setFeedback('');
    }, 3000);
  };

  // Get students for a room mapping
  const getStudentsForMapping = (exam, mapping) => {
    return exam.studentAssignments
      .filter((assignment) => assignment.roomId === mapping.roomId)
      .map((assignment) => {
        const student = students.find((s) => s.id === assignment.studentId);
        return { ...assignment, student };
      })
      .sort((a, b) => a.rollNumber - b.rollNumber);
  };

  // Check if exam date has passed
  const isExamDatePassed = (exam) => {
    if (!exam.examDate) return false;
    const examDate = new Date(exam.examDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    examDate.setHours(0, 0, 0, 0);
    return examDate < today;
  };

  // Handle opening attendance modal
  const handleOpenAttendanceModal = (exam) => {
    setSelectedExam(exam);
    setShowAttendanceModal(true);
    
    // Initialize attendance entries - check if already marked
    const existingAttendance = getExamAttendance(exam.id);
    const initialEntries = {};
    
    if (existingAttendance) {
      existingAttendance.entries.forEach((entry) => {
        initialEntries[entry.studentId] = entry.status;
      });
    } else {
      // Initialize all students as present by default
      exam.studentAssignments.forEach((assignment) => {
        initialEntries[assignment.studentId] = 'present';
      });
    }
    
    setAttendanceEntries(initialEntries);
  };

  // Handle attendance status change
  const handleAttendanceChange = (studentId, status) => {
    setAttendanceEntries((prev) => ({
      ...prev,
      [studentId]: status,
    }));
  };

  // Handle saving exam attendance
  const handleSaveExamAttendance = () => {
    if (!selectedExam) return;
    
    const entries = Object.entries(attendanceEntries).map(([studentId, status]) => ({
      studentId,
      status,
    }));
    
    markExamAttendance(selectedExam.id, entries, user.id);
    setFeedback('Exam attendance marked successfully!');
    setShowAttendanceModal(false);
    
    setTimeout(() => {
      setFeedback('');
    }, 3000);
  };

  if (!isAdmin) {
    return (
      <div className="staff-empty-state">
        <HiAcademicCap className="staff-empty-icon" />
        <p className="staff-empty-text">Access Denied</p>
        <p className="staff-empty-subtext">Only administrators can create exams.</p>
      </div>
    );
  }

  return (
    <div className="staff-attendance-screen">
      {/* Header */}
      <div className="staff-header">
        <div>
          <h1 className="staff-title">Exam Management</h1>
          <p className="staff-subtitle">Create and manage examination schedules and room assignments</p>
        </div>
        <div className="staff-header-actions">
          {viewMode === 'list' && (
            <button className="btn primary" type="button" onClick={handleCreateNew}>
              <HiPlus />
              Create New Exam
            </button>
          )}
          {viewMode === 'create' && (
            <button className="btn ghost" type="button" onClick={() => { setViewMode('list'); setStep(0); setSelectedExam(null); }}>
              View All Exams
            </button>
          )}
        </div>
      </div>

      {/* Exam List View */}
      {viewMode === 'list' && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">All Exams</h2>
              <p className="staff-section-subtitle">{exams.length} exam{exams.length !== 1 ? 's' : ''} created</p>
            </div>
          </div>
          {exams.length === 0 ? (
            <div className="staff-empty-state">
              <HiClipboard className="staff-empty-icon" />
              <p className="staff-empty-text">No exams created yet</p>
              <p className="staff-empty-subtext">Click "Create New Exam" to get started</p>
            </div>
          ) : (
            <div className="exam-list-grid">
              {exams
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((exam) => (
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
                      <div className="exam-list-actions">
                        <button
                          className="btn text"
                          type="button"
                          onClick={() => {
                            setSelectedExam(exam);
                          }}
                        >
                          <HiEye />
                          View Details
                        </button>
                        {isExamDatePassed(exam) && (
                          <button
                            className="btn primary small"
                            type="button"
                            onClick={() => handleOpenAttendanceModal(exam)}
                          >
                            <HiClipboardCheck />
                            Mark Attendance
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="exam-list-body">
                      <div className="exam-list-stats">
                        <div className="exam-list-stat">
                          <HiUsers />
                          <span>{exam.totalStudents} Students</span>
                        </div>
                        <div className="exam-list-stat">
                          <HiOfficeBuilding />
                          <span>{exam.roomMappings.length} Rooms</span>
                        </div>
                        <div className="exam-list-stat">
                          <HiCalendar />
                          <span>{new Date(exam.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* Progress Steps - Only show when creating */}
      {viewMode === 'create' && step > 0 && (
        <section className="staff-section-card">
          <div className="exam-progress">
            <div className={`exam-step ${step >= 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}`}>
              <div className="exam-step-number">1</div>
              <div className="exam-step-label">Select Subject</div>
            </div>
            <div className={`exam-step-connector ${step > 1 ? 'active' : ''}`} />
            <div className={`exam-step ${step >= 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}`}>
              <div className="exam-step-number">2</div>
              <div className="exam-step-label">Exam Type</div>
            </div>
            <div className={`exam-step-connector ${step > 2 ? 'active' : ''}`} />
            <div className={`exam-step ${step >= 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}`}>
              <div className="exam-step-number">3</div>
              <div className="exam-step-label">Date & Time</div>
            </div>
            <div className={`exam-step-connector ${step > 3 ? 'active' : ''}`} />
            <div className={`exam-step ${step >= 4 ? 'active' : ''} ${step > 4 ? 'completed' : ''}`}>
              <div className="exam-step-number">4</div>
              <div className="exam-step-label">View Students</div>
            </div>
            <div className={`exam-step-connector ${step > 4 ? 'active' : ''}`} />
            <div className={`exam-step ${step >= 5 ? 'active' : ''}`}>
              <div className="exam-step-number">5</div>
              <div className="exam-step-label">Map Rooms</div>
            </div>
          </div>
        </section>
      )}

      {/* Step 1: Select Subject */}
      {viewMode === 'create' && step === 1 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Select Subject</h2>
              <p className="staff-section-subtitle">Choose the subject for the exam</p>
            </div>
          </div>
          <div className="exam-subjects-grid">
            {subjects.map((subject) => (
              <button
                key={subject.id}
                className="exam-subject-card"
                type="button"
                onClick={() => handleSubjectSelect(subject.id)}
              >
                <HiBookOpen className="exam-subject-icon" />
                <div className="exam-subject-content">
                  <h3 className="exam-subject-name">{subject.name}</h3>
                  <p className="exam-subject-code">{subject.code}</p>
                </div>
                <HiArrowRight className="exam-subject-arrow" />
              </button>
            ))}
            {subjects.length === 0 && (
              <div className="staff-empty-state">
                <HiBookOpen className="staff-empty-icon" />
                <p className="staff-empty-text">No subjects available</p>
                <p className="staff-empty-subtext">Please add subjects first</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 2: Select Exam Type */}
      {viewMode === 'create' && step === 2 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Select Exam Type</h2>
              <p className="staff-section-subtitle">Subject: {getSubjectName(selectedSubject)}</p>
            </div>
            <button className="btn ghost" type="button" onClick={() => setStep(1)}>
              Change Subject
            </button>
          </div>
          <div className="exam-types-grid">
            {['Midterm', 'Final', 'Quiz', 'Assignment', 'Practical'].map((type) => (
              <button
                key={type}
                className={`exam-type-card ${examType === type ? 'selected' : ''}`}
                type="button"
                onClick={() => handleExamTypeSelect(type)}
              >
                <HiAcademicCap className="exam-type-icon" />
                <span className="exam-type-name">{type}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Step 3: Date & Time */}
      {viewMode === 'create' && step === 3 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Exam Date & Time</h2>
              <p className="staff-section-subtitle">
                {getSubjectName(selectedSubject)} - {examType}
              </p>
            </div>
            <button className="btn ghost" type="button" onClick={() => setStep(2)}>
              Back
            </button>
          </div>
          <div className="exam-datetime-form">
            <div className="exam-datetime-inputs">
              <label>
                Exam Date
                <input
                  type="date"
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </label>
              <label>
                Exam Time
                <input
                  type="time"
                  value={examTime}
                  onChange={(e) => setExamTime(e.target.value)}
                  required
                />
              </label>
            </div>
          </div>
          <div className="drawer-actions" style={{ marginTop: '24px' }}>
            <button className="btn ghost" type="button" onClick={() => setStep(2)}>
              Back
            </button>
            <button className="btn primary" type="button" onClick={handleDateTimeSelect}>
              Continue
              <HiArrowRight />
            </button>
          </div>
        </section>
      )}

      {/* Step 4: View Students */}
      {viewMode === 'create' && step === 4 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Enrolled Students</h2>
              <p className="staff-section-subtitle">
                {getSubjectName(selectedSubject)} - {examType} ({enrolledStudents.length} students)
              </p>
            </div>
            <div className="flex gap-sm">
              <button className="btn ghost" type="button" onClick={() => setStep(3)}>
                Back
              </button>
              <button className="btn primary" type="button" onClick={handleAutoMapRooms}>
                <HiPlus />
                Map to Rooms
              </button>
            </div>
          </div>
          {enrolledStudents.length === 0 ? (
            <div className="staff-empty-state">
              <HiUsers className="staff-empty-icon" />
              <p className="staff-empty-text">No students enrolled</p>
              <p className="staff-empty-subtext">No students are enrolled in this subject</p>
            </div>
          ) : (
            <div className="staff-table-container">
              <table className="staff-table">
                <thead>
                  <tr>
                    <th>Roll #</th>
                    <th>Student Name</th>
                    <th>Batch</th>
                  </tr>
                </thead>
                <tbody>
                  {enrolledStudents.map((student, index) => (
                    <tr key={student.id}>
                      <td>
                        <div className="staff-table-cell">
                          <strong>{index + 1}</strong>
                        </div>
                      </td>
                      <td>
                        <div className="staff-table-cell-primary">
                          {student.name}
                        </div>
                      </td>
                      <td>
                        <div className="staff-table-cell-muted">
                          {getStudentBatch(student.id)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Step 5: Map Rooms */}
      {viewMode === 'create' && step === 5 && (
        <section className="staff-section-card">
          <div className="staff-section-header">
            <div>
              <h2 className="staff-section-title">Map Students to Rooms</h2>
              <p className="staff-section-subtitle">
                Assign roll number ranges to rooms
              </p>
            </div>
            <div className="flex gap-sm">
              <button className="btn ghost" type="button" onClick={() => setStep(3)}>
                Back
              </button>
              <button className="btn text" type="button" onClick={handleAddRoomMapping}>
                <HiPlus />
                Add Room
              </button>
            </div>
          </div>

          {roomMappings.length === 0 ? (
            <div className="staff-empty-state">
              <HiOfficeBuilding className="staff-empty-icon" />
              <p className="staff-empty-text">No room mappings</p>
              <p className="staff-empty-subtext">Click "Add Room" to start mapping students to rooms</p>
            </div>
          ) : (
            <>
              <div className="exam-mappings-list">
                {roomMappings.map((mapping, index) => {
                  const room = rooms.find((r) => r.id === mapping.roomId);
                  const studentCount = mapping.endRoll - mapping.startRoll + 1;
                  const isOverCapacity = room && studentCount > room.capacity;
                  
                  return (
                    <div key={index} className="exam-mapping-card">
                      <div className="exam-mapping-header">
                        <div className="exam-mapping-room">
                          <HiOfficeBuilding />
                          <span>{getRoomName(mapping.roomId)}</span>
                          {room && (
                            <span className="exam-mapping-capacity">
                              (Capacity: {room.capacity})
                            </span>
                          )}
                        </div>
                        <button
                          className="btn text danger small"
                          type="button"
                          onClick={() => handleRemoveMapping(index)}
                        >
                          <HiX />
                        </button>
                      </div>
                      <div className="exam-mapping-body">
                        <div className="exam-mapping-inputs">
                          <label>
                            Start Roll Number
                            <input
                              type="number"
                              min="1"
                              max={enrolledStudents.length}
                              value={mapping.startRoll}
                              onChange={(e) => handleUpdateMapping(index, 'startRoll', e.target.value)}
                            />
                          </label>
                          <label>
                            End Roll Number
                            <input
                              type="number"
                              min="1"
                              max={enrolledStudents.length}
                              value={mapping.endRoll}
                              onChange={(e) => handleUpdateMapping(index, 'endRoll', e.target.value)}
                            />
                          </label>
                          <label>
                            Room
                            <select
                              value={mapping.roomId}
                              onChange={(e) => handleUpdateMapping(index, 'roomId', e.target.value)}
                            >
                              {rooms.map((room) => (
                                <option key={room.id} value={room.id}>
                                  {room.name} (Capacity: {room.capacity})
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                        <div className="exam-mapping-info">
                          <span className="exam-mapping-student-count">
                            {studentCount} student{studentCount !== 1 ? 's' : ''} (Roll {mapping.startRoll} - {mapping.endRoll})
                          </span>
                          {isOverCapacity && (
                            <span className="exam-mapping-warning">
                              ⚠️ Exceeds room capacity
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="exam-summary">
                <div className="exam-summary-item">
                  <strong>Total Students:</strong> {enrolledStudents.length}
                </div>
                <div className="exam-summary-item">
                  <strong>Mapped Students:</strong>{' '}
                  {roomMappings.reduce((total, m) => total + (m.endRoll - m.startRoll + 1), 0)}
                </div>
                <div className="exam-summary-item">
                  <strong>Rooms Used:</strong> {roomMappings.length}
                </div>
              </div>

              <div className="drawer-actions" style={{ marginTop: '24px' }}>
                <button className="btn ghost" type="button" onClick={() => setStep(4)}>
                  Back
                </button>
                <button className="btn primary" type="button" onClick={handleCreateExam}>
                  <HiCheckCircle />
                  Create Exam
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* Exam Attendance Modal */}
      {showAttendanceModal && selectedExam && (
        <div className="drawer" onClick={() => setShowAttendanceModal(false)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="drawer-header">
              <h3>Mark Exam Attendance</h3>
              <button className="btn text" type="button" onClick={() => setShowAttendanceModal(false)}>
                <HiX />
              </button>
            </div>
            <div className="drawer-form">
              <div className="staff-leave-details">
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Subject</span>
                  <span className="staff-leave-detail-value">
                    {getSubjectName(selectedExam.subjectId)} ({getSubjectCode(selectedExam.subjectId)})
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Exam Type</span>
                  <span className="staff-leave-detail-value">{selectedExam.examType}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Exam Date</span>
                  <span className="staff-leave-detail-value">
                    {selectedExam.examDate ? new Date(selectedExam.examDate).toLocaleDateString() : 'Not set'}
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Total Students</span>
                  <span className="staff-leave-detail-value">{selectedExam.totalStudents}</span>
                </div>
              </div>

              <div className="exam-attendance-section">
                <h4 className="exam-details-section-title">Student Attendance</h4>
                <div className="staff-table-container">
                  <table className="staff-table">
                    <thead>
                      <tr>
                        <th>Roll #</th>
                        <th>Student Name</th>
                        <th>Room</th>
                        <th>Attendance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedExam.studentAssignments
                        .map((assignment) => {
                          const student = students.find((s) => s.id === assignment.studentId);
                          const room = rooms.find((r) => r.id === assignment.roomId);
                          return { ...assignment, student, room };
                        })
                        .sort((a, b) => a.rollNumber - b.rollNumber)
                        .map((assignment) => (
                          <tr key={assignment.studentId}>
                            <td>
                              <div className="staff-table-cell">
                                <strong>{assignment.rollNumber}</strong>
                              </div>
                            </td>
                            <td>
                              <div className="staff-table-cell-primary">
                                {assignment.student?.name || 'Unknown'}
                              </div>
                            </td>
                            <td>
                              <div className="staff-table-cell-muted">
                                {assignment.room?.name || 'Unknown'}
                              </div>
                            </td>
                            <td>
                              <div className="exam-attendance-actions">
                                <button
                                  className={`btn small ${attendanceEntries[assignment.studentId] === 'present' ? 'primary' : 'ghost'}`}
                                  type="button"
                                  onClick={() => handleAttendanceChange(assignment.studentId, 'present')}
                                >
                                  Present
                                </button>
                                <button
                                  className={`btn small ${attendanceEntries[assignment.studentId] === 'absent' ? 'danger' : 'ghost'}`}
                                  type="button"
                                  onClick={() => handleAttendanceChange(assignment.studentId, 'absent')}
                                >
                                  Absent
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="drawer-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setShowAttendanceModal(false)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn primary"
                  onClick={handleSaveExamAttendance}
                >
                  <HiCheckCircle />
                  Save Attendance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exam Details Modal */}
      {selectedExam && !showAttendanceModal && (
        <div className="drawer" onClick={() => setSelectedExam(null)}>
          <div className="drawer-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '900px' }}>
            <div className="drawer-header">
              <h3>Exam Details</h3>
              <div className="drawer-header-actions">
                {isExamDatePassed(selectedExam) && (
                  <button
                    className="btn primary"
                    type="button"
                    onClick={() => handleOpenAttendanceModal(selectedExam)}
                  >
                    <HiClipboardCheck />
                    Mark Attendance
                  </button>
                )}
                <button className="btn text" type="button" onClick={() => setSelectedExam(null)}>
                  <HiX />
                </button>
              </div>
            </div>
            <div className="drawer-form">
              <div className="staff-leave-details">
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Subject</span>
                  <span className="staff-leave-detail-value">
                    {getSubjectName(selectedExam.subjectId)} ({getSubjectCode(selectedExam.subjectId)})
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Exam Type</span>
                  <span className="staff-leave-detail-value">{selectedExam.examType}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Total Students</span>
                  <span className="staff-leave-detail-value">{selectedExam.totalStudents}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Rooms Used</span>
                  <span className="staff-leave-detail-value">{selectedExam.roomMappings.length}</span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Exam Date</span>
                  <span className="staff-leave-detail-value">
                    {selectedExam.examDate ? new Date(selectedExam.examDate).toLocaleDateString() : 'Not set'}
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Exam Time</span>
                  <span className="staff-leave-detail-value">
                    {selectedExam.examTime || 'Not set'}
                  </span>
                </div>
                <div className="staff-leave-detail-item">
                  <span className="staff-leave-detail-label">Created At</span>
                  <span className="staff-leave-detail-value">
                    {new Date(selectedExam.createdAt).toLocaleString()}
                  </span>
                </div>
                {getExamAttendance(selectedExam.id) && (
                  <div className="staff-leave-detail-item">
                    <span className="staff-leave-detail-label">Attendance Status</span>
                    <span className="staff-leave-detail-value" style={{ color: 'var(--success)' }}>
                      <HiCheckCircle /> Marked
                    </span>
                  </div>
                )}
              </div>

              <div className="exam-details-section">
                <h4 className="exam-details-section-title">Room Assignments</h4>
                <div className="exam-details-mappings">
                  {selectedExam.roomMappings.map((mapping, index) => {
                    const room = rooms.find((r) => r.id === mapping.roomId);
                    const studentsInRoom = getStudentsForMapping(selectedExam, mapping);
                    
                    return (
                      <div key={index} className="exam-details-mapping">
                        <div className="exam-details-mapping-header">
                          <div className="exam-details-mapping-room">
                            <HiOfficeBuilding />
                            <strong>{getRoomName(mapping.roomId)}</strong>
                            {room && <span className="exam-details-capacity">(Capacity: {room.capacity})</span>}
                          </div>
                          <span className="exam-details-student-count">
                            {studentsInRoom.length} student{studentsInRoom.length !== 1 ? 's' : ''} (Roll {mapping.startRoll} - {mapping.endRoll})
                          </span>
                        </div>
                        <div className="exam-details-students-list">
                          <div className="exam-details-students-header">
                            <span>Roll #</span>
                            <span>Student Name</span>
                            <span>Batch</span>
                          </div>
                          {studentsInRoom.map((assignment) => (
                            <div key={assignment.studentId} className="exam-details-student-row">
                              <span>{assignment.rollNumber}</span>
                              <span>{assignment.student?.name || 'Unknown'}</span>
                              <span>{getStudentBatch(assignment.studentId)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="drawer-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setSelectedExam(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Feedback */}
      {feedback && (
        <div className="staff-feedback-toast">
          <div className={`alert ${feedback.includes('successfully') ? 'success' : 'error'}`}>
            {feedback}
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateExam;

