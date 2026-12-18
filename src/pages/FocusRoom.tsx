import { useEffect, useRef, useState } from 'react';
import { Award, Flame, Pause, Play, RotateCcw } from 'lucide-react';
import { useStore } from '../store/useStore';
import { getTodayISO } from '../utils/date';

type Mode = 'focus' | 'short' | 'long';

export function FocusRoom() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const logFocusSession = useStore((s) => s.logFocusSession);
  const updateFocusConfig = useStore((s) => s.updateFocusConfig);

  const focusCfg = data?.focusConfig ?? { focus: 25, short: 5, long: 15 };
  const [mode, setMode] = useState<Mode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(focusCfg.focus * 60);
  const [running, setRunning] = useState(false);
  const [subjectId, setSubjectId] = useState(data?.subjects[0]?.id ?? '');
  const [completedCount, setCompletedCount] = useState(0);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) setSecondsLeft(focusCfg[mode] * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, focusCfg.focus, focusCfg.short, focusCfg.long]);

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Session finished!
          setRunning(false);
          logFocusSession({
            subjectId: subjectId || data?.subjects[0]?.id || 'general',
            durationMinutes: focusCfg[mode],
            mode,
          });
          if (mode === 'focus') {
            const nextCount = completedCount + 1;
            setCompletedCount(nextCount);
            const nextMode: Mode = nextCount % 4 === 0 ? 'long' : 'short';
            setMode(nextMode);
            return focusCfg[nextMode] * 60;
          } else {
            setMode('focus');
            return focusCfg.focus * 60;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, mode, focusCfg, subjectId, completedCount, logFocusSession, data?.subjects]);

  if (!data) return null;

  const totalSec = focusCfg[mode] * 60;
  const progress = Math.max(0, Math.min(100, ((totalSec - secondsLeft) / totalSec) * 100));
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const todayFocusMins = data.focusSessions
    .filter((s) => s.mode === 'focus' && s.completedAt.startsWith(getTodayISO()))
    .reduce((a, b) => a + b.durationMinutes, 0);

  const bySubject = data.subjects.map((sub) => ({
    sub,
    mins: data.focusSessions
      .filter((s) => s.mode === 'focus' && s.subjectId === sub.id)
      .reduce((a, b) => a + b.durationMinutes, 0),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Focus Room</h1>
          <p className="text-xs text-muted">Pomodoro timer with XP rewards, auto-switching & subject tracking.</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="card-subtle px-3 py-1.5 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-warning" /> {data.streak}-day streak
          </span>
          <span className="card-subtle px-3 py-1.5 text-primary">Today: {todayFocusMins} min</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Timer Card */}
        <div className="lg:col-span-2 card p-6 flex flex-col items-center justify-center space-y-5">
          <div className="flex gap-2 bg-surface-2 p-1 rounded-xl border border-border">
            {([
              { id: 'focus', label: 'Focus' },
              { id: 'short', label: 'Short Break' },
              { id: 'long', label: 'Long Break' },
            ] as const).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setRunning(false);
                  setMode(m.id);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
                  mode === m.id ? 'bg-primary text-white' : 'text-muted hover:text-text'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Circular Progress Ring */}
          <div className="relative w-56 h-56 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-surface-2)" strokeWidth="8" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={mode === 'focus' ? 'var(--color-primary)' : 'var(--color-success)'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - progress / 100)}
                style={{ transition: 'stroke-dashoffset 0.4s ease' }}
              />
            </svg>
            <div className="absolute text-center">
              <p className="font-mono text-5xl font-extrabold tracking-tight">{mm}:{ss}</p>
              <p className="text-xs text-muted uppercase mt-1 font-semibold">
                {mode === 'focus' ? `Session #${completedCount + 1}` : mode === 'short' ? 'Short Break' : 'Long Break'}
              </p>
            </div>
          </div>

          {/* Subject picker */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="input-field w-auto text-xs"
            >
              <option value="">General Study</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <button onClick={() => setRunning((r) => !r)} className="btn-primary px-6">
              {running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> {secondsLeft < totalSec ? 'Resume' : 'Start'}</>}
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setSecondsLeft(focusCfg[mode] * 60);
              }}
              className="btn-ghost"
            >
              <RotateCcw className="w-4 h-4" /> Reset
            </button>
          </div>

          {/* Custom durations */}
          <div className="grid grid-cols-3 gap-3 w-full max-w-md pt-3 border-t border-border text-xs">
            {(['focus', 'short', 'long'] as const).map((k) => (
              <label key={k} className="text-center">
                <span className="text-muted capitalize block mb-1">{k} (min)</span>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={focusCfg[k]}
                  onChange={(e) => updateFocusConfig({ ...focusCfg, [k]: Math.max(1, Number(e.target.value) || 1) })}
                  className="input-field text-center py-1"
                />
              </label>
            ))}
          </div>

          <button
            onClick={() =>
              logFocusSession({
                subjectId: subjectId || data.subjects[0]?.id || 'general',
                durationMinutes: focusCfg.focus,
                mode: 'focus',
              })
            }
            className="text-[11px] text-muted hover:text-primary underline"
          >
            + Log a completed {focusCfg.focus}-min session manually (demo shortcut)
          </button>
        </div>

        {/* Right column: Subject time + Achievements + History */}
        <div className="space-y-4">
          <div className="card p-4 space-y-2.5">
            <h3 className="font-bold text-sm">Subject-wise Study Time</h3>
            {bySubject.length === 0 ? (
              <p className="text-xs text-muted">Add subjects to see study breakdown.</p>
            ) : (
              bySubject.map(({ sub, mins }) => (
                <div key={sub.id} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sub.color }} />
                    <span className="truncate">{sub.code}</span>
                  </span>
                  <span className="font-mono font-semibold">{mins}m</span>
                </div>
              ))
            )}
          </div>

          <div className="card p-4 space-y-2.5">
            <h3 className="font-bold text-sm flex items-center gap-1.5">
              <Award className="w-4 h-4 text-warning" /> Achievements
            </h3>
            <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
              {data.achievements.map((a) => (
                <div
                  key={a.id}
                  className={`p-2 rounded-xl border text-xs flex items-center gap-2.5 ${
                    a.unlockedAt ? 'border-success/40 bg-success/10' : 'border-border bg-surface-2 opacity-60'
                  }`}
                >
                  <span className="text-lg">{a.icon}</span>
                  <div className="min-w-0">
                    <p className="font-bold truncate">{a.title}</p>
                    <p className="text-[10px] text-muted">{a.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-4 space-y-2">
            <h3 className="font-bold text-sm">Recent Sessions</h3>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {data.focusSessions.slice(0, 6).map((s) => {
                const sub = data.subjects.find((x) => x.id === s.subjectId);
                return (
                  <div key={s.id} className="flex justify-between text-xs bg-surface-2 px-2.5 py-1.5 rounded-lg">
                    <span className="truncate">{sub?.code ?? 'General'} · {s.mode}</span>
                    <span className="font-mono text-primary shrink-0">{s.durationMinutes}m (+{s.xpEarned} XP)</span>
                  </div>
                );
              })}
              {data.focusSessions.length === 0 && <p className="text-xs text-muted">No sessions logged yet.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
