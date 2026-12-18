import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Lamp, RotateCcw, Skull } from 'lucide-react';
import { useStore } from '../store/useStore';
import { SARCASTIC_CLICK_TOASTS } from '../utils/constants';
import { buildPopupPileup, ControversialPopups } from './ControversialPopups';

export function RagebaitProvider({
  children,
}: {
  children: (props: { onSidebarTrollClick: () => void }) => ReactNode;
}) {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const updateRagebait = useStore((s) => s.updateRagebait);
  const decreasePatience = useStore((s) => s.decreasePatience);
  const restorePatience = useStore((s) => s.restorePatience);
  const pushToast = useStore((s) => s.pushToast);

  const rb = data?.ragebait;
  const enabled = Boolean(rb?.masterEnabled);

  // Stage 2: Blackout / Flashlight
  const [mouse, setMouse] = useState({ x: 300, y: 260 });
  const [lampPos] = useState(() => ({
    x: 18 + Math.random() * 64,
    y: 22 + Math.random() * 54,
  }));

  // Stage 3: Gravity Fall
  const [gravityFalling, setGravityFalling] = useState(false);
  const [gravityWhiteout, setGravityWhiteout] = useState(false);

  // Stage 4: Popups
  const [popups, setPopups] = useState<ReturnType<typeof buildPopupPileup>>([]);
  const clickCountRef = useRef(0);
  const mountedAtRef = useRef(Date.now());
  const popupCountRef = useRef(0);

  // Track cursor for Flashlight (Stage 2) + Venom Tilt (Stage 4)
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      setMouse({ x: e.clientX, y: e.clientY });
      if (enabled && rb?.venomEffect && rb.stage2Done && rb.stage3Done) {
        document.body.classList.add('venom-active');
        const nx = (e.clientX / window.innerWidth - 0.5) * 4;
        const ny = (e.clientY / window.innerHeight - 0.5) * 4;
        document.querySelectorAll<HTMLElement>('.venom-active .card').forEach((el) => {
          const rect = el.getBoundingClientRect();
          const dx = e.clientX - (rect.left + rect.width / 2);
          const dy = e.clientY - (rect.top + rect.height / 2);
          const dist = Math.hypot(dx, dy);
          if (dist < 320) {
            el.style.transform = `perspective(700px) rotateY(${nx}deg) rotateX(${-ny}deg) translate(${dx * 0.01}px, ${dy * 0.01}px)`;
          } else {
            el.style.transform = '';
          }
        });
      }
    };
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      document.body.classList.remove('venom-active');
    };
  }, [enabled, rb?.venomEffect, rb?.stage2Done, rb?.stage3Done]);

  // Hidden dev shortcut Ctrl+Shift+R to skip current ragebait stage during demos
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        if (!rb) return;
        if (!rb.stage2Done) {
          updateRagebait({ stage2Done: true });
          pushToast({ title: 'Demo Skip', message: 'Skipped Stage 2 (Blackout).', type: 'info' });
        } else if (!rb.stage3Done) {
          setGravityFalling(false);
          setGravityWhiteout(false);
          updateRagebait({ stage3Done: true });
          pushToast({ title: 'Demo Skip', message: 'Skipped Stage 3 (Gravity Fall).', type: 'info' });
        } else {
          setPopups([]);
          updateRagebait({ masterEnabled: !rb.masterEnabled });
          pushToast({
            title: 'Demo Toggle',
            message: `Stage 4 Ragebait ${!rb.masterEnabled ? 'enabled' : 'disabled'}.`,
            type: 'info',
          });
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rb, updateRagebait, pushToast]);

  // Stage 4: Inverted horizontal scroll
  useEffect(() => {
    if (!enabled || !rb?.invertedScroll || !rb.stage2Done || !rb.stage3Done) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        window.scrollBy({ left: -e.deltaX, behavior: 'auto' });
      }
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [enabled, rb?.invertedScroll, rb?.stage2Done, rb?.stage3Done]);

  // Stage 4: Every 5th click sarcastic toast
  useEffect(() => {
    if (!enabled || !rb?.fifthClickToast || !rb.stage2Done || !rb.stage3Done) return;
    const onClick = () => {
      clickCountRef.current += 1;
      if (clickCountRef.current % 5 === 0) {
        const msg = SARCASTIC_CLICK_TOASTS[Math.floor(Math.random() * SARCASTIC_CLICK_TOASTS.length)];
        pushToast({ title: 'GoalPro Commentary', message: msg, type: 'sarcastic' });
        decreasePatience(6);
      }
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, [enabled, rb?.fifthClickToast, rb?.stage2Done, rb?.stage3Done, pushToast, decreasePatience]);

  // Stage 4: Random wait/loading cursor
  useEffect(() => {
    if (!enabled || !rb?.randomWaitCursor || !rb.stage2Done || !rb.stage3Done) {
      document.body.classList.remove('wait-cursor');
      return;
    }
    const id = window.setInterval(() => {
      if (Math.random() < 0.35) {
        document.body.classList.add('wait-cursor');
        decreasePatience(3);
        setTimeout(() => document.body.classList.remove('wait-cursor'), 2600);
      }
    }, 18000);
    return () => {
      clearInterval(id);
      document.body.classList.remove('wait-cursor');
    };
  }, [enabled, rb?.randomWaitCursor, rb?.stage2Done, rb?.stage3Done, decreasePatience]);

  // Stage 3: Trigger Gravity Fall on first click inside main app after Stage 2
  const triggerGravity = useCallback(() => {
    if (!enabled || !rb?.stage2Done || rb.stage3Done || gravityFalling) return;
    setGravityFalling(true);
    decreasePatience(18);
    const els = document.querySelectorAll<HTMLElement>('main .card, main h1, main p, header button');
    els.forEach((el, idx) => {
      el.classList.add('gravity-falling');
      const rot = (Math.random() - 0.5) * 90;
      const dx = (Math.random() - 0.5) * 180;
      const delay = (idx % 10) * 45;
      el.style.transitionDelay = `${delay}ms`;
      el.style.transform = `translate(${dx}px, ${window.innerHeight + 120}px) rotate(${rot}deg)`;
      el.style.opacity = '0.2';
    });
    setTimeout(() => {
      setGravityWhiteout(true);
    }, 1500);
  }, [enabled, rb?.stage2Done, rb?.stage3Done, gravityFalling, decreasePatience]);

  useEffect(() => {
    if (!enabled || !rb?.stage2Done || rb.stage3Done || gravityFalling) return;
    const onFirstClick = () => triggerGravity();
    const timer = setTimeout(() => {
      window.addEventListener('click', onFirstClick, { once: true });
    }, 400);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('click', onFirstClick);
    };
  }, [enabled, rb?.stage2Done, rb?.stage3Done, gravityFalling, triggerGravity]);

  const finishGravity = () => {
    document.querySelectorAll<HTMLElement>('.gravity-falling').forEach((el) => {
      el.classList.remove('gravity-falling');
      el.style.transform = '';
      el.style.opacity = '';
      el.style.transitionDelay = '';
    });
    setGravityFalling(false);
    setGravityWhiteout(false);
    updateRagebait({ stage3Done: true });
    pushToast({ title: 'Gravity Restored!', message: 'Everything works normally now. Probably.', type: 'info' });
  };

  // Stage 4: Sidebar click pile-up of controversial popups
  const onSidebarTrollClick = useCallback(() => {
    if (!enabled || !rb?.sidebarPopups || !rb.stage2Done || !rb.stage3Done) return;
    const elapsedSec = (Date.now() - mountedAtRef.current) / 1000;
    popupCountRef.current += 1;
    // Trigger after ~12s or 4th sidebar click with chance so judges can easily see it
    if ((elapsedSec > 12 || popupCountRef.current >= 4) && Math.random() < 0.28 && popups.length === 0) {
      setPopups(buildPopupPileup());
      decreasePatience(14);
    }
  }, [enabled, rb?.sidebarPopups, rb?.stage2Done, rb?.stage3Done, popups.length, decreasePatience]);

  return (
    <>
      {children({ onSidebarTrollClick })}

      {/* STAGE 2: BLACKOUT / FLASHLIGHT */}
      {enabled && rb && !rb.stage2Done && (
        <div
          className="fixed inset-0 z-[100]"
          style={{
            background: `radial-gradient(circle 135px at ${mouse.x}px ${mouse.y}px, transparent 0%, rgba(0,0,0,0.985) 100%)`,
          }}
        >
          <p className="fixed top-6 left-1/2 -translate-x-1/2 text-xs text-white/40 pointer-events-none select-none">
            Find and click the lamp icon to turn the lights on... (or Ctrl+Shift+R)
          </p>
          <button
            onClick={() => {
              updateRagebait({ stage2Done: true });
              pushToast({ title: 'Lights On! 💡', message: 'Welcome to GoalPro.', type: 'success' });
            }}
            style={{ left: `${lampPos.x}%`, top: `${lampPos.y}%` }}
            className="fixed p-3 rounded-full bg-amber-400/90 text-slate-900 shadow-2xl hover:scale-110 transition"
            aria-label="Turn on the lights"
          >
            <Lamp className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* STAGE 3: GRAVITY FALL WHITEOUT */}
      {gravityWhiteout && (
        <div className="fixed inset-0 z-[102] bg-white text-slate-900 flex flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-4xl font-extrabold">Oops. Everything fell down.</h1>
          <p className="text-slate-500 text-sm mt-2 max-w-md">
            Turns out our CSS wasn’t nailed to the wall. Click below to pick it all back up — it won’t happen again.
          </p>
          <button
            onClick={finishGravity}
            className="mt-6 px-6 py-3 rounded-xl bg-slate-900 text-white font-bold flex items-center gap-2 hover:bg-slate-700 transition"
          >
            <RotateCcw className="w-4 h-4" /> Try Again
          </button>
        </div>
      )}

      {/* STAGE 4: CONTROVERSIAL POPUPS */}
      <ControversialPopups popups={popups} onClose={(id) => setPopups((p) => p.filter((x) => x.id !== id))} />

      {/* STAGE 4: PATIENCE METER (corner) */}
      {enabled && rb?.patienceMeter && rb.stage2Done && rb.stage3Done && (
        <div className="fixed bottom-4 left-4 z-40 card px-3 py-2 flex items-center gap-2.5 text-[11px] shadow-lg">
          <Skull className={`w-3.5 h-3.5 ${rb.patience < 30 ? 'text-danger' : 'text-primary'}`} />
          <div className="w-24">
            <div className="flex justify-between font-bold mb-0.5">
              <span>Patience</span>
              <span>{rb.patience}%</span>
            </div>
            <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  rb.patience > 50 ? 'bg-success' : rb.patience > 25 ? 'bg-warning' : 'bg-danger'
                }`}
                style={{ width: `${rb.patience}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* ZERO PATIENCE SCREEN */}
      {enabled && rb && rb.patience <= 0 && (
        <div className="fixed inset-0 z-[108] bg-bg/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
          <Skull className="w-16 h-16 text-danger mb-4" />
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold">You have lost all patience.</h1>
          <p className="text-muted text-sm mt-2 max-w-md">
            Understandable. Take a sip of water and click below to magically refill your patience bar to 100%.
          </p>
          <button onClick={restorePatience} className="btn-primary mt-6 px-6 py-3">
            Restore Patience
          </button>
        </div>
      )}
    </>
  );
}
