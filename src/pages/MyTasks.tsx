import { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit2,
  Kanban,
  List,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { RecurringType, Subtask, Task, TaskCategory, TaskPriority, TaskStatus } from '../types';
import { getTodayISO, isTaskDueSoon, isTaskOverdue } from '../utils/date';
import { Modal } from '../components/ui/Modal';

const PRIO_BADGE: Record<TaskPriority, string> = {
  Low: 'bg-emerald-500/15 text-emerald-500',
  Medium: 'bg-blue-500/15 text-blue-500',
  High: 'bg-amber-500/15 text-amber-500',
  Urgent: 'bg-rose-500/15 text-rose-500',
};

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'done', label: 'Done' },
];

function KanbanCard({ task, onEdit }: { task: Task; onEdit: (t: Task) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined;
  const overdue = isTaskOverdue(task.dueDate, task.dueTime, task.completed);
  const soon = isTaskDueSoon(task.dueDate, task.dueTime, task.completed);

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`p-3 rounded-xl border cursor-grab active:cursor-grabbing bg-surface transition ${
        isDragging ? 'opacity-60 shadow-xl' : ''
      } ${overdue ? 'border-danger bg-danger/10' : soon ? 'border-warning pulse-amber' : 'border-border'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm font-semibold ${task.completed ? 'line-through text-muted' : ''}`}>{task.title}</p>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onEdit(task)}
          className="text-muted hover:text-primary p-0.5"
        >
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      </div>
      <p className="text-[11px] text-muted mt-1 line-clamp-2">{task.description}</p>
      <div className="flex flex-wrap items-center gap-1.5 mt-2">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIO_BADGE[task.priority]}`}>
          {task.priority}
        </span>
        <span className="text-[10px] text-muted">{task.dueDate}</span>
      </div>
    </div>
  );
}

function KanbanColumn({
  status,
  label,
  tasks,
  onEdit,
}: {
  status: TaskStatus;
  label: string;
  tasks: Task[];
  onEdit: (t: Task) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      className={`card p-3 min-h-[340px] transition ${isOver ? 'ring-2 ring-primary bg-primary/5' : ''}`}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <h3 className="text-sm font-bold">{label}</h3>
        <span className="text-xs px-2 py-0.5 rounded-full bg-surface-2 text-muted font-semibold">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2.5">
        {tasks.map((t) => (
          <KanbanCard key={t.id} task={t} onEdit={onEdit} />
        ))}
        {tasks.length === 0 && <p className="text-xs text-muted text-center py-8">Drop tasks here</p>}
      </div>
    </div>
  );
}

export function MyTasks() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addTask = useStore((s) => s.addTask);
  const updateTask = useStore((s) => s.updateTask);
  const deleteTask = useStore((s) => s.deleteTask);
  const toggleTaskComplete = useStore((s) => s.toggleTaskComplete);

  const [view, setView] = useState<'list' | 'kanban' | 'calendar'>('list');
  const [filterCat, setFilterCat] = useState<string>('All');
  const [filterPrio, setFilterPrio] = useState<string>('All');
  const [calMonth, setCalMonth] = useState(new Date());

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: getTodayISO(),
    dueTime: '18:00',
    priority: 'Medium' as TaskPriority,
    category: 'Academics' as TaskCategory,
    status: 'todo' as TaskStatus,
    recurring: 'none' as RecurringType,
    tagsText: '',
    subtasks: [] as Subtask[],
    newSubtask: '',
  });

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const filtered = useMemo(() => {
    if (!data) return [];
    return data.tasks.filter((t) => {
      if (filterCat !== 'All' && t.category !== filterCat) return false;
      if (filterPrio !== 'All' && t.priority !== filterPrio) return false;
      return true;
    });
  }, [data, filterCat, filterPrio]);

  if (!data) return null;

  const openCreate = () => {
    setEditing(null);
    setForm({
      title: '',
      description: '',
      dueDate: getTodayISO(),
      dueTime: '18:00',
      priority: 'Medium',
      category: 'Academics',
      status: 'todo',
      recurring: 'none',
      tagsText: '',
      subtasks: [],
      newSubtask: '',
    });
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditing(t);
    setForm({
      title: t.title,
      description: t.description,
      dueDate: t.dueDate,
      dueTime: t.dueTime,
      priority: t.priority,
      category: t.category,
      status: t.status,
      recurring: t.recurring,
      tagsText: t.tags.join(', '),
      subtasks: t.subtasks,
      newSubtask: '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const tags = form.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate,
      dueTime: form.dueTime,
      priority: form.priority,
      category: form.category,
      status: form.status,
      recurring: form.recurring,
      subtasks: form.subtasks,
      tags,
    };
    if (editing) {
      updateTask(editing.id, payload);
    } else {
      addTask(payload);
    }
    setModalOpen(false);
  };

  const handleKanbanDrop = (e: DragEndEvent) => {
    const taskId = String(e.active.id);
    const overCol = e.over?.id as TaskStatus | undefined;
    if (!overCol) return;
    const task = data.tasks.find((t) => t.id === taskId);
    if (!task || task.status === overCol) return;
    if (overCol === 'done' && !task.completed) {
      toggleTaskComplete(taskId);
    } else {
      updateTask(taskId, { status: overCol, completed: overCol === 'done' });
    }
  };

  const monthDays = eachDayOfInterval({
    start: startOfWeek(startOfMonth(calMonth)),
    end: endOfWeek(endOfMonth(calMonth)),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">My Tasks</h1>
          <p className="text-xs text-muted">
            {data.tasks.filter((t) => !t.completed).length} pending · {data.tasks.filter((t) => t.completed).length} completed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-surface-2 border border-border rounded-xl p-1">
            {[
              { id: 'list', label: 'List', icon: List },
              { id: 'kanban', label: 'Kanban', icon: Kanban },
              { id: 'calendar', label: 'Calendar', icon: Calendar },
            ].map((v) => {
              const Icon = v.icon;
              return (
                <button
                  key={v.id}
                  onClick={() => setView(v.id as 'list' | 'kanban' | 'calendar')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    view === v.id ? 'bg-primary text-white' : 'text-muted hover:text-text'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" /> {v.label}
                </button>
              );
            })}
          </div>
          <button onClick={openCreate} className="btn-primary text-xs">
            <Plus className="w-4 h-4" /> New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className="input-field w-auto text-xs py-1.5">
          {['All', 'Academics', 'Personal', 'Projects', 'College events', 'Other'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={filterPrio} onChange={(e) => setFilterPrio(e.target.value)} className="input-field w-auto text-xs py-1.5">
          {['All', 'Urgent', 'High', 'Medium', 'Low'].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      {/* LIST VIEW */}
      {view === 'list' && (
        <div className="space-y-2.5">
          {filtered.length === 0 ? (
            <div className="card p-10 text-center text-sm text-muted">No tasks match your filters.</div>
          ) : (
            filtered.map((t) => {
              const overdue = isTaskOverdue(t.dueDate, t.dueTime, t.completed);
              const soon = isTaskDueSoon(t.dueDate, t.dueTime, t.completed);
              const doneSubs = t.subtasks.filter((s) => s.completed).length;
              return (
                <div
                  key={t.id}
                  className={`card p-4 flex items-start gap-3 transition ${
                    overdue ? 'border-danger bg-danger/10' : soon ? 'border-warning bg-warning/10 pulse-amber' : ''
                  }`}
                >
                  <button onClick={() => toggleTaskComplete(t.id)} className="mt-0.5 shrink-0">
                    {t.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-success" />
                    ) : (
                      <Circle className="w-5 h-5 text-muted hover:text-primary" />
                    )}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className={`font-semibold text-sm ${t.completed ? 'line-through text-muted' : ''}`}>{t.title}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${PRIO_BADGE[t.priority]}`}>
                        {t.priority}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-2 text-muted">{t.category}</span>
                      {t.recurring !== 'none' && (
                        <span className="text-[10px] inline-flex items-center gap-1 text-accent">
                          <Repeat className="w-3 h-3" /> {t.recurring}
                        </span>
                      )}
                      {overdue && <span className="text-[10px] font-bold text-danger uppercase">Overdue</span>}
                      {!overdue && soon && <span className="text-[10px] font-bold text-warning uppercase">Due &lt; 24h</span>}
                    </div>
                    {t.description && <p className="text-xs text-muted mt-1">{t.description}</p>}
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-muted">
                      <span>Due: {t.dueDate} at {t.dueTime}</span>
                      {t.subtasks.length > 0 && <span>Subtasks: {doneSubs}/{t.subtasks.length}</span>}
                      {t.tags.map((tg) => (
                        <span key={tg} className="text-primary">#{tg}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-surface-2 text-muted hover:text-text">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteTask(t.id)} className="p-1.5 rounded-lg hover:bg-danger/10 text-muted hover:text-danger">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* KANBAN VIEW */}
      {view === 'kanban' && (
        <DndContext sensors={sensors} onDragEnd={handleKanbanDrop}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {COLUMNS.map((col) => (
              <KanbanColumn
                key={col.id}
                status={col.id}
                label={col.label}
                tasks={filtered.filter((t) => t.status === col.id)}
                onEdit={openEdit}
              />
            ))}
          </div>
        </DndContext>
      )}

      {/* CALENDAR VIEW */}
      {view === 'calendar' && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg">{format(calMonth, 'MMMM yyyy')}</h2>
            <div className="flex gap-1">
              <button onClick={() => setCalMonth(subMonths(calMonth, 1))} className="btn-ghost p-2">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setCalMonth(addMonths(calMonth, 1))} className="btn-ghost p-2">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {monthDays.map((day) => {
              const iso = format(day, 'yyyy-MM-dd');
              const dayTasks = filtered.filter((t) => t.dueDate === iso);
              const dayBlocks = data.calendarBlocks.filter((b) => b.date === iso);
              const isTodayCell = iso === getTodayISO();
              return (
                <div
                  key={iso}
                  className={`min-h-[84px] p-1.5 rounded-xl border text-xs ${
                    isTodayCell
                      ? 'border-primary bg-primary/10'
                      : isSameMonth(day, calMonth)
                      ? 'border-border bg-surface-2'
                      : 'border-border/40 opacity-45'
                  }`}
                >
                  <p className="font-bold text-[11px] mb-1">{format(day, 'd')}</p>
                  <div className="space-y-0.5">
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        onClick={() => openEdit(t)}
                        className="truncate text-[10px] px-1 py-0.5 rounded bg-primary/20 text-text cursor-pointer"
                      >
                        {t.title}
                      </div>
                    ))}
                    {dayBlocks.slice(0, 1).map((b) => (
                      <div
                        key={b.id}
                        className="truncate text-[10px] px-1 py-0.5 rounded bg-accent/25 text-accent"
                      >
                        {b.startTime} {b.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && <span className="text-[9px] text-muted">+{dayTasks.length - 2} more</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Task Editor Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSave} className="space-y-3">
          <input
            required
            placeholder="Task title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
          />
          <textarea
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field min-h-[70px]"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className="input-field"
            />
            <input
              type="time"
              value={form.dueTime}
              onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
              className="input-field"
            >
              {(['Low', 'Medium', 'High', 'Urgent'] as TaskPriority[]).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as TaskCategory })}
              className="input-field"
            >
              {(['Academics', 'Personal', 'Projects', 'College events', 'Other'] as TaskCategory[]).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
              className="input-field"
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
            <select
              value={form.recurring}
              onChange={(e) => setForm({ ...form, recurring: e.target.value as RecurringType })}
              className="input-field"
            >
              <option value="none">No Repeat</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <input
            placeholder="Tags (comma separated, e.g. dsa, exam)"
            value={form.tagsText}
            onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
            className="input-field"
          />

          {/* Subtasks */}
          <div className="card-subtle p-3 space-y-2">
            <p className="text-xs font-bold">Subtasks</p>
            {form.subtasks.map((st) => (
              <div key={st.id} className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={st.completed}
                  onChange={() =>
                    setForm({
                      ...form,
                      subtasks: form.subtasks.map((x) => (x.id === st.id ? { ...x, completed: !x.completed } : x)),
                    })
                  }
                />
                <span className={st.completed ? 'line-through text-muted flex-1' : 'flex-1'}>{st.title}</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, subtasks: form.subtasks.filter((x) => x.id !== st.id) })}
                  className="text-danger text-[11px]"
                >
                  Remove
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <input
                placeholder="Add subtask..."
                value={form.newSubtask}
                onChange={(e) => setForm({ ...form, newSubtask: e.target.value })}
                className="input-field py-1.5 text-xs"
              />
              <button
                type="button"
                className="btn-ghost text-xs py-1.5"
                onClick={() => {
                  if (!form.newSubtask.trim()) return;
                  setForm({
                    ...form,
                    subtasks: [
                      ...form.subtasks,
                      { id: `st_${Date.now()}`, title: form.newSubtask.trim(), completed: false },
                    ],
                    newSubtask: '',
                  });
                }}
              >
                Add
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">{editing ? 'Save Changes' : 'Create Task'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
