import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { daysOfWeek } from '../constants.js';

const DataContext = createContext(null);
const STORAGE_KEY = 'edusync-data';

const uuid = (prefix) => `${prefix}-${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2, 9)}`;

const checkConflicts = (candidate, existingSessions, { rooms, batches }) => {
  const conflicts = [];
  const sameSlotSessions = existingSessions.filter(
    (session) => session.day === candidate.day && session.timeSlotId === candidate.timeSlotId,
  );

  if (sameSlotSessions.some((session) => session.facultyId === candidate.facultyId && session.id !== candidate.id)) {
    conflicts.push('Faculty is already assigned to another session in this slot.');
  }

  if (sameSlotSessions.some((session) => session.roomId === candidate.roomId && session.id !== candidate.id)) {
    conflicts.push('Room is already booked for this slot.');
  }

  const batch = batches.find((b) => b.id === candidate.batchId);
  const room = rooms.find((r) => r.id === candidate.roomId);
  if (batch && room && room.capacity < batch.size) {
    conflicts.push(`Room capacity (${room.capacity}) is lower than batch size (${batch.size}).`);
  }

  return conflicts;
};

const loadPersisted = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null) return parsed;
    return null;
  } catch {
    return null;
  }
};

const initialState = loadPersisted() ?? {
  departments: [],
  batches: [],
  rooms: [],
  subjects: [],
  faculty: [],
  students: [],
  timeSlots: [],
  classSessions: [],
  attendanceRecords: [],
  subjectSchemes: [],
  leaveRequests: [],
  staffAttendance: [],
  studentLeaveRequests: [],
  studentAttendance: [],
  exams: [],
  examAttendance: [],
};

