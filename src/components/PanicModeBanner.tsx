import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertOctagon, Clock, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { hoursUntil } from '../utils/date';
import { Assignment, TaskPriority } from '../types';

const PRIO_ORDER: Record<TaskPriority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

function estimateHours(a: Assignment): number {
  if (a.estimatedHours && a.estimatedHours > 0) return a.estimatedHours;
  const base = a.priority === 'Urgent' ? 3 : a.priority === 'High' ? 2.5 : a.priority === 'Medium' ? 2 : 1;
  const descBonus = Math.min(2, a.description.length / 180);
  const statusMult = a.status === 'In Progress' ? 0.65 : 1;
  return Math.max(0.5, Number(((base + descBonus) * statusMult).toFixed(1)));
}

export function PanicModeBanner() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const panicDismissedKey = useStore((s) => s.panicDismissedKey);
  const dismissPanicForKey = useStore((s) => s.dismissPanicForKey);
  const navigate = useNavigate();

  const critical = useMemo(() => {
    if (!data) return [];
    const active = data.assignments.filter(
      (a) => a.status !== 'Completed' && a.status !== 'Submitted' && hoursUntil(a.deadline) <= 48
    );
    const urgentTasks = data.tasks.filter(
      (t) => !t.completed && t.priority === 'Urgent' && hoursUntil(`${t.dueDate}T${t.dueTime || '23:59'}:00`) <= 48
    );
    const combined = [
      ...active.map((a) => ({
        id: a.id,
        title: a.title,
        priority: a.priority,
        deadline: a.deadline,
        est: estimateHours(a),
        route: `/assignments?focus=${a.id}`,
        kind: 'Assignment',
      })),
      ...urgentTasks.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        deadline: `${t.dueDate}T${t.dueTime || '23:59'}:00`,
        est: Number(((t.estimatedMinutes ?? 45) / 60).toFixed(1)),
        route: '/tasks',
        kind: 'Task',
      })),
    ];
    return combined.sort((x, y) => {
      const pDiff = PRIO_ORDER[x.priority] - PRIO_ORDER[y.priority];
      if (pDiff !== 0) return pDiff;
      return new Date(x.deadline).getTime() - new Date(y.deadline).getTime();
    });
  }, [data]);

  const panicKey = critical.map((c) => c.id).sort().join('|');
  const shouldShow = critical.length >= 3 && panicDismissedKey !== panicKey;

  if (!shouldShow) return null;

  return (
    <div className="mb-5 rounded-2xl border-2 border-red-500 bg-red-600/15 p-4 panic-border panic-shake">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display font-extrabold text-red-500 text-lg tracking-tight">
              🚨 PANIC MODE ACTIVATED — {critical.length} Deadlines Within 48 Hours!
            </h2>
            <p className="text-xs text-red-400 mt-0.5">
              Sorted by priority & deadline with estimated finish time. Breathe, pick #1, and sprint.
            </p>
          </div>
        </div>
        <button
          onClick={() => dismissPanicForKey(panicKey)}
          className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 transition"
          aria-label="Dismiss panic mode"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-3">
        {critical.slice(0, 6).map((item, idx) => (
          <button
            key={item.id}
            onClick={() => navigate(item.route)}
            className="text-left rounded-xl bg-red-950/35 border border-red-500/40 p-2.5 hover:bg-red-950/55 transition"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-red-300">
              <span>#{idx + 1} · {item.priority} {item.kind}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> ~{item.est}h
              </span>
            </div>
            <p className="text-sm font-semibold text-white truncate mt-1">{item.title}</p>
            <p className="text-[11px] text-red-300/90 mt-0.5">
              Due in {Math.max(0, Math.round(hoursUntil(item.deadline)))}h
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
