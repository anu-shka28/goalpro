import { Download, X } from 'lucide-react';
import { useStore } from '../store/useStore';

export function FakeDownload({ onClose }: { onClose: () => void }) {
  const pushToast = useStore((s) => s.pushToast);

  return (
    <div className="fixed inset-0 z-[105] bg-bg flex flex-col items-center justify-center p-6 text-center">
      <button onClick={onClose} className="btn-ghost text-xs fixed top-4 right-4">
        <X className="w-4 h-4" /> Escape Back to Reality
      </button>

      <h1 className="font-display text-4xl sm:text-5xl font-extrabold">
        You downloaded absolutely nothing.
      </h1>
      <p className="text-muted text-sm mt-3 max-w-md">
        0 bytes transferred. Your hard drive remains blissfully empty. Thank you for trusting GoalPro’s enterprise-grade file delivery.
      </p>

      {/* Tiny download button tucked in the bottom-left corner */}
      <button
        onClick={() =>
          pushToast({
            title: 'Download Complete (0 B)',
            message: 'Saved "nothing_final_v3.void" to your imagination.',
            type: 'sarcastic',
          })
        }
        className="fixed bottom-3 left-3 flex items-center gap-1 px-2 py-1 rounded bg-surface-2 border border-border text-[9px] text-muted hover:text-text opacity-60 hover:opacity-100 transition"
      >
        <Download className="w-2.5 h-2.5" /> download
      </button>
    </div>
  );
}
