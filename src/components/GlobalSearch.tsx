import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckSquare, FileText, FolderKanban, Search, X } from 'lucide-react';
import { useStore } from '../store/useStore';

export function GlobalSearch() {
  const open = useStore((s) => s.globalSearchOpen);
  const setOpen = useStore((s) => s.setGlobalSearchOpen);
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    if (!data) return { tasks: [], notes: [], assignments: [] };
    const q = query.trim().toLowerCase();
    const match = (s: string) => !q || s.toLowerCase().includes(q);
    return {
      tasks: data.tasks.filter((t) => match(t.title) || match(t.description) || t.tags.some(match)).slice(0, 5),
      notes: data.notes.filter((n) => match(n.title) || match(n.content) || n.tags.some(match)).slice(0, 5),
      assignments: data.assignments.filter((a) => match(a.title) || match(a.description)).slice(0, 5),
    };
  }, [data, query]);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-start justify-center pt-[12vh] p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/55 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            className="relative w-full max-w-xl card overflow-hidden z-10"
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
              <Search className="w-4 h-4 text-muted shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks, notes, and assignments..."
                className="flex-1 bg-transparent outline-none text-sm text-text placeholder:text-muted"
              />
              <button onClick={() => setOpen(false)} className="text-muted hover:text-text">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-3 space-y-4">
              {!results.tasks.length && !results.notes.length && !results.assignments.length && (
                <p className="text-sm text-muted text-center py-6">No matching items found.</p>
              )}

              {results.tasks.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted px-2 mb-1">Tasks</p>
                  {results.tasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => go('/tasks')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-surface-2 text-left transition"
                    >
                      <CheckSquare className="w-4 h-4 text-primary shrink-0" />
                      <span className="text-sm font-medium truncate flex-1">{t.title}</span>
                      <span className="text-[11px] text-muted">{t.priority}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.assignments.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted px-2 mb-1">Assignments</p>
                  {results.assignments.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => go(`/assignments?focus=${a.id}`)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-surface-2 text-left transition"
                    >
                      <FolderKanban className="w-4 h-4 text-accent shrink-0" />
                      <span className="text-sm font-medium truncate flex-1">{a.title}</span>
                      <span className="text-[11px] text-muted">{a.status}</span>
                    </button>
                  ))}
                </div>
              )}

              {results.notes.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted px-2 mb-1">Notes</p>
                  {results.notes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => go('/notes')}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-surface-2 text-left transition"
                    >
                      <FileText className="w-4 h-4 text-success shrink-0" />
                      <span className="text-sm font-medium truncate flex-1">{n.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
