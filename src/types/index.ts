export type ThemeMode = 'light' | 'dark';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  college: string;
  semester: string;
  course: string;
  passwordHash: string;
  createdAt: string;
  avatarInitials: string;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskCategory = 'Academics' | 'Personal' | 'Projects' | 'College events' | 'Other';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type RecurringType = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  dueTime: string; // HH:mm
  priority: TaskPriority;
  category: TaskCategory;
  status: TaskStatus;
  completed: boolean;
  completedAt?: string;
  recurring: RecurringType;
  subtasks: Subtask[];
  tags: string[];
  subjectId?: string;
  estimatedMinutes?: number;
  createdAt: string;
}

export interface SyllabusChapter {
  id: string;
  title: string;
  completed: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  teacher: string;
  color: string;
  attended: number;
  conducted: number;
  syllabus: SyllabusChapter[];
}

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export interface LectureSlot {
  id: string;
  subjectId: string;
  day: DayOfWeek;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  room: string;
  type: 'Lecture' | 'Lab' | 'Tutorial';
}

export interface ExamItem {
  id: string;
  subjectId: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  room: string;
  syllabusNote: string;
}

export interface AttendanceLog {
  id: string;
  subjectId: string;
  date: string;
  status: 'present' | 'absent';
}

export type AssignmentStatus = 'Not Started' | 'In Progress' | 'Completed' | 'Submitted';

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface StoredFileMeta {
  id: string;
  name: string;
  type: string;
  size: number;
  storageKey: string;
}

export interface Assignment {
  id: string;
  subjectId: string;
  title: string;
  description: string;
  deadline: string; // ISO datetime string
  priority: TaskPriority;
  status: AssignmentStatus;
  teamMembers: string[];
  milestones: Milestone[];
  file?: StoredFileMeta;
  estimatedHours?: number;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  subjectId: string;
  durationMinutes: number;
  mode: 'focus' | 'short' | 'long';
  completedAt: string; // ISO
  xpEarned: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  subjectId: string;
  tags: string[];
  pinned: boolean;
  file?: StoredFileMeta;
  updatedAt: string;
  createdAt: string;
}

export interface ResourceLink {
  id: string;
  title: string;
  url: string;
  subjectId: string;
  description: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  color: string;
  completedDates: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface CalendarBlock {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string;
  endTime: string;
  taskId?: string;
  subjectId?: string;
  priority: TaskPriority;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'danger' | 'sarcastic';
  createdAt: string;
  read: boolean;
}

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: 'info' | 'success' | 'warning' | 'danger' | 'sarcastic';
}

export type DashboardWidgetId =
  | 'stats'
  | 'todayTasks'
  | 'deadlines'
  | 'schedule'
  | 'weeklyProgress'
  | 'quickNote'
  | 'quote';

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  label: string;
  visible: boolean;
}

export interface RagebaitSettings {
  masterEnabled: boolean;
  stage2Done: boolean; // blackout lamp
  stage3Done: boolean; // gravity fall
  invertedScroll: boolean;
  venomEffect: boolean;
  sidebarPopups: boolean;
  fifthClickToast: boolean;
  randomWaitCursor: boolean;
  patienceMeter: boolean;
  patience: number; // 0..100
}

export interface UserData {
  tasks: Task[];
  subjects: Subject[];
  timetable: LectureSlot[];
  exams: ExamItem[];
  attendanceLogs: AttendanceLog[];
  assignments: Assignment[];
  focusSessions: FocusSession[];
  notes: Note[];
  links: ResourceLink[];
  habits: Habit[];
  calendarBlocks: CalendarBlock[];
  xp: number;
  streak: number;
  lastActiveDate: string; // YYYY-MM-DD
  attendanceTarget: number;
  notificationsEnabled: boolean;
  quickNote: string;
  achievements: Achievement[];
  notifications: AppNotification[];
  dashboardWidgets: DashboardWidgetConfig[];
  ragebait: RagebaitSettings;
  focusConfig: {
    focus: number;
    short: number;
    long: number;
  };
}
