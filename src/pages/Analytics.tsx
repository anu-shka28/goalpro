import { useMemo } from 'react';
import { format, subDays } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../store/useStore';

export function Analytics() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));

  const charts = useMemo(() => {
    if (!data) return null;

    // 1. Tasks completed per week (last 4 weeks)
    const weeklyTasks = [3, 2, 1, 0].map((w) => {
      const start = subDays(new Date(), w * 7 + 6);
      const end = subDays(new Date(), w * 7);
      const count = data.tasks.filter((t) => {
        if (!t.completedAt) return false;
        const dt = new Date(t.completedAt);
        return dt >= start && dt <= end;
      }).length;
      return { week: w === 0 ? 'This Wk' : `${w}w ago`, completed: count };
    });

    // 2. Study hours per subject
    const subjectStudy = data.subjects.map((s) => ({
      name: s.code,
      hours: Number(
        (
          data.focusSessions
            .filter((fs) => fs.mode === 'focus' && fs.subjectId === s.id)
            .reduce((a, b) => a + b.durationMinutes, 0) / 60
        ).toFixed(2)
      ),
      color: s.color,
    }));

    // 3. Assignment status pie
    const statuses = ['Not Started', 'In Progress', 'Completed', 'Submitted'] as const;
    const assignPie = statuses.map((st, idx) => ({
      name: st,
      value: data.assignments.filter((a) => a.status === st).length,
      color: ['#f43f5e', '#f59e0b', '#3b82f6', '#10b981'][idx],
    }));
    const assignDone = data.assignments.filter((a) => a.status === 'Completed' || a.status === 'Submitted').length;
    const assignRate = data.assignments.length ? Math.round((assignDone / data.assignments.length) * 100) : 0;

    // 4. Daily productivity trend (last 7 days)
    const dailyTrend = Array.from({ length: 7 }, (_, i) => {
      const dt = subDays(new Date(), 6 - i);
      const iso = format(dt, 'yyyy-MM-dd');
      const tDone = data.tasks.filter((t) => t.completedAt?.startsWith(iso)).length;
      const hDone = data.habits.filter((h) => h.completedDates.includes(iso)).length;
      const fMins = data.focusSessions
        .filter((f) => f.mode === 'focus' && f.completedAt.startsWith(iso))
        .reduce((a, b) => a + b.durationMinutes, 0);
      const score = Math.min(100, tDone * 20 + hDone * 12 + Math.round(fMins * 0.6));
      return { day: format(dt, 'EEE'), score };
    });

    // 5. Habit completion %
    const last30 = Array.from({ length: 30 }, (_, i) => format(subDays(new Date(), i), 'yyyy-MM-dd'));
    const habitRates = data.habits.map((h) => ({
      name: h.title.slice(0, 14),
      rate: Math.round((last30.filter((d) => h.completedDates.includes(d)).length / 30) * 100),
      color: h.color,
    }));

    const totalFocusHours = (
      data.focusSessions.filter((f) => f.mode === 'focus').reduce((a, b) => a + b.durationMinutes, 0) / 60
    ).toFixed(1);

    const avgHabitPct = habitRates.length
      ? Math.round(habitRates.reduce((a, b) => a + b.rate, 0) / habitRates.length)
      : 0;

    return { weeklyTasks, subjectStudy, assignPie, assignRate, dailyTrend, habitRates, totalFocusHours, avgHabitPct };
  }, [data]);

  if (!data || !charts) return null;

  const tooltipStyle = {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '10px',
    fontSize: '12px',
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Analytics & Reports</h1>
        <p className="text-xs text-muted">Track your velocity, study hours, assignments, and habit consistency.</p>
      </div>

      {/* Weekly & Monthly Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-xs text-muted">Weekly Tasks Done</p>
          <p className="font-display text-2xl font-extrabold text-primary mt-1">
            {charts.weeklyTasks[3]?.completed ?? 0}
          </p>
          <p className="text-[11px] text-muted mt-1">Past 7 days</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Total Focus Time</p>
          <p className="font-display text-2xl font-extrabold text-accent mt-1">{charts.totalFocusHours}h</p>
          <p className="text-[11px] text-muted mt-1">{data.focusSessions.length} sessions</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Assignment Rate</p>
          <p className="font-display text-2xl font-extrabold text-success mt-1">{charts.assignRate}%</p>
          <p className="text-[11px] text-muted mt-1">{data.assignments.length} total</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Monthly Habit Avg</p>
          <p className="font-display text-2xl font-extrabold text-warning mt-1">{charts.avgHabitPct}%</p>
          <p className="text-[11px] text-muted mt-1">Last 30 days</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tasks per week */}
        <div className="card p-4">
          <h3 className="font-bold text-sm mb-3">Tasks Completed per Week</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklyTasks}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="week" stroke="var(--color-muted)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="var(--color-muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="completed" fill="var(--color-primary)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Study hours per subject */}
        <div className="card p-4">
          <h3 className="font-bold text-sm mb-3">Study Hours per Subject</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.subjectStudy}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" stroke="var(--color-muted)" fontSize={11} />
                <YAxis stroke="var(--color-muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                  {charts.subjectStudy.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Daily Productivity Trend */}
        <div className="card p-4">
          <h3 className="font-bold text-sm mb-3">Daily Productivity Trend (7 Days)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.dailyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="day" stroke="var(--color-muted)" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="var(--color-muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="score" stroke="var(--color-accent)" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Assignment Completion Rate Pie */}
        <div className="card p-4">
          <h3 className="font-bold text-sm mb-3">Assignment Status Breakdown</h3>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.assignPie} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {charts.assignPie.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1.5 pr-4 text-xs shrink-0">
              {charts.assignPie.map((e) => (
                <div key={e.name} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: e.color }} />
                  <span className="text-muted">{e.name}:</span>
                  <span className="font-bold">{e.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Habit Completion % */}
        <div className="card p-4 lg:col-span-2">
          <h3 className="font-bold text-sm mb-3">Habit Completion % (Last 30 Days)</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.habitRates} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" domain={[0, 100]} stroke="var(--color-muted)" fontSize={11} />
                <YAxis type="category" dataKey="name" width={110} stroke="var(--color-muted)" fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="rate" radius={[0, 6, 6, 0]}>
                  {charts.habitRates.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
