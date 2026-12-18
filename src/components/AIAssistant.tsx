import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { askGoalProAI } from '../utils/aiPlanner';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'local';
}

const QUICK_PROMPTS = [
  'What should I do today?',
  'Plan my week',
  'I have deadlines, help!',
  'Check my attendance',
];

export function AIAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Hey! I'm **GoalPro AI**. I read your real tasks, deadlines, attendance, and streak. Ask me what to tackle today or how to survive your week!",
      source: 'local',
    },
  ]);

  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));

  const send = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || !data || loading) return;
    setMessages((m) => [...m, { id: `u_${Date.now()}`, role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);
    const res = await askGoalProAI(trimmed, data);
    setMessages((m) => [...m, { id: `a_${Date.now()}`, role: 'assistant', text: res.text, source: res.source }]);
    setLoading(false);
  };

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setOpen((o) => !o)}
        className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-2xl bg-primary text-white shadow-xl flex items-center justify-center"
        aria-label="Open AI Assistant"
      >
        {open ? <X className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.94 }}
            className="fixed bottom-20 right-5 z-40 w-96 max-w-[calc(100vw-2rem)] card flex flex-col overflow-hidden"
            style={{ height: '460px' }}
          >
            <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-surface-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold leading-none">GoalPro AI Planner</p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {import.meta.env.VITE_GEMINI_API_KEY ? 'Gemini + Local Fallback' : 'Smart Local Engine'}
                  </p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-muted hover:text-text">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-primary text-white rounded-br-sm'
                        : 'bg-surface-2 text-text border border-border rounded-bl-sm'
                    }`}
                  >
                    {m.text.replace(/\*\*/g, '')}
                  </div>
                </div>
              ))}
              {loading && <p className="text-xs text-muted px-2">Thinking...</p>}
            </div>

            <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-surface-2 border border-border hover:border-primary text-muted hover:text-text transition"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="p-2.5 border-t border-border flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask for a study plan..."
                className="input-field py-2 text-xs"
              />
              <button type="submit" className="btn-primary p-2" disabled={loading}>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
