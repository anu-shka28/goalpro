import { useMemo, useState } from 'react';
import { Download, ExternalLink, Link2, Paperclip, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { StoredFileMeta } from '../types';
import { formatBytes, loadStoredFile, saveUploadedFile } from '../utils/fileStorage';
import { Modal } from '../components/ui/Modal';

export function NotesResources() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addNote = useStore((s) => s.addNote);
  const updateNote = useStore((s) => s.updateNote);
  const deleteNote = useStore((s) => s.deleteNote);
  const addLink = useStore((s) => s.addLink);
  const deleteLink = useStore((s) => s.deleteLink);
  const pushToast = useStore((s) => s.pushToast);

  const [folder, setFolder] = useState('all');
  const [query, setQuery] = useState('');
  const [noteModal, setNoteModal] = useState(false);
  const [linkModal, setLinkModal] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [nForm, setNForm] = useState({
    title: '',
    content: '',
    subjectId: '',
    tagsText: '',
    pinned: false,
    file: undefined as StoredFileMeta | undefined,
  });
  const [lForm, setLForm] = useState({ title: '', url: '', subjectId: '', description: '' });

  const filteredNotes = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.notes
      .filter((n) => folder === 'all' || n.subjectId === folder)
      .filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q)))
      .slice()
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt.localeCompare(a.updatedAt));
  }, [data, folder, query]);

  if (!data) return null;

  const filteredLinks = data.links.filter((l) => folder === 'all' || l.subjectId === folder);

  const openNewNote = () => {
    setEditId(null);
    setPreviewMode(false);
    setNForm({ title: '', content: '', subjectId: data.subjects[0]?.id ?? '', tagsText: '', pinned: false, file: undefined });
    setNoteModal(true);
  };

  const openEditNote = (n: (typeof data.notes)[number]) => {
    setEditId(n.id);
    setPreviewMode(false);
    setNForm({
      title: n.title,
      content: n.content,
      subjectId: n.subjectId,
      tagsText: n.tags.join(', '),
      pinned: n.pinned,
      file: n.file,
    });
    setNoteModal(true);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const meta = await saveUploadedFile(f);
      setNForm((p) => ({ ...p, file: meta }));
      pushToast({ title: 'Attached', message: `${f.name} (${formatBytes(f.size)})`, type: 'success' });
    } catch (err) {
      pushToast({ title: 'Upload failed', message: err instanceof Error ? err.message : 'Too large', type: 'danger' });
    }
  };

  const downloadMeta = async (meta: StoredFileMeta) => {
    const b64 = await loadStoredFile(meta.storageKey);
    if (!b64) return;
    const a = document.createElement('a');
    a.href = b64;
    a.download = meta.name;
    a.click();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Notes & Resources</h1>
          <p className="text-xs text-muted">Subject-wise folders, pinned markdown notes, PDFs & saved links.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { setLForm({ title: '', url: '', subjectId: data.subjects[0]?.id ?? '', description: '' }); setLinkModal(true); }} className="btn-ghost text-xs">
            <Link2 className="w-4 h-4" /> Save Link
          </button>
          <button onClick={openNewNote} className="btn-primary text-xs">
            <Plus className="w-4 h-4" /> New Note
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes or tags..."
            className="input-field pl-9 py-2 text-xs"
          />
        </div>
        <button
          onClick={() => setFolder('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
            folder === 'all' ? 'bg-primary text-white border-primary' : 'bg-surface-2 border-border text-muted'
          }`}
        >
          All Folders
        </button>
        {data.subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => setFolder(s.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              folder === s.id ? 'bg-primary text-white border-primary' : 'bg-surface-2 border-border text-muted'
            }`}
          >
            {s.code}
          </button>
        ))}
      </div>

      {/* Notes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredNotes.map((n) => {
          const sub = data.subjects.find((s) => s.id === n.subjectId);
          return (
            <div key={n.id} className={`card p-4 flex flex-col gap-2.5 ${n.pinned ? 'border-primary/70' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold" style={{ color: sub?.color ?? 'var(--color-muted)' }}>
                    {sub?.code ?? 'GENERAL'}
                  </span>
                  <h3 className="font-bold text-sm truncate">{n.title}</h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => updateNote(n.id, { pinned: !n.pinned })}
                    className={`p-1 rounded-lg ${n.pinned ? 'text-primary' : 'text-muted hover:text-text'}`}
                    title="Pin note"
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => deleteNote(n.id)} className="p-1 rounded-lg text-muted hover:text-danger">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <p
                onClick={() => openEditNote(n)}
                className="text-xs text-muted line-clamp-4 whitespace-pre-line cursor-pointer flex-1"
              >
                {n.content}
              </p>
              <div className="flex flex-wrap gap-1">
                {n.tags.map((t) => (
                  <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-surface-2 text-primary">#{t}</span>
                ))}
              </div>
              {n.file && (
                <button
                  onClick={() => downloadMeta(n.file!)}
                  className="flex items-center gap-2 text-[11px] px-2.5 py-1.5 rounded-lg bg-surface-2 border border-border hover:border-primary"
                >
                  <Paperclip className="w-3 h-3 text-primary" />
                  <span className="truncate flex-1 text-left">{n.file.name}</span>
                  <Download className="w-3 h-3" />
                </button>
              )}
              <button onClick={() => openEditNote(n)} className="text-xs font-semibold text-primary hover:underline text-left">
                Open / Edit
              </button>
            </div>
          );
        })}
        {filteredNotes.length === 0 && (
          <div className="card p-10 text-center text-sm text-muted col-span-full">No notes yet.</div>
        )}
      </div>

      {/* Saved Links */}
      <div className="card p-4 space-y-3">
        <h2 className="font-bold text-sm flex items-center gap-2">
          <Link2 className="w-4 h-4 text-accent" /> Saved External Resources ({filteredLinks.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {filteredLinks.map((l) => (
            <div key={l.id} className="card-subtle p-3 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <a
                  href={l.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-semibold text-accent hover:underline inline-flex items-center gap-1"
                >
                  {l.title} <ExternalLink className="w-3 h-3" />
                </a>
                <p className="text-xs text-muted mt-0.5">{l.description || l.url}</p>
              </div>
              <button onClick={() => deleteLink(l.id)} className="text-muted hover:text-danger">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          {filteredLinks.length === 0 && <p className="text-xs text-muted">No saved links in this folder.</p>}
        </div>
      </div>

      {/* Note Editor Modal */}
      <Modal open={noteModal} onClose={() => setNoteModal(false)} title={editId ? 'Edit Note' : 'New Note'} maxWidth="max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!nForm.title.trim()) return;
            const payload = {
              title: nForm.title.trim(),
              content: nForm.content,
              subjectId: nForm.subjectId,
              tags: nForm.tagsText.split(',').map((t) => t.trim()).filter(Boolean),
              pinned: nForm.pinned,
              file: nForm.file,
            };
            if (editId) updateNote(editId, payload);
            else addNote(payload);
            setNoteModal(false);
          }}
          className="space-y-3"
        >
          <input required placeholder="Note title" value={nForm.title} onChange={(e) => setNForm({ ...nForm, title: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <select value={nForm.subjectId} onChange={(e) => setNForm({ ...nForm, subjectId: e.target.value })} className="input-field">
              <option value="">General Folder</option>
              {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input placeholder="Tags (comma separated)" value={nForm.tagsText} onChange={(e) => setNForm({ ...nForm, tagsText: e.target.value })} className="input-field" />
          </div>
          <div className="flex justify-between items-center text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={nForm.pinned} onChange={(e) => setNForm({ ...nForm, pinned: e.target.checked })} className="accent-primary" />
              Pin to top
            </label>
            <button type="button" onClick={() => setPreviewMode((p) => !p)} className="text-primary font-semibold hover:underline">
              {previewMode ? 'Edit Markdown' : 'Preview'}
            </button>
          </div>
          {previewMode ? (
            <div className="card-subtle p-4 min-h-[180px] text-sm whitespace-pre-line">{nForm.content}</div>
          ) : (
            <textarea
              placeholder="Write your note (markdown supported)..."
              value={nForm.content}
              onChange={(e) => setNForm({ ...nForm, content: e.target.value })}
              className="input-field min-h-[180px] font-mono text-xs"
            />
          )}
          <div>
            <label className="text-xs text-muted block mb-1">Attach PDF / Reference (max 2 MB)</label>
            <input type="file" onChange={handleFile} className="text-xs w-full" />
            {nForm.file && <p className="text-xs text-success mt-1">Attached: {nForm.file.name}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNoteModal(false)} className="btn-ghost">Cancel</button>
            <button type="submit" className="btn-primary">Save Note</button>
          </div>
        </form>
      </Modal>

      {/* Link Modal */}
      <Modal open={linkModal} onClose={() => setLinkModal(false)} title="Save Resource Link">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!lForm.title.trim() || !lForm.url.trim()) return;
            addLink({
              ...lForm,
              url: lForm.url.startsWith('http') ? lForm.url : `https://${lForm.url}`,
            });
            setLinkModal(false);
          }}
          className="space-y-3"
        >
          <input required placeholder="Title" value={lForm.title} onChange={(e) => setLForm({ ...lForm, title: e.target.value })} className="input-field" />
          <input required placeholder="URL (e.g. https://visualgo.net)" value={lForm.url} onChange={(e) => setLForm({ ...lForm, url: e.target.value })} className="input-field" />
          <select value={lForm.subjectId} onChange={(e) => setLForm({ ...lForm, subjectId: e.target.value })} className="input-field">
            <option value="">General</option>
            {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input placeholder="Short description" value={lForm.description} onChange={(e) => setLForm({ ...lForm, description: e.target.value })} className="input-field" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setLinkModal(false)} className="btn-ghost">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
