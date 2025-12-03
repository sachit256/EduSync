export const departments = [
  {
    id: 'cse',
    name: 'Computer Science & Engineering',
    programs: ['B.Tech', 'M.Tech'],
  },
  {
    id: 'ece',
    name: 'Electronics & Communication',
    programs: ['B.Tech'],
  },
];

export const batches = [
  {
    id: 'cse-a',
    name: 'CSE - A',
    departmentId: 'cse',
    program: 'B.Tech',
    semester: 5,
    size: 32,
  },
  {
    id: 'cse-b',
    name: 'CSE - B',
    departmentId: 'cse',
    program: 'B.Tech',
    semester: 5,
    size: 29,
  },
  {
    id: 'ece-a',
    name: 'ECE - A',
    departmentId: 'ece',
    program: 'B.Tech',
    semester: 5,
    size: 30,
  },
];

export const rooms = [
  { id: 'room-101', name: 'Room 101', type: 'Classroom', capacity: 40 },
  { id: 'room-102', name: 'Room 102', type: 'Classroom', capacity: 35 },
  { id: 'lab-201', name: 'Lab 201', type: 'Computer Lab', capacity: 25 },
];

export const subjects = [
  { id: 'dsa', name: 'Data Structures', code: 'CS-101', departmentId: 'cse' },
  { id: 'os', name: 'Operating Systems', code: 'CS-203', departmentId: 'cse' },
  { id: 'dbms', name: 'Database Systems', code: 'CS-205', departmentId: 'cse' },
  { id: 'signals', name: 'Signals & Systems', code: 'EC-201', departmentId: 'ece' },
];

export const faculty = [
  { id: 'fac-1', name: 'Prof. John Smith', departmentId: 'cse', subjects: ['dsa', 'dbms'] },
  { id: 'fac-2', name: 'Dr. Mary Wilson', departmentId: 'cse', subjects: ['os'] },
  { id: 'fac-3', name: 'Prof. David Brown', departmentId: 'ece', subjects: ['signals'] },
];

export const students = [
  { id: 'stu-1', name: 'Alice Anderson', batchId: 'cse-a' },
  { id: 'stu-2', name: 'Brian Lee', batchId: 'cse-a' },
  { id: 'stu-3', name: 'Carlos Diaz', batchId: 'cse-a' },
  { id: 'stu-4', name: 'Diana Patel', batchId: 'cse-b' },
  { id: 'stu-5', name: 'Ethan Clark', batchId: 'cse-b' },
  { id: 'stu-6', name: 'Fatima Khan', batchId: 'ece-a' },
  { id: 'stu-7', name: 'Grace Liu', batchId: 'ece-a' },
];

export const timeSlots = [
  { id: 'slot-1', label: '09:00 - 10:00', start: '09:00', end: '10:00' },
  { id: 'slot-2', label: '10:15 - 11:15', start: '10:15', end: '11:15' },
  { id: 'slot-3', label: '11:30 - 12:30', start: '11:30', end: '12:30' },
];

export const classSessions = [
  {
    id: 'session-1',
    day: 'Monday',
    timeSlotId: 'slot-1',
    subjectId: 'dsa',
    facultyId: 'fac-1',
    roomId: 'room-101',
    batchId: 'cse-a',
    status: 'scheduled',
  },
  {
    id: 'session-2',
    day: 'Monday',
    timeSlotId: 'slot-2',
    subjectId: 'os',
    facultyId: 'fac-2',
    roomId: 'room-102',
    batchId: 'cse-a',
    status: 'scheduled',
  },
  {
    id: 'session-3',
    day: 'Tuesday',
    timeSlotId: 'slot-1',
    subjectId: 'signals',
    facultyId: 'fac-3',
    roomId: 'lab-201',
    batchId: 'ece-a',
    status: 'scheduled',
  },
  {
    id: 'session-4',
    day: 'Tuesday',
    timeSlotId: 'slot-2',
    subjectId: 'dbms',
    facultyId: 'fac-1',
    roomId: 'room-101',
    batchId: 'cse-b',
    status: 'scheduled',
  },
];

export const attendanceRecords = [
  {
    sessionId: 'session-1',
    date: '2025-11-25',
    markedBy: 'fac-1',
    records: [
      { studentId: 'stu-1', status: 'present' },
      { studentId: 'stu-2', status: 'present' },
      { studentId: 'stu-3', status: 'absent' },
    ],
  },
  {
    sessionId: 'session-2',
    date: '2025-11-25',
    markedBy: 'fac-2',
    records: [
      { studentId: 'stu-1', status: 'present' },
      { studentId: 'stu-2', status: 'absent' },
      { studentId: 'stu-3', status: 'present' },
    ],
  },
];

export const users = [
  { id: 'user-1', name: 'Daniel Blake', role: 'SuperAdmin', linkedFacultyId: 'fac-1' },
  { id: 'user-2', name: 'Priya Singh', role: 'TimetableAdmin' },
  { id: 'user-3', name: 'Dr. Mary Wilson', role: 'Faculty', linkedFacultyId: 'fac-2' },
  { id: 'user-4', name: 'Anita Rao', role: 'AttendanceManager' },
  { id: 'user-5', name: 'Ravi Kumar', role: 'Student', linkedBatchId: 'cse-a' },
];

export const ROLE_MENU = {
  SuperAdmin: ['Dashboard', 'Timetable', 'Manage', 'Attendance', 'Reports'],
  TimetableAdmin: ['Dashboard', 'Timetable', 'Manage', 'Reports'],
  Faculty: ['Dashboard', 'Timetable', 'Attendance'],
  AttendanceManager: ['Dashboard', 'Attendance', 'Reports'],
  Student: ['Dashboard', 'Timetable'],
};

export const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

