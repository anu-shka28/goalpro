import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  GripVertical,
  Plus,
  Quote,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { format, subDays } from 'date-fns';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from 'recharts';
import { useStore } from '../store/useStore';
import {
  formatCountdown,
  getDailyQuote,
  getGreeting,
  getTodayDisplay,
  getTodayISO,
  getTodayShortDay,
  isTaskDueSoon,
  isTaskDueToday,
  isTaskOverdue,
} from '../utils/date';
import { getLevelInfo } from '../utils/gamification';
import { DashboardWidgetConfig, Task, TaskCategory, TaskPriority } from '../types';
import { Modal } from '../components/ui/Modal';
import { SmartSchedulerModal, SmartScheduleTrigger } from '../components/SmartSchedulerModal';

function SortableWidget({
  id,
  children,
}: {
  id: string;
  children: (handleProps: Record<string, unknown>) => React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 20 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style}>
      {children({ ...attributes, ...listeners })}
    </div>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const user = useStore((s) => s.users.find((u) => u.id === s.activeUserId) ?? null);
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const toggleTaskComplete = useStore((s) => s.toggleTaskComplete);
  const addTask = useStore((s) => s.addTask);
  const setQuickNote = useStore((s) => s.setQuickNote);
  const saveDashboardWidgets = useStore((s) => s.saveDashboardWidgets);

  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [schedulerOpen, setSchedulerOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(getTodayISO());
  const [newTime, setNewTime] = useState('18:00');
  const [newPrio, setNewPrio] = useState<TaskPriority>('Medium');
  const [newCat, setNewCat] = useState<TaskCategory>('Academics');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const widgets: DashboardWidgetConfig[] = data?.dashboardWidgets ?? [];
  const visibleIds = widgets.filter((w) => w.visible).map((w) => w.id);

  const weeklyChartData = useMemo(() => {
    if (!data) return [];
    return Array.from({ length: 7 }, (_, i) => {
      const dt = subDays(new Date(), 6 - i);
      const iso = format(dt, 'yyyy-MM-dd');
      const done = data.tasks.filter((t) => t.completedAt?.startsWith(iso)).length;
      const mins = data.focusSessions
        .filter((s) => s.mode === 'focus' && s.completedAt.startsWith(iso))
        .reduce((a, b) => a + b.durationMinutes, 0);
      return { day: format(dt, 'EEE'), tasks: done, focusHrs: Number((mins / 60).toFixed(1)) };
    });
  }, [data]);

  if (!data || !user) return null;

  const todayTasks = data.tasks.filter((t) => isTaskDueToday(t.dueDate));
  const todayDoneCount = todayTasks.filter((t) => t.completed).length;
  const totalCompleted = data.tasks.filter((t) => t.completed).length;
  const todayFocusMins = data.focusSessions
    .filter((s) => s.mode === 'focus' && s.completedAt.startsWith(getTodayISO()))
    .reduce((a, b) => a + b.durationMinutes, 0);
  const habitTodayDone = data.habits.filter((h) => h.completedDates.includes(getTodayISO())).length;

  const productivityScore = Math.min(
    100,
    Math.round(
      (todayTasks.length ? (todayDoneCount / todayTasks.length) * 45 : 25) +
        (data.habits.length ? (habitTodayDone / data.habits.length) * 30 : 15) +
        Math.min(25, (todayFocusMins / 60) * 25)
    )
  );

  const upcomingDeadlines = data.assignments
    .filter((a) => a.status !== 'Completed' && a.status !== 'Submitted')
    .slice()
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 4);

  const todayDay = getTodayShortDay();
  const todaySchedule = data.timetable
    .filter((s) => s.day === todayDay)
    .slice()
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const lvl = getLevelInfo(data.xp);
  const quote = getDailyQuote();

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = widgets.findIndex((w) => w.id === active.id);
    const newIndex = widgets.findIndex((w) => w.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    saveDashboardWidgets(arrayMove(widgets, oldIndex, newIndex));
  };

  const toggleWidget = (id: string) => {
    saveDashboardWidgets(widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)));
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask({
      title: newTitle.trim(),
      description: '',
      dueDate: newDate,
      dueTime: newTime,
      priority: newPrio,
      category: newCat,
      status: 'todo',
      recurring: 'none',
      subtasks: [],
      tags: [],
    });
    setNewTitle('');
    setQuickAddOpen(false);
  };

  const renderWidgetBody = (id: string, handleProps: Record<string, unknown>) => {
    const Handle = () => (
      <button
        type="button"
        {...handleProps}
        className="p-1 rounded-md text-muted hover:text-text hover:bg-surface-2 cursor-grab active:cursor-grabbing"
        title="Drag to rearrange"
      >
        <GripVertical className="w-4 h-4" />
      </button>
    );

    switch (id) {
      case 'stats':
        return (
          <div className="card p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-primary" /> Daily Snapshot
              </span>
              <Handle />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="card-subtle p-3">
                <p className="text-[11px] text-muted">Productivity</p>
                <p className="font-display text-2xl font-extrabold text-primary">{productivityScore}%</p>
              </div>
              <div className="card-subtle p-3">
                <p className="text-[11px] text-muted">Study Streak</p>
                <p className="font-display text-2xl font-extrabold text-warning flex items-center gap-1">
                  <Flame className="w-5 h-5" /> {data.streak}d
                </p>
              </div>
              <div className="card-subtle p-3">
                <p className="text-[11px] text-muted">Focus Today</p>
                <p className="font-display text-2xl font-extrabold text-accent">{todayFocusMins}m</p>
              </div>
              <div className="card-subtle p-3">
                <p className="text-[11px] text-muted">Tasks Done</p>
                <p className="font-display text-2xl font-extrabold text-success">{totalCompleted}</p>
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold">Level {lvl.level} · {lvl.title}</span>
                <span className="text-muted">{lvl.currentXp} / {lvl.nextLevelXp} XP</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-surface-2 overflow-hidden border border-border">
                <div
                  className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-500"
                  style={{ width: `${lvl.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        );

      case 'todayTasks':
        return (
          <div className="card p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-success" /> Tasks Due Today ({todayTasks.length})
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setQuickAddOpen(true)}
                  className="text-xs text-primary hover:underline font-semibold mr-1"
                >
                  + Add
                </button>
                <Handle />
              </div>
            </div>
            {todayTasks.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No tasks due today. Click + Add to plan one!</p>
            ) : (
              <div className="space-y-2">
                {todayTasks.slice(0, 5).map((t) => {
                  const overdue = isTaskOverdue(t.dueDate, t.dueTime, t.completed);
                  const soon = isTaskDueSoon(t.dueDate, t.dueTime, t.completed);
                  return (
                    <div
                      key={t.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition ${
                        overdue
                          ? 'border-danger/60 bg-danger/10'
                          : soon
                          ? 'border-warning/60 bg-warning/10 pulse-amber'
                          : 'border-border bg-surface-2'
                      }`}
                    >
                      <button onClick={() => toggleTaskComplete(t.id)} className="shrink-0">
                        {t.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-success" />
                        ) : (
                          <Circle className="w-4 h-4 text-muted hover:text-primary" />
                        )}
                      </button>
                      <button
                        onClick={() => setSelectedTask(t)}
                        className={`text-left flex-1 min-w-0 text-xs font-medium ${t.completed ? 'line-through text-muted' : ''}`}
                      >
                        <p className="truncate">{t.title}</p>
                        <p className="text-[10px] text-muted">{t.dueTime} · {t.priority}</p>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'deadlines':
        return (
          <div className="card p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-warning" /> Upcoming Deadlines
              </span>
              <Handle />
            </div>
            {upcomingDeadlines.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No pending assignments 🎉</p>
            ) : (
              <div className="space-y-2">
                {upcomingDeadlines.map((a) => {
                  const cd = formatCountdown(a.deadline);
                  return (
                    <button
                      key={a.id}
                      onClick={() => navigate(`/assignments?focus=${a.id}`)}
                      className="w-full text-left p-2.5 rounded-xl bg-surface-2 border border-border hover:border-primary transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold truncate">{a.title}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/15 text-primary shrink-0">
                          {a.priority}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-0.5 font-mono ${cd.overdue ? 'text-danger' : 'text-muted'}`}>
                        {cd.text}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'schedule':
        return (
          <div className="card p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-accent" /> Today’s Classes ({todayDay})
              </span>
              <Handle />
            </div>
            {todaySchedule.length === 0 ? (
              <p className="text-xs text-muted py-6 text-center">No classes scheduled today. Great day to catch up!</p>
            ) : (
              <div className="space-y-2">
                {todaySchedule.map((slot) => {
                  const sub = data.subjects.find((s) => s.id === slot.subjectId);
                  return (
                    <div key={slot.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-2 border border-border">
                      <span
                        className="w-1.5 h-9 rounded-full shrink-0"
                        style={{ backgroundColor: sub?.color ?? '#8b5cf6' }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate">{sub?.name ?? 'Class'}</p>
                        <p className="text-[11px] text-muted">{slot.room} · {slot.type}</p>
                      </div>
                      <span className="text-[11px] font-mono text-primary font-semibold shrink-0">
                        {slot.startTime}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );

      case 'weeklyProgress':
        return (
          <div className="card p-4 h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-primary" /> Weekly Progress Overview
              </span>
              <Handle />
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyChartData}>
                  <XAxis dataKey="day" stroke="var(--color-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="tasks" name="Tasks Done" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="focusHrs" name="Focus (hrs)" fill="var(--color-accent)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case 'quickNote':
        return (
          <div className="card p-4 h-full flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-muted flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-warning" /> Quick Note
              </span>
              <Handle />
            </div>
            <textarea
              value={data.quickNote}
              onChange={(e) => setQuickNote(e.target.value)}
              placeholder="Jot down quick thoughts, formulas, or reminders..."
              className="input-field flex-1 min-h-[120px] resize-none text-xs leading-relaxed"
            />
          </div>
        );

      case 'quote':
        return (
          <div className="card p-4 h-full flex flex-col justify-between bg-gradient-to-br from-primary/15 to-accent/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                <Quote className="w-3.5 h-3.5" /> Quote of the Day
              </span>
              <Handle />
            </div>
            <p className="font-display text-base font-bold leading-snug">“{quote.text}”</p>
            <p className="text-xs text-muted mt-2">— {quote.author}</p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            {getGreeting(user.name)}
          </h1>
          <p className="text-sm text-muted mt-0.5">{getTodayDisplay()}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SmartScheduleTrigger onClick={() => setSchedulerOpen(true)} />
          <button onClick={() => setCustomizeOpen(true)} className="btn-ghost text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
          </button>
          <button onClick={() => setQuickAddOpen(true)} className="btn-primary text-xs">
            <Plus className="w-4 h-4" /> Quick Task
          </button>
        </div>
      </div>

      {/* Empty state helper */}
      {data.subjects.length === 0 && data.tasks.length === 0 && (
        <div className="card p-4 border-dashed border-primary/50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-primary shrink-0" />
            <p className="text-sm">
              Want to see GoalPro packed with realistic college subjects, tasks, and charts right away?
            </p>
          </div>
          <button onClick={() => useStore.getState().loadDemoData()} className="btn-primary text-xs">
            Load Demo Data
          </button>
        </div>
      )}

      {/* Drag-and-drop Widgets Grid */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={visibleIds} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleIds.map((id) => (
              <div key={id} className={id === 'stats' || id === 'weeklyProgress' ? 'md:col-span-2' : ''}>
                <SortableWidget id={id}>
                  {(handleProps) => renderWidgetBody(id, handleProps)}
                </SortableWidget>
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Customize Modal */}
      <Modal open={customizeOpen} onClose={() => setCustomizeOpen(false)} title="Customize Dashboard">
        <p className="text-xs text-muted mb-3">
          Toggle widgets on/off. Drag the grip handle on any card to rearrange your layout — saved automatically.
        </p>
        <div className="space-y-2">
          {widgets.map((w) => (
            <label
              key={w.id}
              className="flex items-center justify-between p-3 rounded-xl bg-surface-2 border border-border cursor-pointer"
            >
              <span className="text-sm font-medium">{w.label}</span>
              <input
                type="checkbox"
                checked={w.visible}
                onChange={() => toggleWidget(w.id)}
                className="w-4 h-4 accent-primary"
              />
            </label>
          ))}
        </div>
      </Modal>

      {/* Quick Add Task Modal */}
      <Modal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} title="Quick Add Task">
        <form onSubmit={handleQuickAdd} className="space-y-3">
          <input
            required
            placeholder="Task title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="input-field"
          />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className="input-field" />
            <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select value={newPrio} onChange={(e) => setNewPrio(e.target.value as TaskPriority)} className="input-field">
              {(['Low', 'Medium', 'High', 'Urgent'] as TaskPriority[]).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select value={newCat} onChange={(e) => setNewCat(e.target.value as TaskCategory)} className="input-field">
              {(['Academics', 'Personal', 'Projects', 'College events', 'Other'] as TaskCategory[]).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setQuickAddOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Add Task</button>
          </div>
        </form>
      </Modal>

      {/* Task Detail Modal */}
      <Modal open={!!selectedTask} onClose={() => setSelectedTask(null)} title={selectedTask?.title ?? 'Task'}>
        {selectedTask && (
          <div className="space-y-3 text-sm">
            <p className="text-muted">{selectedTask.description || 'No description added.'}</p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="card-subtle p-2.5"><strong>Due:</strong> {selectedTask.dueDate} at {selectedTask.dueTime}</div>
              <div className="card-subtle p-2.5"><strong>Priority:</strong> {selectedTask.priority}</div>
              <div className="card-subtle p-2.5"><strong>Category:</strong> {selectedTask.category}</div>
              <div className="card-subtle p-2.5"><strong>Recurring:</strong> {selectedTask.recurring}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => {
                  toggleTaskComplete(selectedTask.id);
                  setSelectedTask(null);
                }}
                className="btn-primary text-xs"
              >
                {selectedTask.completed ? 'Mark Incomplete' : 'Mark Complete'}
              </button>
              <button onClick={() => navigate('/tasks')} className="btn-ghost text-xs">Open My Tasks</button>
            </div>
          </div>
        )}
      </Modal>

      <SmartSchedulerModal open={schedulerOpen} onClose={() => setSchedulerOpen(false)} />
    </div>
  );
}
