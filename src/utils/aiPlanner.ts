import { UserData } from '../types';
import { getTodayISO, hoursUntil, isTaskOverdue } from './date';

function buildLocalResponse(prompt: string, data: UserData): string {
  const q = prompt.toLowerCase();
  const today = getTodayISO();
  const pending = data.tasks.filter((t) => !t.completed);
  const overdue = pending.filter((t) => isTaskOverdue(t.dueDate, t.dueTime, false));
  const dueToday = pending.filter((t) => t.dueDate === today);
  const activeAssign = data.assignments.filter(
    (a) => a.status !== 'Completed' && a.status !== 'Submitted'
  );
  const urgentAssign = activeAssign
    .slice()
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

  if (q.includes('attendance') || q.includes('skip') || q.includes('bunk')) {
    if (!data.subjects.length) return 'Add your subjects in Academic Planner and I will calculate your attendance safety margin!';
    const lines = data.subjects.map((s) => {
      const pct = s.conducted ? (s.attended / s.conducted) * 100 : 100;
      const target = data.attendanceTarget / 100;
      if (pct < data.attendanceTarget) {
        const need = Math.ceil((target * s.conducted - s.attended) / (1 - target));
        return `• **${s.code}** (${pct.toFixed(1)}%): Attend next **${Math.max(1, need)}** classes straight.`;
      }
      const skip = Math.floor((s.attended - target * s.conducted) / target);
      return `• **${s.code}** (${pct.toFixed(1)}%): Safe to skip **${Math.max(0, skip)}** class(es).`;
    });
    return `Here’s your attendance briefing (target ${data.attendanceTarget}%):\n${lines.join('\n')}`;
  }

  if (q.includes('deadline') || q.includes('assignment') || q.includes('panic')) {
    if (!urgentAssign.length) return 'No active assignments! Enjoy the rare calm or get ahead on your syllabus.';
    const soon = urgentAssign.slice(0, 4).map((a) => {
      const hrs = Math.max(0, Math.round(hoursUntil(a.deadline)));
      const est = a.estimatedHours ?? 2;
      return `• **${a.title}** (${a.priority}) — due in ~${hrs}h, est. ${est}h [${a.status}]`;
    });
    const tip =
      urgentAssign.filter((a) => hoursUntil(a.deadline) <= 48).length >= 3
        ? '\n\n⚠️ You are in **Panic Mode** territory! Tackle the shortest high-priority item first to knock down momentum fast.'
        : '\n\nStart with the earliest deadline in a 45-minute Focus Room block.';
    return `Active deadline triage:\n${soon.join('\n')}${tip}`;
  }

  if (q.includes('week') || q.includes('plan')) {
    const days = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5'];
    const sorted = pending
      .slice()
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    const plan = days
      .map((d, idx) => {
        const chunk = sorted.slice(idx * 2, idx * 2 + 2);
        return chunk.length
          ? `• **${d}:** ${chunk.map((t) => `${t.title} (${t.priority})`).join(', ')}`
          : `• **${d}:** Buffer / revision & habit consistency`;
      })
      .join('\n');
    return `Here’s a balanced 5-day game plan based on your ${pending.length} pending tasks:\n${plan}\n\nTip: Click **Smart Schedule** on your Dashboard to slot these around your classes automatically!`;
  }

  if (q.includes('streak') || q.includes('xp') || q.includes('habit')) {
    return `You’re currently at **${data.xp} XP** with a **${data.streak}-day study streak**! Complete one Urgent task (+70 XP) or a 25-min Focus session (+50 XP) today to keep the momentum rolling.`;
  }

  // Default: "what should I do today?"
  const top: string[] = [];
  if (overdue.length) top.push(`🚨 Clear **${overdue.length} overdue** task(s): ${overdue.slice(0, 2).map((t) => t.title).join(', ')}`);
  if (dueToday.length) top.push(`📌 Finish today: ${dueToday.slice(0, 3).map((t) => `${t.title} (${t.dueTime})`).join(', ')}`);
  if (urgentAssign.length) {
    const first = urgentAssign[0];
    top.push(`📝 Next assignment: **${first.title}** (due in ~${Math.max(0, Math.round(hoursUntil(first.deadline)))}h)`);
  }
  if (!top.length) {
    return `You have ${pending.length} pending tasks and zero overdue fires! Pick a Focus Room session or revise your lowest-progress syllabus chapter.`;
  }
  return `Here’s your priority attack plan for today:\n${top.map((l) => `• ${l}`).join('\n')}\n\nTry a **25/5 Pomodoro** on the very first item right now!`;
}

export async function askGoalProAI(prompt: string, data: UserData): Promise<{ text: string; source: 'gemini' | 'local' }> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (apiKey && apiKey.trim().length > 5) {
    try {
      const summary = {
        pendingTasks: data.tasks.filter((t) => !t.completed).slice(0, 8).map((t) => ({
          title: t.title,
          due: t.dueDate,
          priority: t.priority,
        })),
        activeAssignments: data.assignments
          .filter((a) => a.status !== 'Submitted' && a.status !== 'Completed')
          .slice(0, 5)
          .map((a) => ({ title: a.title, deadline: a.deadline, priority: a.priority, status: a.status })),
        streak: data.streak,
        xp: data.xp,
        attendanceTarget: data.attendanceTarget,
      };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `You are GoalPro AI, a concise, encouraging student productivity coach. User data: ${JSON.stringify(
                      summary
                    )}. User asks: "${prompt}". Give a short, actionable reply with bullets.`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text, source: 'gemini' };
      }
    } catch {
      // Fall back gracefully to local rule-based planner
    }
  }
  return { text: buildLocalResponse(prompt, data), source: 'local' };
}
