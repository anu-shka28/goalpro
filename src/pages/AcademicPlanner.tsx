import { useState } from 'react';
import { BookOpen, Calculator, Check, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { DAYS_OF_WEEK, SUBJECT_COLORS } from '../utils/constants';
import { DayOfWeek } from '../types';
import { Modal } from '../components/ui/Modal';

export function AcademicPlanner() {
  const data = useStore((s) => (s.activeUserId ? s.userDataMap[s.activeUserId] : null));
  const addSubject = useStore((s) => s.addSubject);
  const deleteSubject = useStore((s) => s.deleteSubject);
  const markAttendance = useStore((s) => s.markAttendance);
  const toggleSyllabusChapter = useStore((s) => s.toggleSyllabusChapter);
  const addSyllabusChapter = useStore((s) => s.addSyllabusChapter);
  const addLectureSlot = useStore((s) => s.addLectureSlot);
  const deleteLectureSlot = useStore((s) => s.deleteLectureSlot);
  const addExam = useStore((s) => s.addExam);
  const deleteExam = useStore((s) => s.deleteExam);
  const setAttendanceTarget = useStore((s) => s.setAttendanceTarget);

  const [tab, setTab] = useState<'subjects' | 'timetable' | 'exams' | 'attendance'>('subjects');
  const [subModal, setSubModal] = useState(false);
  const [slotModal, setSlotModal] = useState(false);
  const [examModal, setExamModal] = useState(false);

  const [newSub, setNewSub] = useState({ name: '', code: '', teacher: '', attended: 0, conducted: 0 });
  const [newChapter, setNewChapter] = useState<Record<string, string>>({});
  const [newSlot, setNewSlot] = useState({
    subjectId: '',
    day: 'Mon' as DayOfWeek,
    startTime: '09:00',
    endTime: '10:00',
    room: 'LH-101',
    type: 'Lecture' as 'Lecture' | 'Lab' | 'Tutorial',
  });
  const [newExam, setNewExam] = useState({ subjectId: '', title: '', date: '', time: '09:30 AM', room: 'Hall A', syllabusNote: '' });

  // Standalone Attendance Calculator inputs
  const [calcAttended, setCalcAttended] = useState(18);
  const [calcConducted, setCalcConducted] = useState(25);

  if (!data) return null;

  const target = data.attendanceTarget;
  const calcStats = (att: number, cond: number, tgt: number) => {
    const pct = cond > 0 ? (att / cond) * 100 : 100;
    const t = tgt / 100;
    if (pct < tgt) {
      const need = Math.max(0, Math.ceil((t * cond - att) / (1 - t)));
      return { pct, status: 'below' as const, count: need };
    }
    const skip = Math.max(0, Math.floor((att - t * cond) / t));
    return { pct, status: 'safe' as const, count: skip };
  };

  const standalone = calcStats(calcAttended, calcConducted, target);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Academic Planner</h1>
          <p className="text-xs text-muted">Subjects, timetable, labs, exams, syllabus & attendance calculator.</p>
        </div>
        <div className="flex flex-wrap gap-1.5 bg-surface-2 p-1 rounded-xl border border-border">
          {[
            { id: 'subjects', label: 'Subjects & Syllabus' },
            { id: 'timetable', label: 'Timetable & Labs' },
            { id: 'exams', label: 'Upcoming Exams' },
            { id: 'attendance', label: 'Attendance Calc' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id ? 'bg-primary text-white' : 'text-muted hover:text-text'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SUBJECTS & SYLLABUS */}
      {tab === 'subjects' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setSubModal(true)} className="btn-primary text-xs">
              <Plus className="w-4 h-4" /> Add Subject
            </button>
          </div>
          {data.subjects.length === 0 ? (
            <div className="card p-10 text-center text-sm text-muted">No subjects yet. Add your first subject!</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {data.subjects.map((sub) => {
                const done = sub.syllabus.filter((c) => c.completed).length;
                const sylPct = sub.syllabus.length ? Math.round((done / sub.syllabus.length) * 100) : 0;
                const att = calcStats(sub.attended, sub.conducted, target);
                return (
                  <div key={sub.id} className="card p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-3.5 h-10 rounded-full" style={{ backgroundColor: sub.color }} />
                        <div>
                          <h3 className="font-bold text-sm">{sub.name}</h3>
                          <p className="text-xs text-muted">{sub.code} · {sub.teacher}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => deleteSubject(sub.id)}
                        className="p-1.5 rounded-lg text-muted hover:text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Progress bars */}
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="card-subtle p-2.5">
                        <div className="flex justify-between mb-1">
                          <span className="text-muted">Syllabus</span>
                          <span className="font-bold">{sylPct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-border overflow-hidden">
                          <div className="h-full bg-primary transition-all" style={{ width: `${sylPct}%` }} />
                        </div>
                      </div>
                      <div className="card-subtle p-2.5">
                        <div className="flex justify-between mb-1">
                          <span className="text-muted">Attendance</span>
                          <span className={`font-bold ${att.status === 'below' ? 'text-danger' : 'text-success'}`}>
                            {att.pct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-border overflow-hidden">
                          <div
                            className={`h-full transition-all ${att.status === 'below' ? 'bg-danger' : 'bg-success'}`}
                            style={{ width: `${Math.min(100, att.pct)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quick attendance mark */}
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted">{sub.attended}/{sub.conducted} lectures</span>
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => markAttendance(sub.id, 'present')}
                          className="px-2.5 py-1 rounded-lg bg-success/15 text-success font-semibold flex items-center gap-1 hover:bg-success/25"
                        >
                          <Check className="w-3 h-3" /> Present
                        </button>
                        <button
                          onClick={() => markAttendance(sub.id, 'absent')}
                          className="px-2.5 py-1 rounded-lg bg-danger/15 text-danger font-semibold flex items-center gap-1 hover:bg-danger/25"
                        >
                          <X className="w-3 h-3" /> Absent
                        </button>
                      </div>
                    </div>

                    {/* Syllabus checklist */}
                    <div className="pt-2 border-t border-border space-y-1.5">
                      <p className="text-[11px] font-bold text-muted uppercase flex items-center gap-1">
                        <BookOpen className="w-3 h-3" /> Chapters ({done}/{sub.syllabus.length})
                      </p>
                      {sub.syllabus.map((ch) => (
                        <label key={ch.id} className="flex items-center gap-2 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={ch.completed}
                            onChange={() => toggleSyllabusChapter(sub.id, ch.id)}
                            className="accent-primary"
                          />
                          <span className={ch.completed ? 'line-through text-muted' : ''}>{ch.title}</span>
                        </label>
                      ))}
                      <div className="flex gap-2 pt-1">
                        <input
                          placeholder="Add chapter..."
                          value={newChapter[sub.id] ?? ''}
                          onChange={(e) => setNewChapter({ ...newChapter, [sub.id]: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                        <button
                          onClick={() => {
                            const val = (newChapter[sub.id] ?? '').trim();
                            if (!val) return;
                            addSyllabusChapter(sub.id, val);
                            setNewChapter({ ...newChapter, [sub.id]: '' });
                          }}
                          className="btn-ghost py-1.5 text-xs"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TIMETABLE & LABS */}
      {tab === 'timetable' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setNewSlot({ ...newSlot, subjectId: data.subjects[0]?.id ?? '' });
                setSlotModal(true);
              }}
              className="btn-primary text-xs"
              disabled={!data.subjects.length}
            >
              <Plus className="w-4 h-4" /> Add Lecture / Lab
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DAYS_OF_WEEK.map((day) => {
              const slots = data.timetable
                .filter((s) => s.day === day)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <div key={day} className="card p-3 space-y-2">
                  <h3 className="font-bold text-sm border-b border-border pb-2">{day}</h3>
                  {slots.length === 0 ? (
                    <p className="text-xs text-muted py-4 text-center">No lectures</p>
                  ) : (
                    slots.map((slot) => {
                      const sub = data.subjects.find((s) => s.id === slot.subjectId);
                      return (
                        <div key={slot.id} className="card-subtle p-2.5 flex items-start justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold" style={{ color: sub?.color }}>{sub?.name ?? 'Subject'}</p>
                            <p className="text-muted mt-0.5">
                              {slot.startTime}–{slot.endTime} · {slot.room}
                            </p>
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-surface text-[10px] font-semibold">
                              {slot.type}
                            </span>
                          </div>
                          <button
                            onClick={() => deleteLectureSlot(slot.id)}
                            className="text-muted hover:text-danger"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* UPCOMING EXAMS */}
      {tab === 'exams' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => {
                setNewExam({ ...newExam, subjectId: data.subjects[0]?.id ?? '' });
                setExamModal(true);
              }}
              className="btn-primary text-xs"
              disabled={!data.subjects.length}
            >
              <Plus className="w-4 h-4" /> Add Exam
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.exams.map((ex) => {
              const sub = data.subjects.find((s) => s.id === ex.subjectId);
              return (
                <div key={ex.id} className="card p-4 space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <span className="text-[11px] font-bold" style={{ color: sub?.color }}>{sub?.code}</span>
                      <h3 className="font-bold text-sm">{ex.title}</h3>
                    </div>
                    <button onClick={() => deleteExam(ex.id)} className="text-muted hover:text-danger">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-muted">{ex.date} at {ex.time} · {ex.room}</p>
                  <p className="text-xs bg-surface-2 rounded-lg p-2">{ex.syllabusNote || 'Full syllabus'}</p>
                </div>
              );
            })}
            {data.exams.length === 0 && <p className="text-sm text-muted col-span-full text-center py-8">No upcoming exams listed.</p>}
          </div>
        </div>
      )}

      {/* ATTENDANCE CALCULATOR */}
      {tab === 'attendance' && (
        <div className="space-y-4">
          <div className="card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-primary" />
                <h2 className="font-display font-bold text-lg">Interactive Attendance Calculator</h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <label className="text-muted font-semibold">Target %:</label>
                <input
                  type="number"
                  min={50}
                  max={99}
                  value={target}
                  onChange={(e) => setAttendanceTarget(Number(e.target.value) || 75)}
                  className="input-field w-20 py-1 text-center"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-muted font-semibold">Lectures Attended</label>
                <input
                  type="number"
                  min={0}
                  value={calcAttended}
                  onChange={(e) => setCalcAttended(Math.max(0, Number(e.target.value)))}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs text-muted font-semibold">Total Lectures Conducted</label>
                <input
                  type="number"
                  min={0}
                  value={calcConducted}
                  onChange={(e) => setCalcConducted(Math.max(0, Number(e.target.value)))}
                  className="input-field mt-1"
                />
              </div>
            </div>

            <div
              className={`p-4 rounded-xl border ${
                standalone.status === 'below'
                  ? 'border-danger/60 bg-danger/10 text-danger'
                  : 'border-success/60 bg-success/10 text-success'
              }`}
            >
              <p className="font-display text-2xl font-extrabold">
                Current: {standalone.pct.toFixed(1)}%
              </p>
              <p className="text-sm font-medium mt-1">
                {standalone.status === 'below'
                  ? `You must attend the next ${standalone.count} consecutive class(es) to reach ${target}%.`
                  : `You can safely skip up to ${standalone.count} upcoming class(es) and stay at or above ${target}%.`}
              </p>
            </div>
          </div>

          {/* Per-subject breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.subjects.map((sub) => {
              const s = calcStats(sub.attended, sub.conducted, target);
              return (
                <div key={sub.id} className="card p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-sm">{sub.name}</p>
                    <p className="text-xs text-muted">{sub.attended} / {sub.conducted} classes</p>
                    <p className={`text-xs font-semibold mt-1 ${s.status === 'below' ? 'text-danger' : 'text-success'}`}>
                      {s.status === 'below'
                        ? `Attend next ${s.count} class(es)`
                        : `Safe to skip ${s.count} class(es)`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`font-display text-2xl font-extrabold ${s.status === 'below' ? 'text-danger' : 'text-success'}`}>
                      {s.pct.toFixed(1)}%
                    </p>
                    <div className="flex gap-1 mt-1">
                      <button onClick={() => markAttendance(sub.id, 'present')} className="btn-ghost py-1 px-2 text-[11px]">+P</button>
                      <button onClick={() => markAttendance(sub.id, 'absent')} className="btn-ghost py-1 px-2 text-[11px]">+A</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      <Modal open={subModal} onClose={() => setSubModal(false)} title="Add Subject">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSub.name.trim()) return;
            addSubject({
              name: newSub.name.trim(),
              code: newSub.code.trim() || 'SUB',
              teacher: newSub.teacher.trim() || 'TBA',
              color: SUBJECT_COLORS[data.subjects.length % SUBJECT_COLORS.length],
              attended: newSub.attended,
              conducted: Math.max(newSub.attended, newSub.conducted),
              syllabus: [],
            });
            setNewSub({ name: '', code: '', teacher: '', attended: 0, conducted: 0 });
            setSubModal(false);
          }}
          className="space-y-3"
        >
          <input required placeholder="Subject Name" value={newSub.name} onChange={(e) => setNewSub({ ...newSub, name: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Code (e.g. CS301)" value={newSub.code} onChange={(e) => setNewSub({ ...newSub, code: e.target.value })} className="input-field" />
            <input placeholder="Teacher Name" value={newSub.teacher} onChange={(e) => setNewSub({ ...newSub, teacher: e.target.value })} className="input-field" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="number" min={0} placeholder="Attended" value={newSub.attended} onChange={(e) => setNewSub({ ...newSub, attended: Number(e.target.value) })} className="input-field" />
            <input type="number" min={0} placeholder="Conducted" value={newSub.conducted} onChange={(e) => setNewSub({ ...newSub, conducted: Number(e.target.value) })} className="input-field" />
          </div>
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setSubModal(false)} className="btn-ghost">Cancel</button><button type="submit" className="btn-primary">Add</button></div>
        </form>
      </Modal>

      {/* Add Lecture Modal */}
      <Modal open={slotModal} onClose={() => setSlotModal(false)} title="Add Lecture / Lab">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSlot.subjectId) return;
            addLectureSlot(newSlot);
            setSlotModal(false);
          }}
          className="space-y-3"
        >
          <select value={newSlot.subjectId} onChange={(e) => setNewSlot({ ...newSlot, subjectId: e.target.value })} className="input-field">
            {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <select value={newSlot.day} onChange={(e) => setNewSlot({ ...newSlot, day: e.target.value as DayOfWeek })} className="input-field">
              {DAYS_OF_WEEK.map((d) => <option key={d}>{d}</option>)}
            </select>
            <select value={newSlot.type} onChange={(e) => setNewSlot({ ...newSlot, type: e.target.value as 'Lecture' | 'Lab' | 'Tutorial' })} className="input-field">
              <option>Lecture</option><option>Lab</option><option>Tutorial</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="time" value={newSlot.startTime} onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })} className="input-field" />
            <input type="time" value={newSlot.endTime} onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })} className="input-field" />
          </div>
          <input placeholder="Room / Lab" value={newSlot.room} onChange={(e) => setNewSlot({ ...newSlot, room: e.target.value })} className="input-field" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setSlotModal(false)} className="btn-ghost">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>

      {/* Add Exam Modal */}
      <Modal open={examModal} onClose={() => setExamModal(false)} title="Add Exam">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newExam.title.trim()) return;
            addExam(newExam);
            setExamModal(false);
          }}
          className="space-y-3"
        >
          <select value={newExam.subjectId} onChange={(e) => setNewExam({ ...newExam, subjectId: e.target.value })} className="input-field">
            {data.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input required placeholder="Exam Title" value={newExam.title} onChange={(e) => setNewExam({ ...newExam, title: e.target.value })} className="input-field" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="date" value={newExam.date} onChange={(e) => setNewExam({ ...newExam, date: e.target.value })} className="input-field" />
            <input placeholder="Time" value={newExam.time} onChange={(e) => setNewExam({ ...newExam, time: e.target.value })} className="input-field" />
          </div>
          <input placeholder="Room" value={newExam.room} onChange={(e) => setNewExam({ ...newExam, room: e.target.value })} className="input-field" />
          <input placeholder="Syllabus Note" value={newExam.syllabusNote} onChange={(e) => setNewExam({ ...newExam, syllabusNote: e.target.value })} className="input-field" />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setExamModal(false)} className="btn-ghost">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