export const DataProvider = ({ children }) => {
  const [departments, setDepartments] = useState(initialState.departments);
  const [batches, setBatches] = useState(initialState.batches);
  const [rooms, setRooms] = useState(initialState.rooms);
  const [subjects, setSubjects] = useState(initialState.subjects);
  const [faculty, setFaculty] = useState(initialState.faculty);
  const [students, setStudents] = useState(initialState.students);
  const [timeSlots, setTimeSlots] = useState(initialState.timeSlots);
  const [classSessions, setClassSessions] = useState(initialState.classSessions);
  const [attendanceRecords, setAttendanceRecords] = useState(initialState.attendanceRecords);
  const [subjectSchemes, setSubjectSchemes] = useState(initialState.subjectSchemes ?? []);
  const [leaveRequests, setLeaveRequests] = useState(initialState.leaveRequests ?? []);
  const [staffAttendance, setStaffAttendance] = useState(initialState.staffAttendance ?? []);
  const [studentLeaveRequests, setStudentLeaveRequests] = useState(initialState.studentLeaveRequests ?? []);
  const [studentAttendance, setStudentAttendance] = useState(initialState.studentAttendance ?? []);
  const [exams, setExams] = useState(initialState.exams ?? []);
  const [examAttendance, setExamAttendance] = useState(initialState.examAttendance ?? []);
  const [bootstrapped, setBootstrapped] = useState(false);

  useEffect(() => {
    const isEmpty =
      !departments.length &&
      !batches.length &&
      !rooms.length &&
      !subjects.length &&
      !faculty.length &&
      !students.length &&
      !timeSlots.length &&
      !classSessions.length &&
      !attendanceRecords.length &&
      !leaveRequests.length &&
      !staffAttendance.length &&
      !studentLeaveRequests.length &&
      !studentAttendance.length &&
      !exams.length;

    if (!isEmpty || bootstrapped) return;

    const loadSeed = async () => {
      try {
        const response = await fetch('/seed.json');
        if (!response.ok) throw new Error('Failed to fetch seed data');
        const seed = await response.json();
        setDepartments(seed.departments ?? []);
        setBatches(seed.batches ?? []);
        setRooms(seed.rooms ?? []);
        setSubjects(seed.subjects ?? []);
        setFaculty(seed.faculty ?? []);
        setStudents(seed.students ?? []);
        setTimeSlots(seed.timeSlots ?? []);
        setClassSessions(seed.classSessions ?? []);
        setAttendanceRecords(seed.attendanceRecords ?? []);
        setLeaveRequests(seed.leaveRequests ?? []);
        setStaffAttendance(seed.staffAttendance ?? []);
        setStudentLeaveRequests(seed.studentLeaveRequests ?? []);
        setStudentAttendance(seed.studentAttendance ?? []);
        setExams(seed.exams ?? []);
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error('Seed load failed', error);
      } finally {
        setBootstrapped(true);
      }
    };

    loadSeed();
  }, [
    attendanceRecords.length,
    batches.length,
    bootstrapped,
    classSessions.length,
    departments.length,
    faculty.length,
    rooms.length,
    students.length,
    subjects.length,
    timeSlots.length,
    leaveRequests.length,
    staffAttendance.length,
    studentLeaveRequests.length,
    studentAttendance.length,
    exams.length,
    examAttendance.length,
  ]);

  useEffect(() => {
    const payload = {
      departments,
      batches,
      rooms,
      subjects,
      faculty,
      students,
      timeSlots,
      classSessions,
      attendanceRecords,
      subjectSchemes,
      leaveRequests,
      staffAttendance,
      studentLeaveRequests,
      studentAttendance,
      exams,
      examAttendance,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [departments, batches, rooms, subjects, faculty, students, timeSlots, classSessions, attendanceRecords, subjectSchemes, leaveRequests, staffAttendance, studentLeaveRequests, studentAttendance, exams, examAttendance]);

  const upsertEntity = (setter, entity) =>
    setter((prev) => {
      const exists = prev.find((item) => item.id === entity.id);
      return exists ? prev.map((item) => (item.id === entity.id ? entity : item)) : [...prev, entity];
    });

  const deleteEntity = (setter, id) => setter((prev) => prev.filter((item) => item.id !== id));

  const createSession = (payload) => {
    const candidate = { ...payload, id: payload.id ?? uuid('session') };
    const conflicts = checkConflicts(candidate, classSessions, { rooms, batches });
    if (conflicts.length) {
      return { ok: false, conflicts };
    }
    setClassSessions((prev) => [...prev, candidate]);
    return { ok: true };
  };

  const updateSession = (updated) => {
    const conflicts = checkConflicts(updated, classSessions, { rooms, batches });
    if (conflicts.length) {
      return { ok: false, conflicts };
    }
    setClassSessions((prev) => prev.map((session) => (session.id === updated.id ? updated : session)));
    return { ok: true };
  };

  const cancelSession = (id) => {
    setClassSessions((prev) => prev.map((session) => (session.id === id ? { ...session, status: 'cancelled' } : session)));
  };

  const deleteSession = (id) => {
    setClassSessions((prev) => prev.filter((session) => session.id !== id));
  };

  const markAttendance = (sessionId, entries, markedBy) => {
    setAttendanceRecords((prev) => {
      const record = prev.find((rec) => rec.sessionId === sessionId);
      if (record) {
        return prev.map((rec) =>
          rec.sessionId === sessionId ? { ...rec, records: entries, date: new Date().toISOString(), markedBy } : rec,
        );
      }
      return [
        ...prev,
        { sessionId, date: new Date().toISOString(), markedBy, records: entries },
      ];
    });
  };

  const analytics = useMemo(() => {
    const facultyWorkload = faculty.map((member) => {
      const sessions = classSessions.filter((session) => session.facultyId === member.id && session.status !== 'cancelled');
      return {
        facultyId: member.id,
        name: member.name,
        totalSessions: sessions.length,
        totalHours: sessions.length,
      };
    });

    const totalSlots = daysOfWeek.length * timeSlots.length;
    const roomUtilization = rooms.map((room) => {
      const used = classSessions.filter((session) => session.roomId === room.id && session.status !== 'cancelled').length;
      return {
        roomId: room.id,
        name: room.name,
        used,
        utilization: Math.round((used / totalSlots) * 100),
      };
    });

    return { facultyWorkload, roomUtilization, totalSlots };
  }, [classSessions, faculty, rooms, timeSlots]);

  const addSubjectScheme = (scheme) => {
    const newScheme = {
      ...scheme,
      id: scheme.id || uuid('scheme'),
    };
    setSubjectSchemes((prev) => [...prev, newScheme]);
    return newScheme;
  };

  const updateSubjectScheme = (schemeId, updates) => {
    setSubjectSchemes((prev) =>
      prev.map((scheme) => (scheme.id === schemeId ? { ...scheme, ...updates } : scheme))
    );
  };

  const deleteSubjectScheme = (schemeId) => {
    setSubjectSchemes((prev) => prev.filter((scheme) => scheme.id !== schemeId));
  };

  const getSchemesForSubject = (subjectId) => {
    return subjectSchemes.filter((scheme) => scheme.subjectId === subjectId);
  };

  const applyLeave = (leaveData) => {
    const newLeave = {
      ...leaveData,
      id: leaveData.id || uuid('leave'),
      status: 'pending',
      appliedAt: new Date().toISOString(),
    };
    setLeaveRequests((prev) => [...prev, newLeave]);
    return newLeave;
  };

  const updateLeaveStatus = (leaveId, status, reviewedBy) => {
    setLeaveRequests((prev) =>
      prev.map((leave) =>
        leave.id === leaveId
          ? { ...leave, status, reviewedBy, reviewedAt: new Date().toISOString() }
          : leave
      )
    );
  };

  const getLeaveConflicts = (facultyId, leaveDate) => {
    // Handle date string (YYYY-MM-DD format) and convert to day name
    const date = new Date(leaveDate + 'T00:00:00'); // Add time to avoid timezone issues
    const leaveDay = date.toLocaleDateString('en-US', { weekday: 'long' });
    return classSessions.filter(
      (session) =>
        session.facultyId === facultyId &&
        session.day === leaveDay &&
        session.status === 'scheduled'
    );
  };

  const markStaffAttendance = (facultyId, date, status, markedBy) => {
    const attendanceRecord = {
      id: uuid('staff-attendance'),
      facultyId,
      date,
      status,
      markedBy,
      markedAt: new Date().toISOString(),
    };
    setStaffAttendance((prev) => {
      const existing = prev.find(
        (record) => record.facultyId === facultyId && record.date === date
      );
      if (existing) {
        return prev.map((record) =>
          record.id === existing.id ? attendanceRecord : record
        );
      }
      return [...prev, attendanceRecord];
    });
  };

  const applyStudentLeave = (leaveData) => {
    const newLeave = {
      ...leaveData,
      id: leaveData.id || uuid('student-leave'),
      status: 'pending',
      appliedAt: new Date().toISOString(),
    };
    setStudentLeaveRequests((prev) => [...prev, newLeave]);
    return newLeave;
  };

  const updateStudentLeaveStatus = (leaveId, status, reviewedBy, reviewReason = '') => {
    setStudentLeaveRequests((prev) =>
      prev.map((leave) =>
        leave.id === leaveId
          ? { 
              ...leave, 
              status, 
              reviewedBy, 
              reviewReason,
              reviewedAt: new Date().toISOString() 
            }
          : leave
      )
    );
  };

  const markStudentAttendance = (studentId, date, status, markedBy) => {
    const attendanceRecord = {
      id: uuid('student-attendance'),
      studentId,
      date,
      status,
      markedBy,
      markedAt: new Date().toISOString(),
    };
    setStudentAttendance((prev) => {
      const existing = prev.find(
        (record) => record.studentId === studentId && record.date === date
      );
      if (existing) {
        return prev.map((record) =>
          record.id === existing.id ? attendanceRecord : record
        );
      }
      return [...prev, attendanceRecord];
    });
  };

  const createExam = (examData) => {
    const newExam = {
      ...examData,
      id: examData.id || uuid('exam'),
      createdAt: new Date().toISOString(),
    };
    setExams((prev) => [...prev, newExam]);
    return newExam;
  };

  const markExamAttendance = (examId, attendanceEntries, markedBy) => {
    // attendanceEntries: [{studentId, status: 'present'|'absent'}]
    const attendanceRecord = {
      id: uuid('exam-attendance'),
      examId,
      entries: attendanceEntries,
      markedBy,
      markedAt: new Date().toISOString(),
    };
    setExamAttendance((prev) => {
      const existing = prev.find((record) => record.examId === examId);
      if (existing) {
        return prev.map((record) =>
          record.id === existing.id ? attendanceRecord : record
        );
      }
      return [...prev, attendanceRecord];
    });
  };

  const getExamAttendance = (examId) => {
    return examAttendance.find((record) => record.examId === examId);
  };

  const value = {
    departments,
    batches,
    rooms,
    subjects,
    faculty,
    students,
    timeSlots,
    classSessions,
    attendanceRecords,
    analytics,
    daysOfWeek,
    setDepartments,
    setBatches,
    setRooms,
    setSubjects,
    setTimeSlots,
    setFaculty,
    setStudents,
    upsertEntity,
    deleteEntity,
    createSession,
    updateSession,
    deleteSession,
    cancelSession,
    markAttendance,
    setAttendanceRecords,
    subjectSchemes,
    addSubjectScheme,
    updateSubjectScheme,
    deleteSubjectScheme,
    getSchemesForSubject,
    leaveRequests,
    staffAttendance,
    applyLeave,
    updateLeaveStatus,
    getLeaveConflicts,
    markStaffAttendance,
    studentLeaveRequests,
    studentAttendance,
    applyStudentLeave,
    updateStudentLeaveStatus,
    markStudentAttendance,
    exams,
    createExam,
    examAttendance,
    markExamAttendance,
    getExamAttendance,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

// Export DataContext for useData hook
export { DataContext };

