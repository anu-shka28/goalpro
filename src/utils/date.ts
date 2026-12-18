import {
  format,
  getDayOfYear,
  differenceInSeconds,
  differenceInHours,
  isToday,
  isPast,
  parseISO,
  startOfDay,
} from 'date-fns';
import { MOTIVATIONAL_QUOTES } from './constants';
import { DayOfWeek } from '../types';

export function getGreeting(name: string): string {
  const hour = new Date().getHours();
  const first = name.trim().split(' ')[0] || 'Student';
  if (hour < 12) return `Good morning, ${first}!`;
  if (hour < 17) return `Good afternoon, ${first}!`;
  if (hour < 21) return `Good evening, ${first}!`;
  return `Burning the midnight oil, ${first}?`;
}

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getTodayDisplay(): string {
  return format(new Date(), 'EEEE, MMMM d, yyyy');
}

export function getTodayShortDay(): DayOfWeek {
  const d = format(new Date(), 'EEE');
  const map: Record<string, DayOfWeek> = {
    Mon: 'Mon',
    Tue: 'Tue',
    Wed: 'Wed',
    Thu: 'Thu',
    Fri: 'Fri',
    Sat: 'Sat',
    Sun: 'Mon',
  };
  return map[d] ?? 'Mon';
}

export function getDailyQuote() {
  const idx = getDayOfYear(new Date()) % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[idx];
}

export function getTaskDueDateTime(dueDate: string, dueTime?: string): Date {
  const t = dueTime && dueTime.includes(':') ? dueTime : '23:59';
  return new Date(`${dueDate}T${t}:00`);
}

export function isTaskOverdue(dueDate: string, dueTime: string, completed: boolean): boolean {
  if (completed || !dueDate) return false;
  return getTaskDueDateTime(dueDate, dueTime).getTime() < Date.now();
}

export function isTaskDueSoon(dueDate: string, dueTime: string, completed: boolean): boolean {
  if (completed || !dueDate) return false;
  const dt = getTaskDueDateTime(dueDate, dueTime).getTime();
  const now = Date.now();
  return dt >= now && dt - now <= 24 * 60 * 60 * 1000;
}

export function isTaskDueToday(dueDate: string): boolean {
  if (!dueDate) return false;
  try {
    return isToday(parseISO(dueDate));
  } catch {
    return false;
  }
}

export function formatCountdown(targetIso: string): {
  overdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  text: string;
} {
  const target = new Date(targetIso);
  const diff = differenceInSeconds(target, new Date());
  if (diff <= 0) {
    const abs = Math.abs(diff);
    const d = Math.floor(abs / 86400);
    const h = Math.floor((abs % 86400) / 3600);
    return { overdue: true, days: d, hours: h, minutes: 0, seconds: 0, text: `Overdue by ${d}d ${h}h` };
  }
  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;
  return {
    overdue: false,
    days,
    hours,
    minutes,
    seconds,
    text: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`,
  };
}

export function hoursUntil(isoDateTime: string): number {
  return differenceInHours(new Date(isoDateTime), new Date());
}

export function isDatePast(isoDate: string): boolean {
  try {
    return isPast(startOfDay(parseISO(isoDate)));
  } catch {
    return false;
  }
}
