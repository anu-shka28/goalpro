import { Achievement, DashboardWidgetConfig, DayOfWeek } from '../types';

export const MOTIVATIONAL_QUOTES: { text: string; author: string }[] = [
  { text: 'Small daily improvements over time lead to stunning results.', author: 'Robin Sharma' },
  { text: 'Discipline is choosing between what you want now and what you want most.', author: 'Abraham Lincoln' },
  { text: 'Focus on being productive instead of busy.', author: 'Tim Ferriss' },
  { text: 'You do not rise to the level of your goals. You fall to the level of your systems.', author: 'James Clear' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'It always seems impossible until it is done.', author: 'Nelson Mandela' },
  { text: 'Start where you are. Use what you have. Do what you can.', author: 'Arthur Ashe' },
  { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
  { text: 'Dream big, start small, act now.', author: 'Robin Sharma' },
  { text: 'Don’t watch the clock; do what it does. Keep going.', author: 'Sam Levenson' },
  { text: 'Amateurs sit and wait for inspiration; the rest of us just get up and go to work.', author: 'Stephen King' },
  { text: 'Work hard in silence; let your GPA make the noise.', author: 'Unknown' },
  { text: 'A little progress each day adds up to big results.', author: 'Satya Nani' },
  { text: 'Action is the foundational key to all success.', author: 'Pablo Picasso' },
  { text: 'Future you is watching right now—make them proud.', author: 'GoalPro' },
  { text: 'Quality is not an act, it is a habit.', author: 'Aristotle' },
  { text: 'Push yourself, because no one else is going to do it for you.', author: 'Unknown' },
  { text: 'Great things are done by a series of small things brought together.', author: 'Vincent van Gogh' },
  { text: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
  { text: 'Study while others are sleeping; prepare while others are daydreaming.', author: 'William A. Ward' },
  { text: 'Your only limit is your mind.', author: 'Unknown' },
  { text: 'Do something today that your future self will thank you for.', author: 'Sean Patrick Flanery' },
  { text: 'One hour of focused study beats four hours of scrolling.', author: 'GoalPro' },
  { text: 'Consistency compounds faster than talent.', author: 'GoalPro' },
];

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const DEFAULT_WIDGETS: DashboardWidgetConfig[] = [
  { id: 'stats', label: 'Daily Score, Streak & XP', visible: true },
  { id: 'todayTasks', label: 'Tasks Due Today', visible: true },
  { id: 'deadlines', label: 'Upcoming Deadlines', visible: true },
  { id: 'schedule', label: "Today's Class Schedule", visible: true },
  { id: 'weeklyProgress', label: 'Weekly Progress Overview', visible: true },
  { id: 'quickNote', label: 'Quick Note Box', visible: true },
  { id: 'quote', label: 'Daily Motivation Quote', visible: true },
];

export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_session', title: 'First Session', description: 'Complete your first Focus Room session.', icon: '⏱️' },
  { id: 'streak_5', title: '5-Day Streak', description: 'Maintain a 5-day study streak.', icon: '🔥' },
  { id: 'hours_10', title: '10 Hours Focused', description: 'Log 10+ total focus hours.', icon: '🧠' },
  { id: 'task_10', title: 'Task Crusher', description: 'Complete 10 tasks.', icon: '✅' },
  { id: 'assign_3', title: 'Deadline Defender', description: 'Submit or complete 3 assignments.', icon: '🛡️' },
  { id: 'habit_hero', title: 'Habit Hero', description: 'Hit a 7-day streak on any habit.', icon: '🌱' },
  { id: 'level_5', title: 'Scholar Tier', description: 'Reach Level 5.', icon: '🏆' },
];

export const HABIT_PRESETS = [
  { title: 'Study 2 hours', color: '#8b5cf6' },
  { title: 'Read 10 pages', color: '#3b82f6' },
  { title: 'Practice coding', color: '#10b981' },
  { title: 'Revise notes', color: '#f59e0b' },
  { title: 'Exercise', color: '#ef4444' },
];

export const SUBJECT_COLORS = [
  '#8b5cf6',
  '#3b82f6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#a16207',
  '#7c3aed',
];

export const UNPOPULAR_OPINIONS = [
  'Pineapple belongs on EVERY pizza, including breakfast pizza.',
  '8 AM lectures are actually the best time to learn.',
  'Dark mode is overrated; beige supremacy forever.',
  'Tabs are objectively better than spaces. Fight me.',
  'The book is NOT always better than the movie.',
  'Cold pizza tastes better than fresh pizza.',
  'Group projects build character (and trauma).',
];

export const HOT_TAKES = [
  'Cereal is just breakfast soup.',
  'Water has a flavor and it depends entirely on your sleep schedule.',
  'Turning in an assignment at 11:58 PM is a valid extreme sport.',
  'HTML is basically a programming language if you squint hard enough.',
  'Using Ctrl+C twice does actually make it copy harder.',
  'A 5-minute nap is legally considered time travel.',
  'Every syllabus is just a suggestion until midterm week.',
  'Writing notes in 4 colors increases GPA by 0.02%.',
  'Putting "final_v2_FINAL_REAL.pdf" shows emotional growth.',
  'Chairs are just tables for your dignity.',
];

export const RANKING_SETS: { title: string; items: string[] }[] = [
  { title: 'Rank: Android vs iPhone vs Nokia Brick', items: ['Android', 'iPhone', 'Nokia Brick'] },
  { title: 'Rank: Maggi vs Pasta vs Mess Food', items: ['Maggi', 'Pasta', 'Mess Food'] },
  { title: 'Rank: Tea vs Coffee vs Pure Panic', items: ['Tea', 'Coffee', 'Pure Panic'] },
];

export const FAKE_DISAGREE_COMMENTS = [
  { user: 'TotallyRealStudent99', text: 'Respectfully, this is the worst take I have read since my midterms.' },
  { user: 'Prof_Of_Nothing', text: 'Source: trust me bro. Completely disagree.' },
  { user: 'CoffeeAddict_CS', text: 'Deleting the internet after reading this opinion.' },
  { user: 'BackbenchPhilosopher', text: 'Ratio. Also check your attendance before posting this.' },
  { user: 'SleepDeprived_Dev', text: 'Nope. Not even at 3 AM during finals would I agree.' },
];

export const UNNECESSARY_POLLS = [
  { question: 'Is water wet?', optionA: 'Yes', optionB: 'No' },
  { question: 'Is a hotdog a sandwich?', optionA: 'Yes', optionB: 'No' },
  { question: 'Should deadlines exist on weekends?', optionA: 'Yes', optionB: 'Definitely Not' },
  { question: 'Is sleep optional during exam week?', optionA: 'Yes', optionB: 'I value life' },
];

export const SARCASTIC_CLICK_TOASTS = [
  "You're 2% closer to losing your sanity.",
  'Your patience is running critically low.',
  'Another click? Bold strategy.',
  'Productivity level: clicking randomly.',
  'The mouse begs for mercy.',
  'Fun fact: clicking faster does not finish assignments.',
  'Have you tried blinking? It helps.',
  'Statistically, you should be studying right now.',
];

export const SARCASTIC_OPINION_RATINGS = [
  '1/10 — My toaster has better critical thinking.',
  '2/10 — Even autocorrect tried to stop you from typing that.',
  '0.5/10 — Congratulations, you united the entire internet against you.',
  '3/10 — Bold, brave, and deeply incorrect.',
  '1.5/10 — Please submit this as a bug report against your brain.',
  '4/10 — Barely survived the peer review (it did not).',
];
