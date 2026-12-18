import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Assignment,
  AssignmentStatus,
  CalendarBlock,
  DashboardWidgetConfig,
  ExamItem,
  FocusSession,
  Habit,
  LectureSlot,
  Note,
  RagebaitSettings,
  ResourceLink,
  Subject,
  Task,
  ThemeMode,
  ToastItem,
  UserData,
  UserProfile,
} from '../types';
import { createDemoUserData, createEmptyUserData } from '../utils/seedData';
import {
  checkNewlyUnlockedAchievements,
  getLevelInfo,
  PRIORITY_XP,
  XP_REWARDS,
} from '../utils/gamification';
import { getTodayISO } from '../utils/date';
import { DEFAULT_ACHIEVEMENTS } from '../utils/constants';

function simpleHash(pw: string): string {
  // Lightweight deterministic hash for simulated localStorage auth (no backend)
  let h = 2166136261;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `gp_${(h >>> 0).toString(16)}`;
}

function sendBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // ignore if blocked
    }
  }
}

interface AppState {
  theme: ThemeMode;
  users: UserProfile[];
  activeUserId: string | null;
  userDataMap: Record<string, UserData>;
  toasts: ToastItem[];
  levelUpEvent: { level: number; title: string } | null;
  panicDismissedKey: string | null;
  globalSearchOpen: boolean;

