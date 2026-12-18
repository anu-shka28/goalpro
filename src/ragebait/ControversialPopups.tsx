import { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, MessageSquare, ThumbsDown, X } from 'lucide-react';
import {
  FAKE_DISAGREE_COMMENTS,
  HOT_TAKES,
  RANKING_SETS,
  SARCASTIC_OPINION_RATINGS,
  UNNECESSARY_POLLS,
  UNPOPULAR_OPINIONS,
} from '../utils/constants';

interface PopupItem {
  id: string;
  kind: 'opinion' | 'ranking' | 'hottake' | 'comments' | 'rate' | 'poll';
  x: number;
  y: number;
}

export function buildPopupPileup(): PopupItem[] {
  const kinds: PopupItem['kind'][] = ['opinion', 'ranking', 'hottake', 'comments', 'rate', 'poll'];
  const count = 4;
  return Array.from({ length: count }, (_, i) => ({
    id: `pop_${Date.now()}_${i}`,
    kind: kinds[(Math.floor(Math.random() * kinds.length) + i) % kinds.length],
    x: Math.max(16, Math.min(window.innerWidth - 340, 80 + i * 48 + Math.random() * 80)),
    y: Math.max(60, Math.min(window.innerHeight - 300, 70 + i * 36 + Math.random() * 60)),
  }));
}

export function ControversialPopups({
  popups,
  onClose,
}: {
  popups: PopupItem[];
  onClose: (id: string) => void;
}) {
  const [hotIdx, setHotIdx] = useState(0);
  const [rankSetIdx] = useState(() => Math.floor(Math.random() * RANKING_SETS.length));
  const [rankItems, setRankItems] = useState<string[]>(() => [...RANKING_SETS[rankSetIdx].items]);
  const [comments, setComments] = useState(FAKE_DISAGREE_COMMENTS.slice(0, 3));
  const [draftComment, setDraftComment] = useState('');
  const [opinionInput, setOpinionInput] = useState('');
  const [rating, setRating] = useState<string | null>(null);
  const [pollVoted, setPollVoted] = useState<string | null>(null);
  const [pollIdx] = useState(() => Math.floor(Math.random() * UNNECESSARY_POLLS.length));

  if (!popups.length) return null;

  const moveRank = (idx: number, dir: -1 | 1) => {
    const next = [...rankItems];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setRankItems(next);
  };

  return (
    <div className="fixed inset-0 z-[75] pointer-events-none">
      {popups.map((p, i) => (
        <motion.div
          key={p.id}
          drag
          dragMomentum={false}
          initial={{ opacity: 0, scale: 0.85, rotate: (i - 1.5) * 2 }}
          animate={{ opacity: 1, scale: 1, rotate: (i - 1.5) * 1.2 }}
          style={{ left: p.x, top: p.y, zIndex: 75 + i }}
          className="fixed w-80 max-w-[calc(100vw-2rem)] card border-2 border-primary p-4 pointer-events-auto shadow-2xl"
        >
          <div className="flex items-center justify-between mb-2 pb-2 border-b border-border cursor-move">
            <span className="text-xs font-extrabold uppercase tracking-wider text-primary flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" /> Totally Essential Popup
            </span>
            <button
              onClick={() => onClose(p.id)}
              className="p-1 rounded-lg hover:bg-danger/20 text-muted hover:text-danger"
              aria-label="Close popup"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {p.kind === 'opinion' && (
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm">Unpopular Opinion</p>
              <p className="card-subtle p-3 italic">“{UNPOPULAR_OPINIONS[i % UNPOPULAR_OPINIONS.length]}”</p>
              <button onClick={() => onClose(p.id)} className="btn-ghost w-full text-xs">Fine, whatever</button>
            </div>
          )}

          {p.kind === 'ranking' && (
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm">{RANKING_SETS[rankSetIdx].title}</p>
              <div className="space-y-1.5">
                {rankItems.map((item, idx) => (
                  <div key={item} className="card-subtle px-2.5 py-2 flex items-center justify-between">
                    <span className="font-semibold">#{idx + 1} {item}</span>
                    <div className="flex gap-1">
                      <button onClick={() => moveRank(idx, -1)} className="px-1.5 rounded bg-surface border border-border">↑</button>
                      <button onClick={() => moveRank(idx, 1)} className="px-1.5 rounded bg-surface border border-border">↓</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {p.kind === 'hottake' && (
            <div className="space-y-2.5 text-xs">
              <p className="font-bold text-sm">Hot Takes Generator</p>
              <p className="card-subtle p-3 font-medium">{HOT_TAKES[hotIdx % HOT_TAKES.length]}</p>
              <button onClick={() => setHotIdx((x) => x + 1)} className="btn-primary w-full text-xs">
                Generate Worse Take
              </button>
            </div>
          )}

          {p.kind === 'comments' && (
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> Comment Section</p>
              <div className="space-y-1.5 max-h-28 overflow-y-auto">
                {comments.map((c, idx) => (
                  <div key={idx} className="card-subtle p-2">
                    <span className="font-bold text-primary">{c.user}:</span> {c.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draftComment.trim()) return;
                  setComments((prev) => [
                    ...prev,
                    { user: 'You', text: draftComment.trim() },
                    { user: 'InstantHaterBot', text: 'Incorrect. Try studying instead.' },
                  ]);
                  setDraftComment('');
                }}
                className="flex gap-1.5"
              >
                <input
                  value={draftComment}
                  onChange={(e) => setDraftComment(e.target.value)}
                  placeholder="Share your opinion..."
                  className="input-field py-1.5 text-xs"
                />
                <button type="submit" className="btn-primary py-1.5 px-2.5 text-xs">Post</button>
              </form>
            </div>
          )}

          {p.kind === 'rate' && (
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm flex items-center gap-1"><ThumbsDown className="w-3.5 h-3.5" /> Rate My Opinion</p>
              <input
                value={opinionInput}
                onChange={(e) => setOpinionInput(e.target.value)}
                placeholder="Type any opinion..."
                className="input-field py-1.5 text-xs"
              />
              <button
                onClick={() =>
                  setRating(SARCASTIC_OPINION_RATINGS[Math.floor(Math.random() * SARCASTIC_OPINION_RATINGS.length)])
                }
                className="btn-primary w-full text-xs"
              >
                Judge Me
              </button>
              {rating && <p className="p-2 rounded-lg bg-danger/15 text-danger font-semibold">{rating}</p>}
            </div>
          )}

          {p.kind === 'poll' && (
            <div className="space-y-2 text-xs">
              <p className="font-bold text-sm">Unnecessary Poll</p>
              <p className="font-medium">{UNNECESSARY_POLLS[pollIdx].question}</p>
              {!pollVoted ? (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => setPollVoted(UNNECESSARY_POLLS[pollIdx].optionA)} className="btn-ghost text-xs">
                    {UNNECESSARY_POLLS[pollIdx].optionA}
                  </button>
                  <button onClick={() => setPollVoted(UNNECESSARY_POLLS[pollIdx].optionB)} className="btn-ghost text-xs">
                    {UNNECESSARY_POLLS[pollIdx].optionB}
                  </button>
                </div>
              ) : (
                <div className="card-subtle p-2.5 space-y-1">
                  <p className="font-bold text-danger">98% of students disagree with “{pollVoted}”.</p>
                  <div className="h-2 rounded-full bg-border overflow-hidden">
                    <div className="h-full bg-danger w-[98%]" />
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
