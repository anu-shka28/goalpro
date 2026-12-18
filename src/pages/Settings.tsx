import { useState } from 'react';
import { Bell, Database, Download, Moon, RotateCcw, Skull, Sun, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { FakeDownload } from '../ragebait/FakeDownload';

export function Settings() {
  const theme = useStore((s) => s.theme);
  const setTheme = useStore((s) => s.setTheme);
  const user = useStore((s) => s.users.find((u) => u.id === s.activeUserId) ?? null);
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const updateProfile = useStore((s) => s.updateProfile);
  const setAttendanceTarget = useStore((s) => s.setAttendanceTarget);
  const setNotificationsEnabled = useStore((s) => s.setNotificationsEnabled);
  const loadDemoData = useStore((s) => s.loadDemoData);
  const resetAllData = useStore((s) => s.resetAllData);
  const updateRagebait = useStore((s) => s.updateRagebait);
  const pushToast = useStore((s) => s.pushToast);

  const [profile, setProfile] = useState({
    name: user?.name ?? '',
    college: user?.college ?? '',
    semester: user?.semester ?? '',
    course: user?.course ?? '',
  });
  const [showFakeDownload, setShowFakeDownload] = useState(false);

  if (!user || !data) return null;

  const rb = data.ragebait;

  const requestNotifPermission = async () => {
    if ('Notification' in window) {
      const res = await Notification.requestPermission();
      pushToast({ title: `Browser notifications: ${res}`, type: res === 'granted' ? 'success' : 'warning' });
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Settings</h1>
        <p className="text-xs text-muted">Customize your profile, theme, notifications, demo data, and Ragebait Mode.</p>
      </div>

      {/* Profile */}
      <div className="card p-5 space-y-4">
        <h2 className="font-bold text-base">Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs font-semibold text-muted">
            Name
            <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Email (read-only)
            <input value={user.email} disabled className="input-field mt-1 opacity-60" />
          </label>
          <label className="text-xs font-semibold text-muted">
            College
            <input value={profile.college} onChange={(e) => setProfile({ ...profile, college: e.target.value })} className="input-field mt-1" />
          </label>
          <label className="text-xs font-semibold text-muted">
            Course / Semester
            <div className="grid grid-cols-2 gap-2 mt-1">
              <input value={profile.course} onChange={(e) => setProfile({ ...profile, course: e.target.value })} className="input-field" placeholder="Course" />
              <input value={profile.semester} onChange={(e) => setProfile({ ...profile, semester: e.target.value })} className="input-field" placeholder="Sem" />
            </div>
          </label>
        </div>
        <button
          onClick={() => {
            updateProfile(profile);
            pushToast({ title: 'Profile updated!', type: 'success' });
          }}
          className="btn-primary text-xs"
        >
          Save Profile
        </button>
      </div>

      {/* Theme & Preferences */}
      <div className="card p-5 space-y-4">
        <h2 className="font-bold text-base">Appearance & Preferences</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Theme</p>
            <p className="text-xs text-muted">Light = Beige & Brown · Dark = Purple & Blue</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setTheme('light')} className={`btn-ghost text-xs ${theme === 'light' ? 'border-primary text-primary' : ''}`}>
              <Sun className="w-4 h-4" /> Light (Beige)
            </button>
            <button onClick={() => setTheme('dark')} className={`btn-ghost text-xs ${theme === 'dark' ? 'border-primary text-primary' : ''}`}>
              <Moon className="w-4 h-4" /> Dark (Purple)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div>
            <p className="text-sm font-semibold">Notifications</p>
            <p className="text-xs text-muted">Deadline alerts (24h & 2h before), overdue tasks, streak alerts.</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={requestNotifPermission} className="btn-ghost text-xs">
              <Bell className="w-3.5 h-3.5" /> Enable Browser Alerts
            </button>
            <input
              type="checkbox"
              checked={data.notificationsEnabled}
              onChange={(e) => setNotificationsEnabled(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-border">
          <div>
            <p className="text-sm font-semibold">Attendance Target %</p>
            <p className="text-xs text-muted">Used in Academic Planner & Attendance Calculator.</p>
          </div>
          <input
            type="number"
            min={50}
            max={99}
            value={data.attendanceTarget}
            onChange={(e) => setAttendanceTarget(Number(e.target.value) || 75)}
            className="input-field w-24 text-center"
          />
        </div>
      </div>

      {/* Ragebait Mode Control Panel */}
      <div className="card p-5 space-y-4 border-primary/40">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Skull className="w-5 h-5 text-primary" />
            <div>
              <h2 className="font-bold text-base">Ragebait Mode (Stage 4 Troll Effects)</h2>
              <p className="text-xs text-muted">Master toggle for judges & sanity preservation. Shortcut: Ctrl+Shift+R skips stages.</p>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
            <span>{rb.masterEnabled ? 'ON' : 'OFF'}</span>
            <input
              type="checkbox"
              checked={rb.masterEnabled}
              onChange={(e) => updateRagebait({ masterEnabled: e.target.checked })}
              className="w-4 h-4 accent-primary"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {([
            ['invertedScroll', 'Inverted horizontal scroll'],
            ['venomEffect', '"Venom" cursor-reactive tilt'],
            ['sidebarPopups', 'Controversial sidebar popup pile-up'],
            ['fifthClickToast', 'Every 5th click sarcastic toast'],
            ['randomWaitCursor', 'Random loading/wait cursor'],
            ['patienceMeter', 'Corner Patience Meter'],
          ] as const).map(([key, label]) => (
            <label key={key} className="card-subtle p-3 flex items-center justify-between cursor-pointer">
              <span>{label}</span>
              <input
                type="checkbox"
                checked={rb[key]}
                disabled={!rb.masterEnabled}
                onChange={(e) => updateRagebait({ [key]: e.target.checked })}
                className="accent-primary"
              />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            onClick={() => updateRagebait({ stage2Done: false, stage3Done: false, masterEnabled: true, patience: 100 })}
            className="btn-ghost text-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Replay Blackout & Gravity Fall
          </button>
          <button onClick={() => setShowFakeDownload(true)} className="btn-ghost text-xs">
            <Download className="w-3.5 h-3.5" /> Open Fake Download Page
          </button>
        </div>
      </div>

      {/* Data Management */}
      <div className="card p-5 space-y-3">
        <h2 className="font-bold text-base">Data Management</h2>
        <div className="flex flex-wrap gap-3">
          <button onClick={loadDemoData} className="btn-primary text-xs">
            <Database className="w-4 h-4" /> Load Demo Data
          </button>
          <button
            onClick={() => {
              if (confirm('Reset all tasks, subjects, assignments, notes and progress?')) {
                resetAllData();
              }
            }}
            className="btn-ghost text-xs text-danger border-danger/40 hover:border-danger"
          >
            <Trash2 className="w-4 h-4" /> Reset Data
          </button>
        </div>
      </div>

      {showFakeDownload && <FakeDownload onClose={() => setShowFakeDownload(false)} />}
    </div>
  );
}
