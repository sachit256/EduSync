import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const DataContext = createContext(null);
const STORAGE_KEY = 'edusync-data';
export const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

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
      !attendanceRecords.length;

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
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [departments, batches, rooms, subjects, faculty, students, timeSlots, classSessions, attendanceRecords, subjectSchemes]);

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
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => useContext(DataContext);

