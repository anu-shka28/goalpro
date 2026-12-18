import { ReactNode, useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  BookOpenCheck,
  CalendarClock,
  CheckSquare,
  Flame,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { getLevelInfo } from '../utils/gamification';
import { PanicModeBanner } from './PanicModeBanner';
import { hoursUntil, isTaskOverdue } from '../utils/date';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/tasks', label: 'My Tasks', icon: CheckSquare },
  { to: '/planner', label: 'Academic Planner', icon: CalendarClock },
  { to: '/assignments', label: 'Assignments & Projects', icon: FolderKanban },
  { to: '/focus', label: 'Focus Room', icon: Timer },
  { to: '/notes', label: 'Notes & Resources', icon: BookOpenCheck },
  { to: '/habits', label: 'Habit Tracker', icon: Flame },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Layout({
  children,
  onSidebarTrollClick,
}: {
  children: ReactNode;
  onSidebarTrollClick?: () => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const setGlobalSearchOpen = useStore((s) => s.setGlobalSearchOpen);
  const logout = useStore((s) => s.logout);
  const markAllNotificationsRead = useStore((s) => s.markAllNotificationsRead);
  const pushToast = useStore((s) => s.pushToast);
  const pushNotification = useStore((s) => s.pushNotification);
  const user = useStore((s) => s.users.find((u) => u.id === s.activeUserId) ?? null);
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));

  // Periodic deadline/overdue/streak-at-risk alerts (once on mount/login)
  useEffect(() => {
    if (!data || !data.notificationsEnabled) return;
    const overdue = data.tasks.filter((t) => isTaskOverdue(t.dueDate, t.dueTime, t.completed));
    const urgentAssign = data.assignments.filter(
      (a) => a.status !== 'Completed' && a.status !== 'Submitted' && hoursUntil(a.deadline) <= 24 && hoursUntil(a.deadline) > 0
    );
    const twoHourAssign = urgentAssign.filter((a) => hoursUntil(a.deadline) <= 2);

    const timer = setTimeout(() => {
      if (twoHourAssign.length) {
        const msg = `${twoHourAssign[0].title} is due in under 2 hours!`;
        pushToast({ title: '⏰ Urgent Deadline (2h!)', message: msg, type: 'danger' }, true);
        pushNotification('Urgent Deadline (2h)', msg, 'danger');
      } else if (urgentAssign.length) {
        const msg = `${urgentAssign.length} assignment(s) due within 24 hours.`;
        pushToast({ title: 'Deadline Approaching (24h)', message: msg, type: 'warning' }, true);
      } else if (overdue.length) {
        pushToast({
          title: `${overdue.length} Overdue Task(s)`,
          message: `Clear "${overdue[0].title}" to protect your streak!`,
          type: 'warning',
        });
      }
    }, 1800);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const lvl = getLevelInfo(data?.xp ?? 0);
  const unreadCount = data?.notifications.filter((n) => !n.read).length ?? 0;

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const renderNavContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="px-4 py-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-display font-extrabold text-lg shadow-lg">
          G
        </div>
        <div className="min-w-0">
          <p className="font-display font-extrabold text-lg leading-none">GoalPro</p>
          <p className="text-[11px] text-muted mt-0.5 truncate">Student Command Center</p>
        </div>
      </div>

      {/* Nav links with sliding pill glide */}
      <nav className="flex-1 overflow-y-auto px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => {
                setMobileOpen(false);
                onSidebarTrollClick?.();
              }}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                active ? 'text-white' : 'text-muted hover:text-text hover:bg-surface-2'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebarActivePill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-primary shadow-md"
                />
              )}
              <Icon className="w-4 h-4 relative z-10 shrink-0" />
              <span className="relative z-10 truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Profile + Logout */}
      <div className="p-3 border-t border-border space-y-2">
        {user && (
          <div className="card-subtle p-2.5 flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent/20 text-accent font-bold text-xs flex items-center justify-center shrink-0">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold truncate">{user.name}</p>
              <p className="text-[10px] text-muted truncate">
                Lvl {lvl.level} · {data?.xp ?? 0} XP
              </p>
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-danger hover:bg-danger/10 transition"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-bg text-text">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-border bg-surface flex-col sticky top-0 h-screen">
        {renderNavContent()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="absolute inset-0 bg-black/55"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              className="relative w-64 max-w-[82vw] bg-surface border-r border-border h-full z-10"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-3 p-1.5 rounded-lg hover:bg-surface-2"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
              {renderNavContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-surface/90 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-surface-2"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setGlobalSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-2 border border-border text-xs text-muted hover:border-primary transition w-full max-w-sm"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">Search tasks, notes, assignments...</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] rounded bg-surface border border-border font-mono">
                Ctrl+K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Streak pill */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-surface-2 border border-border text-xs font-semibold">
              <Flame className="w-3.5 h-3.5 text-warning" />
              <span>{data?.streak ?? 0}d</span>
            </div>

            {/* Level pill */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-2 border border-border text-xs font-semibold">
              <span className="text-primary">Lvl {lvl.level}</span>
              <div className="w-16 h-1.5 rounded-full bg-border overflow-hidden">
                <div className="h-full bg-primary transition-all" style={{ width: `${lvl.progressPercent}%` }} />
              </div>
            </div>

            {/* Theme toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-surface-2 border border-border hover:border-primary transition"
              aria-label="Toggle theme"
              title={`Switch to ${theme === 'light' ? 'Dark (Purple/Blue)' : 'Light (Beige/Brown)'} theme`}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((o) => !o);
                  if (!notifOpen && unreadCount) markAllNotificationsRead();
                }}
                className="relative p-2 rounded-xl bg-surface-2 border border-border hover:border-primary transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] card p-3 z-50"
                  >
                    <p className="text-xs font-bold mb-2">Notifications</p>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {!data?.notifications.length ? (
                        <p className="text-xs text-muted text-center py-4">All caught up!</p>
                      ) : (
                        data.notifications.slice(0, 8).map((n) => (
                          <div key={n.id} className="card-subtle p-2 text-xs">
                            <p className="font-semibold">{n.title}</p>
                            <p className="text-muted mt-0.5">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1400px] w-full mx-auto">
          <PanicModeBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
