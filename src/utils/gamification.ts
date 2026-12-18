import { TaskPriority, UserData } from '../types';

export const PRIORITY_XP: Record<TaskPriority, number> = {
  Low: 15,
  Medium: 25,
  High: 45,
  Urgent: 70,
};

export const XP_REWARDS = {
  assignmentComplete: 120,
  assignmentSubmit: 150,
  habitComplete: 20,
  focusPerMinute: 2,
};

export function getLevelInfo(xp: number): {
  level: number;
  currentXp: number;
  nextLevelXp: number;
  progressPercent: number;
  title: string;
} {
  // Each level requires 100 + (level-1)*60 XP
  let level = 1;
  let remaining = xp;
  let needed = 100;
  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 100 + (level - 1) * 60;
  }
  const titles = [
    'Freshman Spark',
    'Note Taker',
    'Deadline Dodger',
    'Library Regular',
    'Scholar Tier',
    'GPA Tactician',
    'Focus Grandmaster',
    'Academic Weapon',
    'Dean’s Legend',
  ];
  return {
    level,
    currentXp: remaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
    title: titles[Math.min(level - 1, titles.length - 1)],
  };
}

export function getHabitStreak(completedDates: string[]): number {
  if (!completedDates.length) return 0;
  const set = new Set(completedDates);
  const d = new Date();
  let streak = 0;
  const toISO = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  // Allow streak to continue if today isn't done yet, starting from yesterday
  if (!set.has(toISO(d))) {
    d.setDate(d.getDate() - 1);
  }
  while (set.has(toISO(d))) {
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}

export function checkNewlyUnlockedAchievements(data: UserData): string[] {
  const unlockedIds = new Set(data.achievements.filter((a) => a.unlockedAt).map((a) => a.id));
  const newly: string[] = [];

  const totalFocusMins = data.focusSessions
    .filter((s) => s.mode === 'focus')
    .reduce((acc, s) => acc + s.durationMinutes, 0);
  const completedTasks = data.tasks.filter((t) => t.completed).length;
  const doneAssignments = data.assignments.filter(
    (a) => a.status === 'Completed' || a.status === 'Submitted'
  ).length;
  const maxHabitStreak = data.habits.reduce((m, h) => Math.max(m, getHabitStreak(h.completedDates)), 0);
  const { level } = getLevelInfo(data.xp);

  const checks: [string, boolean][] = [
    ['first_session', data.focusSessions.some((s) => s.mode === 'focus')],
    ['streak_5', data.streak >= 5],
    ['hours_10', totalFocusMins >= 600],
    ['task_10', completedTasks >= 10],
    ['assign_3', doneAssignments >= 3],
    ['habit_hero', maxHabitStreak >= 7],
    ['level_5', level >= 5],
  ];

  for (const [id, cond] of checks) {
    if (cond && !unlockedIds.has(id)) {
      newly.push(id);
    }
  }
  return newly;
}
