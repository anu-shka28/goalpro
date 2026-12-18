import { addDays, format } from 'date-fns';
import { CalendarBlock, DayOfWeek, LectureSlot, Task, TaskPriority } from '../types';

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

const CANDIDATE_SLOTS = [
  { start: '08:00', end: '09:00' },
  { start: '10:00', end: '11:00' },
  { start: '12:00', end: '13:00' },
  { start: '16:00', end: '17:00' },
  { start: '17:30', end: '18:30' },
  { start: '19:30', end: '20:30' },
  { start: '21:00', end: '22:00' },
];

function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return toMinutes(aStart) < toMinutes(bEnd) && toMinutes(bStart) < toMinutes(aEnd);
}

export interface GeneratedDaySchedule {
  date: string;
  label: string;
  dayName: DayOfWeek;
  blocks: CalendarBlock[];
}

export function generateSmartSchedule(
  tasks: Task[],
  timetable: LectureSlot[],
  daysAhead = 5
): GeneratedDaySchedule[] {
  const pending = tasks
    .filter((t) => !t.completed)
    .slice()
    .sort((a, b) => {
      const pDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (pDiff !== 0) return pDiff;
      return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
    });

  const result: GeneratedDaySchedule[] = [];
  let taskIdx = 0;

  for (let i = 0; i < daysAhead; i++) {
    const dt = addDays(new Date(), i);
    const dateStr = format(dt, 'yyyy-MM-dd');
    const short = format(dt, 'EEE') as DayOfWeek;
    const classesToday = timetable.filter((slot) => slot.day === short);

    const blocks: CalendarBlock[] = [];
    for (const slot of CANDIDATE_SLOTS) {
      if (taskIdx >= pending.length) break;
      const busy = classesToday.some((cls) => overlaps(slot.start, slot.end, cls.startTime, cls.endTime));
      if (!busy) {
        const task = pending[taskIdx++];
        blocks.push({
          id: `blk_${Date.now()}_${taskIdx}`,
          title: task.title,
          date: dateStr,
          startTime: slot.start,
          endTime: slot.end,
          taskId: task.id,
          subjectId: task.subjectId,
          priority: task.priority,
        });
      }
    }

    result.push({
      date: dateStr,
      label: format(dt, 'EEEE, MMM d'),
      dayName: short,
      blocks,
    });
  }

  return result;
}