  // UI & Theme
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setGlobalSearchOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastItem, 'id'>, alsoBrowser?: boolean) => void;
  dismissToast: (id: string) => void;
  clearLevelUp: () => void;
  dismissPanicForKey: (key: string) => void;

  // Auth
  signup: (payload: {
    name: string;
    email: string;
    college: string;
    semester: string;
    course: string;
    password: string;
  }) => { ok: boolean; error?: string };
  login: (email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  updateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'college' | 'semester' | 'course'>>) => void;

  // Helpers
  getActiveData: () => UserData | null;
  mutateUserData: (updater: (draft: UserData) => UserData) => void;
  awardXp: (amount: number, reason?: string) => void;

  // Tasks
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskComplete: (id: string) => void;

  // Academic Planner
  addSubject: (subject: Omit<Subject, 'id'>) => void;
  updateSubject: (id: string, patch: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;
  markAttendance: (subjectId: string, status: 'present' | 'absent') => void;
  toggleSyllabusChapter: (subjectId: string, chapterId: string) => void;
  addSyllabusChapter: (subjectId: string, title: string) => void;
  addLectureSlot: (slot: Omit<LectureSlot, 'id'>) => void;
  deleteLectureSlot: (id: string) => void;
  addExam: (exam: Omit<ExamItem, 'id'>) => void;
  deleteExam: (id: string) => void;

  // Assignments
  addAssignment: (a: Omit<Assignment, 'id' | 'createdAt'>) => void;
  updateAssignment: (id: string, patch: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;
  setAssignmentStatus: (id: string, status: AssignmentStatus) => void;

  // Focus Room
  logFocusSession: (session: Omit<FocusSession, 'id' | 'completedAt' | 'xpEarned'>) => void;
  updateFocusConfig: (cfg: UserData['focusConfig']) => void;

  // Notes & Links
  addNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addLink: (link: Omit<ResourceLink, 'id' | 'createdAt'>) => void;
  deleteLink: (id: string) => void;
  setQuickNote: (text: string) => void;

  // Habits
  addHabit: (habit: Omit<Habit, 'id' | 'createdAt' | 'completedDates'>) => void;
  deleteHabit: (id: string) => void;
  toggleHabitDate: (id: string, dateISO: string) => void;

  // Dashboard & Schedule
  saveDashboardWidgets: (widgets: DashboardWidgetConfig[]) => void;
  addCalendarBlocks: (blocks: CalendarBlock[]) => void;

  // Settings & Data
  setAttendanceTarget: (target: number) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  markAllNotificationsRead: () => void;
  pushNotification: (title: string, message: string, type: 'info' | 'success' | 'warning' | 'danger' | 'sarcastic') => void;
  loadDemoData: () => void;
  resetAllData: () => void;

  // Ragebait
  updateRagebait: (patch: Partial<RagebaitSettings>) => void;
  decreasePatience: (amount: number) => void;
  restorePatience: () => void;
}

const uid = (prefix: string) => `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function applyXpAndAchievements(
  data: UserData,
  xpDelta: number,
  onLevelUp: (lvl: number, title: string) => void,
  onUnlock: (title: string, icon: string) => void
): UserData {
  const prevLvl = getLevelInfo(data.xp).level;
  const nextXp = Math.max(0, data.xp + xpDelta);
  const nextInfo = getLevelInfo(nextXp);
  if (nextInfo.level > prevLvl) {
    setTimeout(() => onLevelUp(nextInfo.level, nextInfo.title), 100);
  }
  const today = getTodayISO();
  let streak = data.streak;
  if (xpDelta > 0 && data.lastActiveDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yISO = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
      yesterday.getDate()
    ).padStart(2, '0')}`;
    streak = data.lastActiveDate === yISO ? streak + 1 : 1;
  }

  let updated: UserData = { ...data, xp: nextXp, streak, lastActiveDate: xpDelta > 0 ? today : data.lastActiveDate };
  const newly = checkNewlyUnlockedAchievements(updated);
  if (newly.length) {
    const now = new Date().toISOString();
    updated = {
      ...updated,
      achievements: updated.achievements.map((a) => (newly.includes(a.id) ? { ...a, unlockedAt: now } : a)),
    };
    newly.forEach((id) => {
      const def = DEFAULT_ACHIEVEMENTS.find((d) => d.id === id);
      if (def) setTimeout(() => onUnlock(def.title, def.icon), 250);
    });
  }
  return updated;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      users: [],
      activeUserId: null,
      userDataMap: {},
      toasts: [],
      levelUpEvent: null,
      panicDismissedKey: null,
      globalSearchOpen: false,

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setGlobalSearchOpen: (open) => set({ globalSearchOpen: open }),

      pushToast: (toast, alsoBrowser = false) => {
        const id = uid('tst');
        set((s) => ({ toasts: [...s.toasts.slice(-4), { ...toast, id }] }));
        const data = get().getActiveData();
        if (alsoBrowser && data?.notificationsEnabled) {
          sendBrowserNotification(toast.title, toast.message || '');
        }
        setTimeout(() => get().dismissToast(id), toast.type === 'sarcastic' ? 5200 : 4000);
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      clearLevelUp: () => set({ levelUpEvent: null }),
      dismissPanicForKey: (key) => set({ panicDismissedKey: key }),

      signup: ({ name, email, college, semester, course, password }) => {
        const normalized = email.trim().toLowerCase();
        if (get().users.some((u) => u.email === normalized)) {
          return { ok: false, error: 'An account with this email already exists.' };
        }
        const id = uid('usr');
        const initials = name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() || '')
          .join('') || 'GP';
        const user: UserProfile = {
          id,
          name: name.trim(),
          email: normalized,
          college: college.trim(),
          semester: semester.trim(),
          course: course.trim(),
          passwordHash: simpleHash(password),
          createdAt: new Date().toISOString(),
          avatarInitials: initials,
        };
        const initialData = createEmptyUserData(false);
        set((s) => ({
          users: [...s.users, user],
          activeUserId: id,
          userDataMap: { ...s.userDataMap, [id]: initialData },
        }));
        return { ok: true };
      },

      login: (email, password) => {
        const normalized = email.trim().toLowerCase();
        const user = get().users.find((u) => u.email === normalized);
        if (!user) return { ok: false, error: 'No account found with that email.' };
        if (user.passwordHash !== simpleHash(password)) {
          return { ok: false, error: 'Incorrect password.' };
        }
        set((s) => ({
          activeUserId: user.id,
          userDataMap: s.userDataMap[user.id]
            ? s.userDataMap
            : { ...s.userDataMap, [user.id]: createEmptyUserData(true) },
        }));
        return { ok: true };
      },

      logout: () => set({ activeUserId: null, globalSearchOpen: false }),

      updateProfile: (patch) =>
        set((s) => {
          if (!s.activeUserId) return s;
          return {
            users: s.users.map((u) => {
              if (u.id !== s.activeUserId) return u;
              const nextName = patch.name ?? u.name;
              const avatarInitials =
                nextName
                  .trim()
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || '')
                  .join('') || 'GP';
              return { ...u, ...patch, avatarInitials };
            }),
          };
        }),

      getActiveData: () => {
        const { activeUserId, userDataMap } = get();
        if (!activeUserId) return null;
        return userDataMap[activeUserId] ?? null;
      },

      mutateUserData: (updater) => {
        const { activeUserId, userDataMap } = get();
        if (!activeUserId) return;
        const curr = userDataMap[activeUserId] ?? createEmptyUserData(true);
        const next = updater(curr);
        set({ userDataMap: { ...userDataMap, [activeUserId]: next } });
      },

      awardXp: (amount, reason) => {
        get().mutateUserData((d) =>
          applyXpAndAchievements(
            d,
            amount,
            (level, title) => set({ levelUpEvent: { level, title } }),
            (title, icon) =>
              get().pushToast(
                { title: `Achievement Unlocked ${icon}`, message: title, type: 'success' },
                true
              )
          )
        );
        if (reason && amount > 0) {
          get().pushToast({ title: `+${amount} XP`, message: reason, type: 'success' });
        }
      },

      // Tasks
      addTask: (task) => {
        const newTask: Task = {
          ...task,
          id: uid('tsk'),
          completed: task.status === 'done',
          createdAt: new Date().toISOString(),
        };
        get().mutateUserData((d) => ({ ...d, tasks: [newTask, ...d.tasks] }));
        get().pushToast({ title: 'Task added', message: task.title, type: 'info' });
      },

      updateTask: (id, patch) =>
        get().mutateUserData((d) => ({
          ...d,
          tasks: d.tasks.map((t) => {
            if (t.id !== id) return t;
            const nextStatus = patch.status ?? t.status;
            const nextCompleted = patch.completed ?? (nextStatus === 'done');
            return {
              ...t,
              ...patch,
              status: nextCompleted ? 'done' : nextStatus === 'done' ? 'todo' : nextStatus,
              completed: nextCompleted,
              completedAt: nextCompleted && !t.completed ? new Date().toISOString() : t.completedAt,
            };
          }),
        })),

      deleteTask: (id) =>
        get().mutateUserData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),

      toggleTaskComplete: (id) => {
        const data = get().getActiveData();
        const task = data?.tasks.find((t) => t.id === id);
        if (!task) return;
        const willComplete = !task.completed;
        get().mutateUserData((d) => {
          const updatedTasks = d.tasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  completed: willComplete,
                  status: willComplete ? ('done' as const) : ('todo' as const),
                  completedAt: willComplete ? new Date().toISOString() : undefined,
                }
              : t
          );
          const next = { ...d, tasks: updatedTasks };
          return willComplete
            ? applyXpAndAchievements(
                next,
                PRIORITY_XP[task.priority],
                (level, title) => set({ levelUpEvent: { level, title } }),
                (title, icon) =>
                  get().pushToast({ title: `Achievement Unlocked ${icon}`, message: title, type: 'success' }, true)
              )
            : next;
        });
        if (willComplete) {
          get().pushToast({
            title: `+${PRIORITY_XP[task.priority]} XP 🎉`,
            message: `Completed "${task.title}"`,
            type: 'success',
          });
        }
      },

      // Academic Planner
      addSubject: (subject) =>
        get().mutateUserData((d) => ({ ...d, subjects: [...d.subjects, { ...subject, id: uid('sub') }] })),
      updateSubject: (id, patch) =>
        get().mutateUserData((d) => ({
          ...d,
          subjects: d.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        })),
      deleteSubject: (id) =>
        get().mutateUserData((d) => ({
          ...d,
          subjects: d.subjects.filter((s) => s.id !== id),
          timetable: d.timetable.filter((t) => t.subjectId !== id),
          exams: d.exams.filter((e) => e.subjectId !== id),
        })),
      markAttendance: (subjectId, status) =>
        get().mutateUserData((d) => ({
          ...d,
          subjects: d.subjects.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  conducted: s.conducted + 1,
                  attended: s.attended + (status === 'present' ? 1 : 0),
                }
              : s
          ),
          attendanceLogs: [
            { id: uid('att'), subjectId, date: getTodayISO(), status },
            ...d.attendanceLogs.slice(0, 100),
          ],
        })),
      toggleSyllabusChapter: (subjectId, chapterId) =>
        get().mutateUserData((d) => ({
          ...d,
          subjects: d.subjects.map((s) =>
            s.id === subjectId
              ? {
                  ...s,
                  syllabus: s.syllabus.map((c) => (c.id === chapterId ? { ...c, completed: !c.completed } : c)),
                }
              : s
          ),
        })),
      addSyllabusChapter: (subjectId, title) =>
        get().mutateUserData((d) => ({
          ...d,
          subjects: d.subjects.map((s) =>
            s.id === subjectId
              ? { ...s, syllabus: [...s.syllabus, { id: uid('ch'), title, completed: false }] }
              : s
          ),
        })),
      addLectureSlot: (slot) =>
        get().mutateUserData((d) => ({ ...d, timetable: [...d.timetable, { ...slot, id: uid('tt') }] })),
      deleteLectureSlot: (id) =>
        get().mutateUserData((d) => ({ ...d, timetable: d.timetable.filter((t) => t.id !== id) })),
      addExam: (exam) =>
        get().mutateUserData((d) => ({ ...d, exams: [...d.exams, { ...exam, id: uid('ex') }] })),
      deleteExam: (id) =>
        get().mutateUserData((d) => ({ ...d, exams: d.exams.filter((e) => e.id !== id) })),

      // Assignments
      addAssignment: (a) => {
        get().mutateUserData((d) => ({
          ...d,
          assignments: [{ ...a, id: uid('asg'), createdAt: new Date().toISOString() }, ...d.assignments],
        }));
        get().pushToast({ title: 'Assignment added', message: a.title, type: 'info' });
      },
      updateAssignment: (id, patch) =>
        get().mutateUserData((d) => ({
          ...d,
          assignments: d.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),
      deleteAssignment: (id) =>
        get().mutateUserData((d) => ({ ...d, assignments: d.assignments.filter((a) => a.id !== id) })),
      setAssignmentStatus: (id, status) => {
        const prev = get().getActiveData()?.assignments.find((a) => a.id === id);
        if (!prev) return;
        const gained =
          prev.status !== 'Completed' && prev.status !== 'Submitted' && (status === 'Completed' || status === 'Submitted');
        get().mutateUserData((d) => {
          const next = { ...d, assignments: d.assignments.map((a) => (a.id === id ? { ...a, status } : a)) };
          return gained
            ? applyXpAndAchievements(
                next,
                status === 'Submitted' ? XP_REWARDS.assignmentSubmit : XP_REWARDS.assignmentComplete,
                (level, title) => set({ levelUpEvent: { level, title } }),
                (title, icon) =>
                  get().pushToast({ title: `Achievement Unlocked ${icon}`, message: title, type: 'success' }, true)
              )
            : next;
        });
        if (gained) {
          get().pushToast({
            title: `+${status === 'Submitted' ? XP_REWARDS.assignmentSubmit : XP_REWARDS.assignmentComplete} XP`,
            message: `${prev.title} marked ${status}!`,
            type: 'success',
          });
        }
      },

      // Focus
      logFocusSession: (session) => {
        const xpEarned = session.mode === 'focus' ? session.durationMinutes * XP_REWARDS.focusPerMinute : 0;
        const entry: FocusSession = {
          ...session,
          id: uid('fs'),
          completedAt: new Date().toISOString(),
          xpEarned,
        };
        get().mutateUserData((d) => {
          const next = { ...d, focusSessions: [entry, ...d.focusSessions] };
          return xpEarned > 0
            ? applyXpAndAchievements(
                next,
                xpEarned,
                (level, title) => set({ levelUpEvent: { level, title } }),
                (title, icon) =>
                  get().pushToast({ title: `Achievement Unlocked ${icon}`, message: title, type: 'success' }, true)
              )
            : next;
        });
        if (xpEarned > 0) {
          get().pushToast(
            { title: `Focus Session Complete! +${xpEarned} XP`, message: `${session.durationMinutes} min logged.`, type: 'success' },
            true
          );
        }
      },
      updateFocusConfig: (cfg) => get().mutateUserData((d) => ({ ...d, focusConfig: cfg })),

      // Notes & Links
      addNote: (note) => {
        const now = new Date().toISOString();
        get().mutateUserData((d) => ({
          ...d,
          notes: [{ ...note, id: uid('nt'), createdAt: now, updatedAt: now }, ...d.notes],
        }));
      },
      updateNote: (id, patch) =>
        get().mutateUserData((d) => ({
          ...d,
          notes: d.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: new Date().toISOString() } : n)),
        })),
      deleteNote: (id) => get().mutateUserData((d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) })),
      addLink: (link) =>
        get().mutateUserData((d) => ({
          ...d,
          links: [{ ...link, id: uid('lk'), createdAt: new Date().toISOString() }, ...d.links],
        })),
      deleteLink: (id) => get().mutateUserData((d) => ({ ...d, links: d.links.filter((l) => l.id !== id) })),
      setQuickNote: (text) => get().mutateUserData((d) => ({ ...d, quickNote: text })),

      // Habits
      addHabit: (habit) =>
        get().mutateUserData((d) => ({
          ...d,
          habits: [...d.habits, { ...habit, id: uid('hab'), completedDates: [], createdAt: new Date().toISOString() }],
        })),
      deleteHabit: (id) => get().mutateUserData((d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) })),
      toggleHabitDate: (id, dateISO) => {
        const habit = get().getActiveData()?.habits.find((h) => h.id === id);
        if (!habit) return;
        const already = habit.completedDates.includes(dateISO);
        get().mutateUserData((d) => {
          const habits = d.habits.map((h) =>
            h.id === id
              ? {
                  ...h,
                  completedDates: already
                    ? h.completedDates.filter((dt) => dt !== dateISO)
                    : [...h.completedDates, dateISO],
                }
              : h
          );
          const next = { ...d, habits };
          return !already
            ? applyXpAndAchievements(
                next,
                XP_REWARDS.habitComplete,
                (level, title) => set({ levelUpEvent: { level, title } }),
                (title, icon) =>
                  get().pushToast({ title: `Achievement Unlocked ${icon}`, message: title, type: 'success' }, true)
              )
            : next;
        });
        if (!already) {
          get().pushToast({ title: `+${XP_REWARDS.habitComplete} XP`, message: `Habit "${habit.title}" checked!`, type: 'success' });
        }
      },

      saveDashboardWidgets: (widgets) => get().mutateUserData((d) => ({ ...d, dashboardWidgets: widgets })),
      addCalendarBlocks: (blocks) => {
        get().mutateUserData((d) => ({ ...d, calendarBlocks: [...blocks, ...d.calendarBlocks] }));
        get().pushToast({ title: 'Schedule Applied!', message: `Added ${blocks.length} study block(s) to your calendar.`, type: 'success' });
      },

      setAttendanceTarget: (target) =>
        get().mutateUserData((d) => ({ ...d, attendanceTarget: Math.min(99, Math.max(50, target)) })),
      setNotificationsEnabled: (enabled) => get().mutateUserData((d) => ({ ...d, notificationsEnabled: enabled })),
      markAllNotificationsRead: () =>
        get().mutateUserData((d) => ({ ...d, notifications: d.notifications.map((n) => ({ ...n, read: true })) })),
      pushNotification: (title, message, type) =>
        get().mutateUserData((d) => ({
          ...d,
          notifications: [
            { id: uid('notif'), title, message, type, createdAt: new Date().toISOString(), read: false },
            ...d.notifications.slice(0, 39),
          ],
        })),

      loadDemoData: () => {
        const curr = get().getActiveData();
        get().mutateUserData(() => createDemoUserData(curr?.ragebait));
        set({ panicDismissedKey: null });
        get().pushToast({ title: 'Demo data loaded!', message: 'Subjects, tasks, assignments & charts are ready.', type: 'success' });
      },

      resetAllData: () => {
        const curr = get().getActiveData();
        const empty = createEmptyUserData(true);
        if (curr) empty.ragebait = { ...curr.ragebait, patience: 100 };
        get().mutateUserData(() => empty);
        set({ panicDismissedKey: null });
        get().pushToast({ title: 'Data cleared', message: 'Your workspace has been reset.', type: 'info' });
      },

      updateRagebait: (patch) =>
        get().mutateUserData((d) => ({ ...d, ragebait: { ...d.ragebait, ...patch } })),
      decreasePatience: (amount) =>
        get().mutateUserData((d) => ({
          ...d,
          ragebait: { ...d.ragebait, patience: Math.max(0, d.ragebait.patience - amount) },
        })),
      restorePatience: () =>
        get().mutateUserData((d) => ({ ...d, ragebait: { ...d.ragebait, patience: 100 } })),
    }),
    {
      name: 'goalpro-storage-v1',
      partialize: (s) => ({
        theme: s.theme,
        users: s.users,
        activeUserId: s.activeUserId,
        userDataMap: s.userDataMap,
        panicDismissedKey: s.panicDismissedKey,
      }),
    }
  )
);
