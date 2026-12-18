# GoalPro

A gamified student productivity web app built for a college competition — complete with a genuinely functional academic command center **and** a hilarious, modular 4-stage "ragebait" onboarding & troll layer.

> **100% Client-Side (No Backend):** All accounts, tasks, subjects, assignments, notes, habits, focus sessions, and themes persist in `localStorage` (keyed per user ID via Zustand `persist`). Uploaded reference files (max 2 MB) are stored as base64 in IndexedDB with `localStorage` fallback.

---

## Tech Stack
- **React 18 + Vite + TypeScript**
- **Tailwind CSS** (CSS variable themes: **Light = Beige & Brown**, **Dark = Purple & Blue**)
- **Zustand** (`persist` middleware, multi-user isolation)
- **Framer Motion** (sliding sidebar "pill glide" indicator, smooth modals & popups)
- **React Router DOM v6** (route guards)
- **@dnd-kit/core & @dnd-kit/sortable** (draggable Dashboard widgets & Kanban board)
- **Recharts** (analytics dashboard)
- **date-fns** & **lucide-react**
- **Browser Notification API** + in-app toast queue

---

## Setup & Running Locally

> Requires **Node.js 18+** and **npm**.

```bash
cd goalpro
npm install
npm run dev
```

Optional: copy `.env.example` to `.env` and add `VITE_GEMINI_API_KEY` to enable live Gemini AI replies in the floating assistant (automatically falls back to the local rule-based planner if unset or offline).

### Production Build
```bash
npm run build
npm run preview
```

### Verify All 20 Password Rules (1,260 Combinations)
```bash
node tests/verify-password-rules.mjs
```

---

## Proven Valid Password (Stage 1: The Password Gauntlet)

Our deterministic generator passes **all 1,260 combinations** of `(15 countries × 7 weekdays × 12 math questions)` with **0 failures** (verified by `tests/verify-password-rules.mjs`):

**Sample (for Country = `Peru`, Day = `Friday`, Math = `7 × 8 = 56`):**
```text
+!#peru#friday#Jynx#XX#CrrC#56#95#00000000#a#bc#######!+
```
- Length: **56** (`56 % 7 === 0`)
- Vowels: **5** (`e, u, i, a, a`)
- Digit sum: **`5+6+9+5+0 = 25`**
- Adjacent alpha pairs: **1** (`bc`)
- Roman numeral: **`XX`** (palindrome)
- Chemical element (case-sensitive): **`Cr`** (via `CrrC`, appears forward & backward)
- 8-bit binary: **`00000000`**
- First 3 chars **`+!#`** mirrored as **`#!+`** at the end (Rules 9, 11, 14 satisfied both forward & reversed)

---

## Demo Shortcuts (For Judges)

| Shortcut / Button | Where | Action |
|---|---|---|
| **Cheat (Dev)** button | Sign-Up Password Gauntlet (`npm run dev` only) | Autofills a provably valid 20-rule password for the current page load's Country, Day & Math question |
| **`Ctrl + Shift + R`** | Sign-Up page | Autofills profile fields + valid password |
| **`Ctrl + Shift + R`** | Inside the app | Skips **Stage 2 (Blackout)** → **Stage 3 (Gravity Fall)** → toggles **Stage 4 (Troll Effects)** |
| **Load Demo Data** | Dashboard banner / Settings | Seeds 4 CS subjects, weekly timetable, exams, syllabus, tasks (overdue + due soon), assignments (triggers **Panic Mode**!), notes, links, focus history & habit heatmap |
| **`Ctrl + K`** | Anywhere inside the app | Opens Global Search (tasks, notes, assignments) |
| **Ragebait Mode toggle** | Settings | Master on/off switch + individual toggles for every Stage 4 effect |
| **Replay Blackout & Gravity Fall** | Settings | Re-runs Stage 2 & Stage 3 on demand |
| **Open Fake Download Page** | Settings | Opens "You downloaded absolutely nothing" with the tiny corner download button |

---

## Core Features

