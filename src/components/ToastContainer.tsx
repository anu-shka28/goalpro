import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, Skull, X, XCircle } from 'lucide-react';
import { useStore } from '../store/useStore';

const ICON_MAP = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: XCircle,
  sarcastic: Skull,
};

const COLOR_MAP = {
  info: 'border-accent/50 text-accent',
  success: 'border-success/50 text-success',
  warning: 'border-warning/50 text-warning',
  danger: 'border-danger/50 text-danger',
  sarcastic: 'border-primary/70 text-primary',
};

export function ToastContainer() {
  const toasts = useStore((s) => s.toasts);
  const dismissToast = useStore((s) => s.dismissToast);

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
      <AnimatePresence>
        {toasts.map((t) => {
          const Icon = ICON_MAP[t.type];
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 48, scale: 0.92 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 48, scale: 0.9 }}
              className={`pointer-events-auto card p-3 flex items-start gap-2.5 border-l-4 ${COLOR_MAP[t.type]}`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-text leading-snug">{t.title}</p>
                {t.message && <p className="text-xs text-muted mt-0.5 leading-snug">{t.message}</p>}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-muted hover:text-text p-0.5"
                aria-label="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
