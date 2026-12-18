import { useMemo } from 'react';
import { CalendarPlus, Sparkles } from 'lucide-react';
import { Modal } from './ui/Modal';
import { useStore } from '../store/useStore';
import { generateSmartSchedule } from '../utils/scheduler';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function SmartSchedulerModal({ open, onClose }: Props) {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addCalendarBlocks = useStore((s) => s.addCalendarBlocks);

  const schedule = useMemo(() => {
    if (!data || !open) return [];
    return generateSmartSchedule(data.tasks, data.timetable, 5);
  }, [data, open]);

  const totalBlocks = schedule.reduce((acc, d) => acc + d.blocks.length, 0);

  const handleAccept = () => {
    const all = schedule.flatMap((d) => d.blocks);
    if (all.length) addCalendarBlocks(all);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Smart Schedule Generator" maxWidth="max-w-2xl">
      <p className="text-xs text-muted mb-4">
        Auto-distributed your pending tasks into free study slots across the next 5 days without overlapping your class timetable.
      </p>

      {totalBlocks === 0 ? (
        <div className="text-center py-8 text-sm text-muted">
          No pending tasks to schedule! Enjoy your free time.
        </div>
      ) : (
        <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
          {schedule.map((day) => (
            <div key={day.date} className="card-subtle p-3">
              <p className="text-sm font-bold mb-2">{day.label}</p>
              {day.blocks.length === 0 ? (
                <p className="text-xs text-muted">No tasks placed (buffer day).</p>
              ) : (
                <div className="space-y-1.5">
                  {day.blocks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2 bg-surface px-3 py-2 rounded-lg border border-border text-xs"
                    >
                      <span className="font-mono text-primary font-semibold shrink-0">
                        {b.startTime}–{b.endTime}
                      </span>
                      <span className="font-medium truncate flex-1">{b.title}</span>
                      <span className="px-2 py-0.5 rounded-full bg-surface-2 text-[10px] font-bold">
                        {b.priority}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="flex justify-end gap-2 mt-5 pt-3 border-t border-border">
        <button onClick={onClose} className="btn-ghost">Cancel</button>
        <button onClick={handleAccept} disabled={totalBlocks === 0} className="btn-primary">
          <CalendarPlus className="w-4 h-4" />
          Accept & Create {totalBlocks} Calendar Block(s)
        </button>
      </div>
    </Modal>
  );
}

export function SmartScheduleTrigger({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="btn-ghost text-xs">
      <Sparkles className="w-3.5 h-3.5 text-primary" />
      Smart Schedule
    </button>
  );
}
