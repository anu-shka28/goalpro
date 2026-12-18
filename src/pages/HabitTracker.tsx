import { useState } from 'react';
import { format, subDays } from 'date-fns';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { HABIT_PRESETS } from '../utils/constants';
import { getTodayISO } from '../utils/date';
import { getHabitStreak } from '../utils/gamification';
import { Modal } from '../components/ui/Modal';

export function HabitTracker() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addHabit = useStore((s) => s.addHabit);
  const deleteHabit = useStore((s) => s.deleteHabit);
  const toggleHabitDate = useStore((s) => s.toggleHabitDate);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<'daily' | 'weekly'>('daily');
  const [color, setColor] = useState('#8b5cf6');

  if (!data) return null;

  const today = getTodayISO();
  const last7 = Array.from({ length: 7 }, (_, i) => format(subDays(new Date(), 6 - i), 'yyyy-MM-dd'));
  const heatmapDays = Array.from({ length: 70 }, (_, i) => format(subDays(new Date(), 69 - i), 'yyyy-MM-dd'));

  const getHeatCount = (iso: string) =>
    data.habits.filter((h) => h.completedDates.includes(iso)).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Habit Tracker</h1>
          <p className="text-xs text-muted">Build unstoppable daily & weekly habits with streaks and a visual heatmap.</p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary text-xs">
          <Plus className="w-4 h-4" /> New Habit
        </button>
      </div>

      {/* Habits list */}
      <div className="space-y-3">
        {data.habits.map((h) => {
          const doneToday = h.completedDates.includes(today);
          const streak = getHabitStreak(h.completedDates);
          const weekDone = last7.filter((d) => h.completedDates.includes(d)).length;
          return (
            <div key={h.id} className="card p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-[200px]">
                <button
                  onClick={() => toggleHabitDate(h.id, today)}
                  className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center transition ${
                    doneToday ? 'text-white border-transparent' : 'border-border hover:border-primary text-transparent'
                  }`}
                  style={{ backgroundColor: doneToday ? h.color : 'transparent' }}
                >
                  <Check className="w-5 h-5" />
                </button>
                <div>
                  <p className="font-bold text-sm">{h.title}</p>
                  <div className="flex items-center gap-3 text-[11px] text-muted mt-0.5">
                    <span className="capitalize">{h.frequency}</span>
                    <span className="inline-flex items-center gap-1 text-warning font-semibold">
                      <Flame className="w-3 h-3" /> {streak}d streak
                    </span>
                    <span>{weekDone}/7 this week</span>
                  </div>
                </div>
              </div>

              {/* 7-day dots */}
              <div className="flex items-center gap-1.5">
                {last7.map((d) => {
                  const checked = h.completedDates.includes(d);
                  return (
                    <button
                      key={d}
                      onClick={() => toggleHabitDate(h.id, d)}
                      title={d}
                      className="flex flex-col items-center gap-1"
                    >
                      <span className="text-[9px] text-muted">{format(new Date(`${d}T00:00:00`), 'EEE').slice(0, 1)}</span>
                      <span
                        className="w-7 h-7 rounded-lg border border-border flex items-center justify-center text-[10px] font-bold transition"
                        style={{
                          backgroundColor: checked ? h.color : 'var(--color-surface-2)',
                          color: checked ? '#fff' : 'var(--color-muted)',
                        }}
                      >
                        {checked ? '✓' : ''}
                      </span>
                    </button>
                  );
                })}
                <button
                  onClick={() => deleteHabit(h.id)}
                  className="ml-2 p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Heatmap Calendar */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm">10-Week Completion Heatmap</h2>
          <span className="text-xs text-muted">Less → More</span>
        </div>
        <div className="grid grid-cols-10 sm:grid-cols-[repeat(14,minmax(0,1fr))] gap-1.5">
          {heatmapDays.map((iso) => {
            const count = getHeatCount(iso);
            const ratio = data.habits.length ? count / data.habits.length : 0;
            const bg =
              ratio === 0
                ? 'var(--color-surface-2)'
                : ratio < 0.35
                ? 'color-mix(in srgb, var(--color-primary) 30%, transparent)'
                : ratio < 0.7
                ? 'color-mix(in srgb, var(--color-primary) 65%, transparent)'
                : 'var(--color-primary)';
            return (
              <div
                key={iso}
                title={`${iso}: ${count}/${data.habits.length} habits`}
                className="aspect-square rounded-md border border-border/50 transition hover:scale-110"
                style={{ backgroundColor: bg }}
              />
            );
          })}
        </div>
      </div>

      {/* Add Habit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Habit">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold text-muted mb-2">Quick Presets</p>
            <div className="flex flex-wrap gap-1.5">
              {HABIT_PRESETS.map((p) => (
                <button
                  key={p.title}
                  type="button"
                  onClick={() => {
                    setTitle(p.title);
                    setColor(p.color);
                  }}
                  className="text-xs px-2.5 py-1 rounded-full bg-surface-2 border border-border hover:border-primary"
                >
                  {p.title}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) return;
              addHabit({ title: title.trim(), frequency, color });
              setTitle('');
              setModalOpen(false);
            }}
            className="space-y-3"
          >
            <input required placeholder="Habit name" value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" />
            <div className="grid grid-cols-2 gap-3">
              <select value={frequency} onChange={(e) => setFrequency(e.target.value as 'daily' | 'weekly')} className="input-field">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="input-field h-10 p-1" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">Cancel</button>
              <button type="submit" className="btn-primary">Add Habit</button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