1. **Dashboard**: Time-of-day greeting, date/weekday, drag-and-drop rearrangeable widgets (`dnd-kit`), Customize show/hide panel (saved), Daily Productivity Score, Streak, XP/Level bar, Quick-Add Task, Task Detail modal, Today's Classes, Upcoming Deadlines (click opens assignment), Weekly Progress chart, Quick Note box, Daily Quote, Smart Schedule button.
2. **My Tasks**: Full CRUD with priority, category, recurring (daily/weekly/monthly), subtasks, tags; **List / Kanban (drag & drop) / Calendar** views; overdue red highlight & due-within-24h amber pulse.
3. **Academic Planner**: Subjects & teachers, weekly lecture/lab timetable, upcoming exams, syllabus chapter checklists & progress bars, per-lecture attendance marking, and interactive **Attendance Calculator** (editable target default 75%, exact classes required to recover or safely skip).
4. **Assignments & Projects**: Live ticking countdown (`d/h/m/s`), status, team members, milestone checklists, estimated hours, reference file upload (IndexedDB/localStorage, 2 MB cap).
5. **Focus Room**: Custom Pomodoro timer (focus/short/long), auto-switch, long break every 4 sessions, subject tracking, session history, XP rewards, achievements & streak.
6. **Notes & Resources**: Markdown-friendly notes with preview, subject folders, tags, search, pin, file uploads, saved external links, plus Dashboard quick note.
7. **Habit Tracker**: Daily/weekly habits with presets, streaks, 7-day interactive grid, and a 10-week completion heatmap.
8. **Analytics**: Recharts visualizations (tasks/week, study hours/subject, assignment breakdown pie, daily productivity trend, habit completion %) + weekly/monthly summary cards.
9. **Settings**: Profile edit, Light (Beige/Brown) & Dark (Purple/Blue) theme toggle, notifications & browser permission, attendance target, Load Demo Data, Reset Data, Ragebait Mode controls.
10. **Gamification**: Priority-weighted XP, levels with animated **confetti level-up modal**, achievements with unlock toasts, streaks.
11. **AI Assistant**: Floating chat widget analyzing real user data (tasks, deadlines, attendance, streak) with optional Gemini API upgrade.
12. **Panic Mode**: Automatically activates a red, shaking-alarm banner when 3+ assignments/urgent deadlines are due within 48 hours, sorted by priority & deadline with time estimates (dismissible).
13. **Smart Schedule Generator**: Auto-slots pending tasks into conflict-free study windows around your class timetable and saves them as Calendar blocks.
14. **Notifications**: 24h/2h deadline alerts, overdue warnings, in-app toasts & browser Notification API.

---

## Ragebait Stages

- **Stage 1 — The Password Gauntlet**: 20 progressively revealed rules, red/green live checklist, Passed/Failed/Attempts counters, 25% Backspace confirmation modal, fake "Password accepted! 🎉" → "Just kidding" popup, elapsed-time sarcastic toasts every 20–40s, runaway "Yes" button (gives up after 9 chases), and a 15-second loading bar stuck at 99%.
- **Stage 2 — Blackout / Flashlight**: Entire app hidden behind a circular cursor spotlight until you find and click the glowing lamp icon.
- **Stage 3 — Gravity Fall**: First click inside the main app collapses cards, headings, and buttons off-screen with random rotation, then shows a white screen with "Try Again" (runs once per account).
- **Stage 4 — Ongoing Troll Effects** (individually toggleable in Settings): Inverted horizontal scroll, Venom cursor-reactive tilt, controversial popup pile-ups on sidebar clicks (Unpopular Opinions, Rankings, Hot Takes, Disagreeing Comments, Rate My Opinion, Rigged Polls), Fake Download page, every-5th-click sarcastic toast, random loading cursor, and corner Patience Meter (with a zero-patience screen & Restore button).

---

## Suggested 3-Minute Competition Demo Script

1. Open `/auth` → type a password to show progressive rules & counters → click **Cheat (Dev)** (or press `Ctrl+Shift+R`) to pass all 20 rules.
2. Click **Create Account** → chase the runaway **Yes** button → watch the **99% fake loading bar** (or click *Skip loading*).
3. Sweep the **flashlight** in Stage 2 and click the glowing **Lamp**.
4. Click anywhere on the Dashboard to trigger **Stage 3: Gravity Fall** → click **Try Again**.
5. Open **Settings → Load Demo Data** → switch back to **Dashboard** to show the **Panic Mode** alarm banner, drag-and-drop widgets, **Smart Schedule**, and **AI Assistant**.
6. Tour **My Tasks** (Kanban drag), **Academic Planner** (Attendance Calculator), **Focus Room**, **Habit Tracker** (heatmap), and **Analytics**.
7. Toggle **Light (Beige/Brown)** vs **Dark (Purple/Blue)** theme and trigger **Fake Download** / **Ragebait Mode** toggles in Settings.
