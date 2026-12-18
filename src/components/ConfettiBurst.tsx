import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, Trophy } from 'lucide-react';
import { useStore } from '../store/useStore';

export function ConfettiBurst() {
  const levelUpEvent = useStore((s) => s.levelUpEvent);
  const clearLevelUp = useStore((s) => s.clearLevelUp);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!levelUpEvent) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#8b5cf6', '#3b82f6', '#f59e0b', '#10b981', '#ec4899', '#fbbf24'];
    const particles = Array.from({ length: 140 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 160,
      y: canvas.height / 2 - 60,
      vx: (Math.random() - 0.5) * 14,
      vy: Math.random() * -14 - 4,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.25,
    }));

    let raf = 0;
    let frames = 0;
    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.35;
        p.rot += p.vrot;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      });
      frames += 1;
      if (frames < 180) {
        raf = requestAnimationFrame(loop);
      }
    };
    loop();
    const timer = setTimeout(clearLevelUp, 4500);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [levelUpEvent, clearLevelUp]);

  return (
    <AnimatePresence>
      {levelUpEvent && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" />
          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: -6 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="relative card p-8 text-center max-w-sm w-full border-2 border-primary"
          >
            <div className="w-16 h-16 mx-auto rounded-2xl bg-primary/15 text-primary flex items-center justify-center mb-4">
              <Trophy className="w-9 h-9" />
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-accent mb-1">
              <Sparkles className="w-3.5 h-3.5" /> Level Up!
            </div>
            <h2 className="font-display text-3xl font-extrabold">Level {levelUpEvent.level}</h2>
            <p className="text-muted text-sm mt-1">New rank unlocked: <span className="font-semibold text-text">{levelUpEvent.title}</span></p>
            <button onClick={clearLevelUp} className="btn-primary mt-5 w-full">
              Keep Crushing It
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
