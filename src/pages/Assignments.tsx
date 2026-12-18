import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Paperclip, Plus, Trash2, Users } from 'lucide-react';
import { addDays, format } from 'date-fns';
import { useStore } from '../store/useStore';
import { AssignmentStatus, StoredFileMeta, TaskPriority } from '../types';
import { formatCountdown } from '../utils/date';
import { formatBytes, loadStoredFile, saveUploadedFile } from '../utils/fileStorage';
import { Modal } from '../components/ui/Modal';

export function Assignments() {
  const [searchParams] = useSearchParams();
  const focusId = searchParams.get('focus');

  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addAssignment = useStore((s) => s.addAssignment);
  const updateAssignment = useStore((s) => s.updateAssignment);
  const deleteAssignment = useStore((s) => s.deleteAssignment);
  const setAssignmentStatus = useStore((s) => s.setAssignmentStatus);
  const pushToast = useStore((s) => s.pushToast);

  // Live 1-second tick for countdowns
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const [modalOpen, setModalOpen] = useState(false);
  const [fileError, setFileError] = useState('');
  const [form, setForm] = useState({
    subjectId: '',
    title: '',
    description: '',
    deadline: format(addDays(new Date(), 3), "yyyy-MM-dd'T'HH:mm"),
    priority: 'High' as TaskPriority,
    status: 'Not Started' as AssignmentStatus,
    teamText: 'You',
    milestonesText: '',
    estimatedHours: 2,
    file: undefined as StoredFileMeta | undefined,
  });

  if (!data) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileError('');
    try {
      const meta = await saveUploadedFile(f);
      setForm((prev) => ({ ...prev, file: meta }));
      pushToast({ title: 'File attached', message: `${f.name} (${formatBytes(f.size)})`, type: 'success' });
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Failed to store file');
    }
  };

  const handleDownload = async (meta: StoredFileMeta) => {
    const b64 = await loadStoredFile(meta.storageKey);
    if (!b64) {
      pushToast({ title: 'File not found', message: 'It may have been cleared.', type: 'danger' });
      return;
    }
    const a = document.createElement('a');
    a.href = b64;
    a.download = meta.name;
    a.click();
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    addAssignment({
      subjectId: form.subjectId || data.subjects[0]?.id || '',
      title: form.title.trim(),
      description: form.description.trim(),
      deadline: new Date(form.deadline).toISOString(),
      priority: form.priority,
      status: form.status,
      teamMembers: form.teamText.split(',').map((s) => s.trim()).filter(Boolean),
      milestones: form.milestonesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((title, i) => ({ id: `ms_${Date.now()}_${i}`, title, completed: false })),
      file: form.file,
      estimatedHours: form.estimatedHours,
    });
    setModalOpen(false);
    setForm({
      ...form,
      title: '',
      description: '',
      milestonesText: '',
      file: undefined,
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Assignments & Projects</h1>
          <p className="text-xs text-muted">Live countdowns, milestones, team members & reference file uploads.</p>
        </div>
        <button
          onClick={() => {
            setForm((p) => ({ ...p, subjectId: data.subjects[0]?.id ?? '' }));
            setModalOpen(true);
          }}
          className="btn-primary text-xs"
        >
          <Plus className="w-4 h-4" /> New Assignment
        </button>
      </div>

      {data.assignments.length === 0 ? (
        <div className="card p-10 text-center text-sm text-muted">No assignments yet. Stay ahead and add one!</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {data.assignments.map((a) => {
            const sub = data.subjects.find((s) => s.id === a.subjectId);
            const cd = formatCountdown(a.deadline);
            const doneMs = a.milestones.filter((m) => m.completed).length;
            const isFocused = focusId === a.id;
            return (
              <div
                key={a.id}
                className={`card p-4 space-y-3 transition ${
                  isFocused ? 'ring-2 ring-primary' : ''
                } ${cd.overdue && a.status !== 'Submitted' && a.status !== 'Completed' ? 'border-danger/70' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold" style={{ color: sub?.color ?? 'var(--color-primary)' }}>
                      {sub?.code ?? 'PROJECT'} · {a.priority}
                    </span>
                    <h3 className="font-display font-bold text-base leading-snug">{a.title}</h3>
                  </div>
                  <button
                    onClick={() => deleteAssignment(a.id)}
                    className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Countdown */}
                <div className="card-subtle p-2.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted uppercase font-bold">Deadline Countdown</span>
                  <span
                    className={`font-mono text-xs font-extrabold ${
                      a.status === 'Submitted' || a.status === 'Completed'
                        ? 'text-success'
                        : cd.overdue
                        ? 'text-danger'
                        : cd.days === 0
                        ? 'text-warning'
                        : 'text-primary'
                    }`}
                  >
                    {a.status === 'Submitted' || a.status === 'Completed' ? '✅ Done' : cd.text}
                  </span>
                </div>

                <p className="text-xs text-muted">{a.description}</p>

                {/* Status & Estimate */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <select
                    value={a.status}
                    onChange={(e) => setAssignmentStatus(a.id, e.target.value as AssignmentStatus)}
                    className="input-field w-auto py-1.5 text-xs"
                  >
                    <option>Not Started</option>
                    <option>In Progress</option>
                    <option>Completed</option>
                    <option>Submitted</option>
                  </select>
                  <div className="flex items-center gap-3 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> {a.teamMembers.join(', ')}
                    </span>
                    {a.estimatedHours && <span>Est. {a.estimatedHours}h</span>}
                  </div>
                </div>

                {/* Milestones */}
                {a.milestones.length > 0 && (
                  <div className="pt-2 border-t border-border space-y-1.5">
                    <p className="text-[11px] font-bold text-muted">Milestones ({doneMs}/{a.milestones.length})</p>
                    {a.milestones.map((m) => (
                      <label key={m.id} className="flex items-center gap-2 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={m.completed}
                          onChange={() =>
                            updateAssignment(a.id, {
                              milestones: a.milestones.map((x) =>
                                x.id === m.id ? { ...x, completed: !x.completed } : x
                              ),
                            })
                          }
                          className="accent-primary"
                        />
                        <span className={m.completed ? 'line-through text-muted' : ''}>{m.title}</span>
                      </label>
                    ))}
                  </div>
                )}

                {a.file && (
                  <button
                    onClick={() => handleDownload(a.file!)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface-2 border border-border hover:border-primary text-xs transition"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Paperclip className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate">{a.file.name}</span>
                    </span>
                    <Download className="w-3.5 h-3.5 text-muted shrink-0" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Assignment / Project">
        <form onSubmit={handleCreate} className="space-y-3">
          <input required placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-field" />
          <textarea placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field min-h-[70px]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="input-field">
              <option value="">General / Project</option>
              {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })} className="input-field">
              <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="datetime-local" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="input-field" />
            <input type="number" step="0.5" min="0.5" placeholder="Est. hours" value={form.estimatedHours} onChange={(e) => setForm({ ...form, estimatedHours: Number(e.target.value) })} className="input-field" />
          </div>
          <input placeholder="Team members (comma separated)" value={form.teamText} onChange={(e) => setForm({ ...form, teamText: e.target.value })} className="input-field" />
          <textarea placeholder="Milestones (one per line)" value={form.milestonesText} onChange={(e) => setForm({ ...form, milestonesText: e.target.value })} className="input-field min-h-[60px]" />
          <div>
            <label className="text-xs font-semibold text-muted block mb-1">Reference File (max 2 MB, stored in IndexedDB)</label>
            <input type="file" onChange={handleFile} className="text-xs w-full" />
            {fileError && <p className="text-xs text-danger mt-1">{fileError}</p>}
            {form.file && <p className="text-xs text-success mt-1">Attached: {form.file.name}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Create</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
