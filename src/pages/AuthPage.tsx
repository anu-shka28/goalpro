import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Eye, EyeOff, KeyRound, Moon, ShieldAlert, Sun, Wand2, XCircle } from 'lucide-react';
import { useStore } from '../store/useStore';
import {
  createGauntletContext,
  evaluatePasswordRules,
  FAKE_LOADING_MESSAGES,
  generateValidPassword,
  SARCASTIC_PASSWORD_TOASTS,
} from '../ragebait/passwordRules';

export function AuthPage() {
  const navigate = useNavigate();
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const login = useStore((s) => s.login);
  const signup = useStore((s) => s.signup);
  const pushToast = useStore((s) => s.pushToast);

  const [mode, setMode] = useState<'signup' | 'login'>('signup');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPw, setLoginPw] = useState('');

  // Sign-up form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [semester, setSemester] = useState('');
  const [course, setCourse] = useState('');
  const [password, setPassword] = useState('');
  const [attempts, setAttempts] = useState(0);

  // Gauntlet state
  const [ctx] = useState(() => createGauntletContext());
  const startedAtRef = useRef(Date.now());
  const fakeShownRef = useRef(false);

  // Ragebait modals
  const [backspaceModal, setBackspaceModal] = useState(false);
  const [fakeAccept, setFakeAccept] = useState<{ open: boolean; flipped: boolean; ruleNum: number }>({
    open: false,
    flipped: false,
    ruleNum: 12,
  });
  const [confirmModal, setConfirmModal] = useState(false);
  const [yesChases, setYesChases] = useState(0);
  const [yesPos, setYesPos] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const yesBtnRef = useRef<HTMLButtonElement | null>(null);

  // Fake loading bar
  const [fakeLoading, setFakeLoading] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const [loadMsgIdx, setLoadMsgIdx] = useState(0);

  const rules = useMemo(() => evaluatePasswordRules(password, ctx), [password, ctx]);
  const passedCount = rules.filter((r) => r.passed).length;
  const failedCount = rules.length - passedCount;
  const allPassed = passedCount === 20;

  // Progressive reveal: show rules up to the first failing rule (plus all passed ones)
  const firstFailIdx = rules.findIndex((r) => !r.passed);
  const revealedRules = firstFailIdx === -1 ? rules : rules.slice(0, firstFailIdx + 1);

  // Random sarcastic toasts every 20-40s during sign-up
  useEffect(() => {
    if (mode !== 'signup' || fakeLoading) return;
    let timer = 0;
    const schedule = () => {
      const delay = 20000 + Math.random() * 20000;
      timer = window.setTimeout(() => {
        const mins = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 60000));
        const useElapsed = Math.random() < 0.3;
        const msg = useElapsed
          ? `You have spent ${mins} minute(s) creating a password. Have you considered going outside?`
          : SARCASTIC_PASSWORD_TOASTS[Math.floor(Math.random() * SARCASTIC_PASSWORD_TOASTS.length)];
        pushToast({ title: 'Password Coach', message: msg, type: 'sarcastic' });
        schedule();
      }, delay);
    };
    schedule();
    return () => clearTimeout(timer);
  }, [mode, fakeLoading, pushToast]);

  // Fake "Password accepted! 🎉" -> "Just kidding, Rule X violated" after several attempts
  useEffect(() => {
    if (mode !== 'signup' || fakeShownRef.current || allPassed) return;
    if (attempts >= 18 && passedCount >= 3) {
      fakeShownRef.current = true;
      const randomRule = Math.floor(Math.random() * 20) + 1;
      setFakeAccept({ open: true, flipped: false, ruleNum: randomRule });
      setTimeout(() => {
        setFakeAccept((p) => ({ ...p, flipped: true }));
      }, 2000);
    }
  }, [attempts, passedCount, mode, allPassed]);

  // Runaway Yes button listener (moves when cursor within ~100px, stops after 9 chases)
  useEffect(() => {
    if (!confirmModal || yesChases >= 9) return;
    const onMove = (e: MouseEvent) => {
      const btn = yesBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < 100) {
        const nextX = (Math.random() - 0.5) * 260;
        const nextY = (Math.random() - 0.5) * 140;
        setYesPos({ x: nextX, y: nextY });
        setYesChases((c) => c + 1);
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [confirmModal, yesChases]);

  // Hidden dev shortcut Ctrl+Shift+R on sign-up skips straight through loading
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'r' && mode === 'signup') {
        e.preventDefault();
        const cheatPw = generateValidPassword(ctx);
        setPassword(cheatPw);
        setName((n) => n || 'Demo Student');
        setEmail((em) => em || `demo${Math.floor(Math.random() * 900 + 100)}@college.edu`);
        setCollege((c) => c || 'GoalPro Tech University');
        setSemester((s) => s || '5');
        setCourse((cr) => cr || 'B.Tech CS');
        pushToast({ title: 'Demo Shortcut (Ctrl+Shift+R)', message: 'Gauntlet autofilled! Click Create Account.', type: 'info' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, ctx, pushToast]);

  const finishSignup = () => {
    const res = signup({
      name: name.trim(),
      email: email.trim(),
      college: college.trim(),
      semester: semester.trim(),
      course: course.trim(),
      password,
    });
    if (!res.ok) {
      setError(res.error || 'Could not create account.');
      setFakeLoading(false);
      return;
    }
    navigate('/dashboard');
  };

  const startFakeLoading = () => {
    setConfirmModal(false);
    setFakeLoading(true);
    setLoadPct(0);
    setLoadMsgIdx(0);

    // Race to 99% in ~2.5s, freeze there, cycle sarcastic messages, complete at ~15s
    const start = Date.now();
    const tick = window.setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed < 2200) {
        setLoadPct(Math.min(99, Math.round((elapsed / 2200) * 99)));
      } else {
        setLoadPct(99);
      }
      if (elapsed >= 15000) {
        clearInterval(tick);
        setLoadPct(100);
        setTimeout(finishSignup, 300);
      }
    }, 150);

    const msgTimer = window.setInterval(() => {
      setLoadMsgIdx((i) => (i + 1) % FAKE_LOADING_MESSAGES.length);
    }, 2200);

    setTimeout(() => clearInterval(msgTimer), 15200);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !college.trim() || !semester.trim() || !course.trim()) {
      setError('Please fill in all student profile fields first.');
      return;
    }
    if (!allPassed) {
      setAttempts((a) => a + 1);
      setError(`Only ${passedCount}/20 password rules passed. The Gauntlet demands perfection.`);
      return;
    }
    setYesChases(0);
    setYesPos({ x: 0, y: 0 });
    setConfirmModal(true);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = login(loginEmail, loginPw);
    if (!res.ok) {
      setError(res.error || 'Login failed.');
      return;
    }
    navigate('/dashboard');
  };

  const handlePwKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && password.length > 0 && Math.random() < 0.25) {
      setBackspaceModal(true);
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex items-center justify-center p-4 py-10 relative">
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 p-2.5 rounded-xl bg-surface border border-border hover:border-primary transition z-10"
        aria-label="Toggle theme"
      >
        {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
      </button>

      <div className="w-full max-w-2xl card p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary text-white flex items-center justify-center font-display font-extrabold text-xl shadow-lg">
              G
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold leading-none">GoalPro</h1>
              <p className="text-xs text-muted mt-0.5">Gamified Student Productivity · Totally Normal Auth</p>
            </div>
          </div>

          <div className="flex bg-surface-2 border border-border rounded-xl p-1 text-xs font-semibold">
            <button
              onClick={() => { setMode('signup'); setError(''); }}
              className={`px-3.5 py-1.5 rounded-lg transition ${mode === 'signup' ? 'bg-primary text-white' : 'text-muted'}`}
            >
              Sign Up
            </button>
            <button
              onClick={() => { setMode('login'); setError(''); }}
              className={`px-3.5 py-1.5 rounded-lg transition ${mode === 'login' ? 'bg-primary text-white' : 'text-muted'}`}
            >
              Login
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-danger/15 border border-danger/40 text-danger text-xs font-semibold">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-muted">Email</label>
              <input
                required
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="input-field mt-1"
                placeholder="you@college.edu"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted">Password</label>
              <input
                required
                type="password"
                value={loginPw}
                onChange={(e) => setLoginPw(e.target.value)}
                className="input-field mt-1"
                placeholder="The one you survived creating..."
              />
            </div>
            <button type="submit" className="btn-primary w-full py-2.5">Login to GoalPro</button>
          </form>
        ) : (
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
              <input required type="email" placeholder="College Email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
              <input required placeholder="College Name" value={college} onChange={(e) => setCollege(e.target.value)} className="input-field" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Course (e.g. CS)" value={course} onChange={(e) => setCourse(e.target.value)} className="input-field" />
                <input required placeholder="Semester" value={semester} onChange={(e) => setSemester(e.target.value)} className="input-field" />
              </div>
            </div>

            {/* STAGE 1: THE PASSWORD GAUNTLET */}
            <div className="card-subtle p-4 space-y-3 border-primary/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-primary" />
                  <span className="font-bold text-sm">Stage 1: The Password Gauntlet</span>
                </div>
                {import.meta.env.DEV && (
                  <button
                    type="button"
                    onClick={() => {
                      setPassword(generateValidPassword(ctx));
                      setShowPw(true);
                      pushToast({ title: 'Cheat Activated (DEV)', message: 'A provably valid 20-rule password has been filled!', type: 'info' });
                    }}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 flex items-center gap-1"
                  >
                    <Wand2 className="w-3 h-3" /> Cheat (Dev)
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-full bg-surface border border-border">Country: <strong>{ctx.country}</strong></span>
                <span className="px-2 py-0.5 rounded-full bg-surface border border-border">Math: <strong>{ctx.mathQuestion}</strong></span>
                <span className="px-2 py-0.5 rounded-full bg-surface border border-border">Day: <strong>{ctx.dayOfWeek}</strong></span>
              </div>

              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onKeyDown={handlePwKeyDown}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setAttempts((a) => a + 1);
                  }}
                  placeholder="Enter a totally reasonable password..."
                  className="input-field pr-10 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text"
                  aria-label="Toggle visibility"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Progressive checklist */}
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {revealedRules.map((r) => (
                  <div
                    key={r.id}
                    className={`flex items-start gap-2 p-2 rounded-lg text-xs border transition ${
                      r.passed
                        ? 'bg-success/10 border-success/30 text-success'
                        : 'bg-danger/10 border-danger/30 text-danger'
                    }`}
                  >
                    {r.passed ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <XCircle className="w-4 h-4 shrink-0 mt-0.5" />}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">Rule {r.id}: {r.title}</p>
                      <p className="text-[10px] opacity-85">{r.hint}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Counters */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center text-xs">
                <div className="p-2 rounded-lg bg-surface">
                  <p className="text-muted text-[10px]">Passed</p>
                  <p className="font-bold text-success">{passedCount}/20</p>
                </div>
                <div className="p-2 rounded-lg bg-surface">
                  <p className="text-muted text-[10px]">Failed</p>
                  <p className="font-bold text-danger">{failedCount}</p>
                </div>
                <div className="p-2 rounded-lg bg-surface">
                  <p className="text-muted text-[10px]">Total Attempts</p>
                  <p className="font-bold text-primary">{attempts}</p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full py-2.5"
            >
              {allPassed ? 'Create Account (I Survived)' : `Create Account (${passedCount}/20 Rules Passed)`}
            </button>
          </form>
        )}
      </div>

      {/* Random Backspace Confirmation Modal */}
      <AnimatePresence>
        {backspaceModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="card max-w-md w-full p-8 text-center border-2 border-warning"
            >
              <ShieldAlert className="w-12 h-12 text-warning mx-auto mb-3" />
              <h2 className="font-display text-2xl font-extrabold">Are you sure about this?</h2>
              <p className="text-sm text-muted mt-2">
                You just pressed Backspace. That character had dreams and aspirations.
              </p>
              <div className="grid grid-cols-2 gap-3 mt-6">
                <button onClick={() => setBackspaceModal(false)} className="btn-primary">Yes</button>
                <button onClick={() => setBackspaceModal(false)} className="btn-ghost">No</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fake Password Accepted -> Just Kidding Popup */}
      <AnimatePresence>
        {fakeAccept.open && (
          <div className="fixed inset-0 z-[101] flex items-center justify-center p-4 bg-black/70">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              className="card max-w-sm w-full p-7 text-center border-2 border-primary"
            >
              {!fakeAccept.flipped ? (
                <>
                  <h2 className="font-display text-2xl font-extrabold text-success">Password accepted! 🎉</h2>
                  <p className="text-xs text-muted mt-2">Preparing your totally normal workspace...</p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-2xl font-extrabold text-danger">Just kidding! 😂</h2>
                  <p className="text-sm text-muted mt-2">
                    Rule {fakeAccept.ruleNum} violated. Nice try though.
                  </p>
                  <button
                    onClick={() => setFakeAccept((p) => ({ ...p, open: false }))}
                    className="btn-primary w-full mt-5"
                  >
                    Back to Suffering
                  </button>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Runaway Yes Button Confirmation Modal */}
      <AnimatePresence>
        {confirmModal && (
          <div className="fixed inset-0 z-[102] flex items-center justify-center p-4 bg-black/75">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="card max-w-md w-full p-8 text-center relative overflow-visible"
            >
              <h2 className="font-display text-2xl font-extrabold">
                But are you sure you want to continue with this password?
              </h2>
              <p className="text-xs text-muted mt-2">
                {yesChases < 9
                  ? `Think carefully... (${9 - yesChases} more chase(s) before Yes gives up)`
                  : 'Okay fine, you caught it. Click Yes.'}
              </p>
              <div className="flex items-center justify-center gap-4 mt-8 min-h-[60px] relative">
                <button
                  ref={yesBtnRef}
                  onClick={startFakeLoading}
                  style={{
                    transform: `translate(${yesPos.x}px, ${yesPos.y}px)`,
                    transition: 'transform 0.18s ease-out',
                  }}
                  className="btn-primary px-6 z-20"
                >
                  Yes
                </button>
                <button type="button" onClick={() => {}} className="btn-ghost px-6">
                  No
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Fake 99% Loading Screen */}
      {fakeLoading && (
        <div className="fixed inset-0 z-[110] bg-bg flex flex-col items-center justify-center p-6 text-center">
          <div className="w-full max-w-md space-y-5">
            <h2 className="font-display text-2xl font-extrabold">Finalizing Your Account</h2>
            <div className="w-full h-4 rounded-full bg-surface-2 border border-border overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-primary to-accent transition-all duration-200"
                style={{ width: `${loadPct}%` }}
              />
            </div>
            <p className="font-mono text-lg font-bold text-primary">{loadPct}%</p>
            <p className="text-sm text-muted italic">{FAKE_LOADING_MESSAGES[loadMsgIdx]}</p>
            <button
              onClick={finishSignup}
              className="text-[11px] text-muted/60 hover:text-text underline mt-6"
            >
              Skip loading (judges only)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
