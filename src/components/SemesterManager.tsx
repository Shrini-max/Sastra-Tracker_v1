import { useState } from 'react';
import { AppData, Course, Semester } from '../types';
import { calculateSGPA, getGradeFromMarks, getGradeFromPoints, getGpaColor, uid, cn } from '../lib/utils';
import { GRADE_SCALE } from '../constants';
import { Plus, Trash2, Edit3, Check, X, Save, CheckSquare, Square } from 'lucide-react';

interface SemesterManagerProps {
  data: AppData;
  onUpdate: (data: Partial<AppData>) => void;
}

export default function SemesterManager({ data, onUpdate }: SemesterManagerProps) {
  const [selectedSem, setSelectedSem] = useState('Semester 1');
  const [courses, setCourses] = useState<Course[]>([]);
  const [editingSemId, setEditingSemId] = useState<string | null>(null);
  const [editMode, setEditMode] = useState<'single' | 'bulk'>('single');
  const [bulkText, setBulkText] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [courseInput, setCourseInput] = useState({
    name: '',
    credits: 3,
    mode: 'marks' as 'marks' | 'grade',
    marks: '',
    pt: 10
  });

  const handleAddCourse = () => {
    if (!courseInput.name.trim()) return;
    
    let pt = courseInput.pt;
    let marks = null;
    let grade = '';

    if (courseInput.mode === 'marks') {
      const m = parseFloat(courseInput.marks) || 0;
      const g = getGradeFromMarks(m);
      pt = g.p;
      marks = m;
      grade = g.g;
    } else {
      const g = getGradeFromPoints(pt);
      grade = g.g;
    }

    const newCourse: Course = {
      id: uid(),
      name: courseInput.name,
      credits: courseInput.credits,
      pt,
      marks,
      grade
    };

    setCourses([...courses, newCourse]);
    setCourseInput({ ...courseInput, name: '', marks: '' });
  };

  const handleBulkAdd = () => {
    const lines = bulkText.split('\n').filter(l => l.trim());
    const newCourses: Course[] = [];

    lines.forEach(line => {
      const parts = line.split(/[,|\t]/).map(p => p.trim());
      if (parts.length >= 2) {
        const name = parts[0];
        const credits = parseInt(parts[1]) || 0;
        let pt = 10; // Default to S Grade
        let grade = 'S';

        if (parts.length >= 3) {
          const gInput = parts[2].toUpperCase();
          const found = GRADE_SCALE.find(g => g.g === gInput || g.p.toString() === gInput);
          if (found) {
            pt = found.p;
            grade = found.g;
          }
        }

        newCourses.push({
          id: uid(),
          name,
          credits,
          pt,
          grade,
          marks: null
        });
      }
    });

    if (newCourses.length > 0) {
      setCourses([...courses, ...newCourses]);
      setBulkText('');
      setEditMode('single');
    }
  };

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    if (selectedIds.size === courses.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(courses.map(c => c.id)));
  };

  const bulkDelete = () => {
    setCourses(courses.filter(c => !selectedIds.has(c.id)));
    setSelectedIds(new Set());
  };

  const bulkSetCredits = (val: number) => {
    setCourses(courses.map(c => selectedIds.has(c.id) ? { ...c, credits: val } : c));
  };

  const bulkSetGrade = (pt: number) => {
    const g = getGradeFromPoints(pt);
    setCourses(courses.map(c => selectedIds.has(c.id) ? { ...c, grade: g.g, pt, marks: null } : c));
  };

  const removeCourse = (id: string) => setCourses(courses.filter(c => c.id !== id));

  const saveSemester = () => {
    if (courses.length === 0) return;
    
    const newSem: Semester = {
      id: editingSemId || uid(),
      name: selectedSem,
      courses,
      sgpa: calculateSGPA(courses),
      tc: courses.reduce((acc, c) => acc + c.credits, 0)
    };

    const existingIdx = data.semesters.findIndex(s => s.id === newSem.id);
    let newSemesters = [...data.semesters];
    
    if (existingIdx >= 0) {
      newSemesters[existingIdx] = newSem;
    } else {
      // If name matches but ID differs, replace it (upsert by name)
      const nameMatchIdx = newSemesters.findIndex(s => s.name === selectedSem);
      if (nameMatchIdx >= 0) {
        newSemesters[nameMatchIdx] = newSem;
      } else {
        newSemesters.push(newSem);
      }
    }

    // Sort by semester number
    newSemesters.sort((a, b) => {
      const numA = parseInt(a.name.match(/\d+/)?.[0] || '0');
      const numB = parseInt(b.name.match(/\d+/)?.[0] || '0');
      return numA - numB;
    });

    onUpdate({ semesters: newSemesters });
    setCourses([]);
    setEditingSemId(null);
  };

  const loadForEdit = (sem: Semester) => {
    setEditingSemId(sem.id);
    setSelectedSem(sem.name);
    setCourses([...sem.courses]);
  };

  const sgpa = calculateSGPA(courses);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Panel: Settings & Add */}
        <div className="lg:col-span-4 space-y-8">
          <div className="glass-card rounded-none p-10 shadow-2xl shadow-brand/5 relative overflow-hidden group">
            <h3 className="text-[10px] font-black text-slate-500 uppercase mb-8 flex items-center gap-3 tracking-[0.4em] neon-text">
              <span className="w-6 h-6 bg-brand/10 text-brand rounded-none flex items-center justify-center text-[10px] font-black border border-brand/20">01</span>
              Timeline Scope
            </h3>
            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Selected Milestone</label>
                <select 
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(e.target.value)}
                  className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 transition-all appearance-none font-mono"
                >
                  {Array.from({ length: 12 }, (_, i) => `Semester ${i + 1}`).map(s => (
                    <option key={s} value={s} className="bg-black">{s.toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-none p-10 shadow-2xl shadow-brand/5 relative overflow-hidden group">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-3 tracking-[0.4em] neon-text">
                <span className="w-6 h-6 bg-brand/10 text-brand rounded-none flex items-center justify-center text-[10px] font-black border border-brand/20">02</span>
                Course Entry
              </h3>
              <div className="flex bg-white/5 p-1 rounded-none border border-white/5">
                <button 
                  onClick={() => setEditMode('single')}
                  className={cn(
                    "px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-none transition-all",
                    editMode === 'single' ? "bg-brand text-white shadow-xl neon-text" : "text-slate-500"
                  )}
                >
                  Manual
                </button>
                <button 
                  onClick={() => setEditMode('bulk')}
                  className={cn(
                    "px-4 py-2 text-[10px] font-black uppercase tracking-widest rounded-none transition-all",
                    editMode === 'bulk' ? "bg-brand text-white shadow-xl neon-text" : "text-slate-500"
                  )}
                >
                  Power
                </button>
              </div>
            </div>

            {editMode === 'single' ? (
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Entity Identity</label>
                  <input 
                    type="text" 
                    value={courseInput.name}
                    onChange={(e) => setCourseInput({...courseInput, name: e.target.value})}
                    placeholder="E.G. DISTRIBUTED COMPUTING"
                    className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 placeholder:text-slate-800 transition-all font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Weightage</label>
                    <input 
                      type="number" 
                      value={courseInput.credits}
                      onChange={(e) => setCourseInput({...courseInput, credits: parseInt(e.target.value) || 0})}
                      className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand transition-all font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Metric</label>
                    <select 
                      value={courseInput.mode}
                      onChange={(e) => setCourseInput({...courseInput, mode: e.target.value as any})}
                      className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand transition-all appearance-none font-mono"
                    >
                      <option value="marks" className="bg-black">RAW SCORE</option>
                      <option value="grade" className="bg-black">GRADE PT</option>
                    </select>
                  </div>
                </div>
                {courseInput.mode === 'marks' ? (
                  <div>
                    <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Performance (0-100)</label>
                    <div className="relative group">
                      <input 
                        type="number" 
                        value={courseInput.marks}
                        onChange={(e) => setCourseInput({...courseInput, marks: e.target.value})}
                        className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-6xl font-display font-black text-brand focus:bg-brand/10 neon-text transition-all font-mono"
                        placeholder="00"
                      />
                      {courseInput.marks && (
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 pointer-events-none">
                          <span className="text-[11px] font-black uppercase tracking-[0.2em] px-4 py-2 bg-black border border-brand/20 neon-text">
                            {getGradeFromMarks(parseFloat(courseInput.marks)).g}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Expected Level</label>
                    <select 
                      value={courseInput.pt}
                      onChange={(e) => setCourseInput({...courseInput, pt: parseInt(e.target.value)})}
                      className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand transition-all appearance-none font-mono"
                    >
                      {GRADE_SCALE.map(g => (
                        <option key={g.p} value={g.p} className="bg-black">{g.g} ({g.p} POINTS)</option>
                      ))}
                    </select>
                  </div>
                )}
                <button 
                  onClick={handleAddCourse}
                  className="w-full py-5 bg-brand hover:bg-brand-dark text-white rounded-none text-[11px] font-black uppercase tracking-[0.4em] transition-all shadow-2xl shadow-brand/20 hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 neon-text"
                >
                  <Plus className="w-5 h-5" /> Add Course Entry
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-3 block px-1 opacity-60">Matrix Parser</label>
                  <p className="text-[10px] font-black text-slate-600 mb-4 px-1 uppercase tracking-widest leading-none">Format: [NAME, CREDITS, GRADE]</p>
                  <textarea 
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={"PHYSICS, 4, S\nCALCULUS, 3, A"}
                    className="w-full bg-white/5 border border-brand/20 rounded-none px-8 py-8 text-sm font-mono h-64 resize-none transition-all text-slate-200 focus:border-brand focus:bg-brand/5 placeholder:text-slate-900"
                  />
                </div>
                <button 
                  onClick={handleBulkAdd}
                  className="w-full py-5 bg-brand hover:bg-brand-dark text-white rounded-none text-[11px] font-black uppercase tracking-[0.4em] transition-all shadow-2xl shadow-brand/20 hover:scale-[1.02] active:scale-95 neon-text"
                >
                  Execute Batch Import
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: List & Review */}
        <div className="lg:col-span-8 space-y-8">
          <div className="glass-card rounded-none p-10 min-h-[600px] flex flex-col shadow-2xl shadow-brand/5 relative overflow-hidden group">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-8 mb-10">
              <div className="flex items-center gap-8">
                <h3 className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-4 tracking-[0.6em] neon-text leading-none">
                  Active Workspace
                </h3>
                {courses.length > 0 && (
                  <button 
                    onClick={selectAll}
                    className="bg-white/5 px-4 py-2 rounded-none text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2 hover:bg-brand/10 hover:text-brand transition-all border border-white/5"
                  >
                    {selectedIds.size === courses.length ? <CheckSquare className="w-4 h-4 text-brand" /> : <Square className="w-4 h-4" />}
                    {selectedIds.size === courses.length ? 'Reset' : 'Select All'}
                  </button>
                )}
              </div>
              {courses.length > 0 && (
                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-[10px] font-black text-slate-600 uppercase tracking-[0.4em] mb-4 leading-none">Workspace SGPA</p>
                    <p className="text-6xl font-display font-black leading-none text-brand neon-text">{sgpa.toFixed(2)}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Bulk Action Bar */}
            {selectedIds.size > 0 && (
              <div className="mb-8 p-6 bg-brand text-white rounded-none flex flex-wrap items-center gap-8 shadow-2xl shadow-brand/30 animate-in zoom-in duration-300 neon-text">
                <div className="flex items-center gap-3 pr-8 border-r border-white/20">
                  <div className="w-10 h-10 bg-black flex items-center justify-center font-black">{selectedIds.size}</div>
                  <span className="text-[10px] font-black uppercase tracking-widest">Active_Entries</span>
                </div>
                
                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Units:</span>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4].map(v => (
                      <button 
                        key={v}
                        onClick={() => bulkSetCredits(v)}
                        className="w-10 h-10 bg-black/40 hover:bg-white text-white hover:text-brand transition-all font-mono font-bold"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-60">Grade:</span>
                  <select 
                    onChange={(e) => bulkSetGrade(parseInt(e.target.value))}
                    className="bg-black/40 border-none rounded-none text-[10px] font-black text-white px-4 py-2 appearance-none uppercase tracking-widest"
                  >
                    <option value="" className="text-white bg-black">Set Grade</option>
                    {GRADE_SCALE.map(g => (
                      <option key={g.p} value={g.p} className="text-white bg-black">{g.g}</option>
                    ))}
                  </select>
                </div>

                <button 
                  onClick={bulkDelete}
                  className="ml-auto w-12 h-12 bg-black/40 hover:bg-white text-white hover:text-brand transition-all flex items-center justify-center group/del"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
              </div>
            )}

            {courses.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-20 grayscale opacity-10">
                <p className="text-lg font-black text-slate-100 uppercase tracking-[0.8em] font-mono">Workspace_Idle</p>
                <div className="w-32 h-[1px] bg-brand mt-4 animate-pulse" />
              </div>
            ) : (
              <div className="flex-1 overflow-x-auto pb-6">
                <table className="w-full border-separate border-spacing-y-4">
                  <thead>
                    <tr className="text-left text-[10px] font-black text-slate-600 uppercase tracking-[0.4em]">
                      <th className="w-16 px-6"></th>
                      <th className="px-6">Entity_Identity</th>
                      <th className="px-6 text-center">Unit</th>
                      <th className="px-6 text-center">Resonance</th>
                      <th className="w-16 px-6"></th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-200">
                    {courses.map(c => (
                      <tr 
                        key={c.id} 
                        className={cn(
                          "group/row transition-all duration-300",
                          selectedIds.has(c.id) ? "translate-x-2" : ""
                        )}
                      >
                        <td className="p-0">
                          <div className={cn(
                            "h-20 flex items-center justify-center transition-colors border-l-4",
                            selectedIds.has(c.id) ? "border-brand bg-brand/10 text-brand" : "border-transparent bg-white/5 group-hover/row:bg-white/10"
                          )}>
                            <button 
                              onClick={() => toggleSelect(c.id)}
                              className="w-full h-full flex items-center justify-center outline-none"
                            >
                              {selectedIds.has(c.id) ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 opacity-10" />}
                            </button>
                          </div>
                        </td>
                        <td className={cn(
                          "px-6 h-20 transition-colors bg-white/5 group-hover/row:bg-white/10"
                        )}>
                          <div className="flex flex-col">
                            <span className="font-black text-[11px] leading-tight uppercase tracking-widest">{c.name}</span>
                            <span className="text-[9px] font-black text-slate-600 uppercase tracking-[0.2em] mt-1 font-mono">{c.id.slice(0, 8)}</span>
                          </div>
                        </td>
                        <td className={cn(
                          "px-6 h-20 text-center font-mono font-bold text-sm bg-white/5 group-hover/row:bg-white/10"
                        )}>
                          {c.credits}
                        </td>
                        <td className={cn(
                          "px-6 h-20 text-center bg-white/5 group-hover/row:bg-white/10"
                        )}>
                          <div className="flex flex-col items-center">
                            <span className="text-2xl font-display font-black leading-none text-brand neon-text">{c.grade}</span>
                            <span className="text-[9px] font-black text-slate-600 uppercase mt-1">{c.pt} PTS</span>
                          </div>
                        </td>
                        <td className={cn(
                          "p-0 transition-colors bg-white/5 group-hover/row:bg-white/10"
                        )}>
                          <div className="h-20 flex items-center justify-center px-4">
                            <button 
                              onClick={() => removeCourse(c.id)} 
                              className="w-10 h-10 text-slate-700 hover:text-brand transition-all flex items-center justify-center"
                            >
                              <Plus className="w-5 h-5 rotate-45" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-auto pt-10 flex flex-col sm:flex-row gap-6">
              <div className="flex-1 bg-white/5 border border-white/5 p-6 flex items-center gap-6">
                <div className="w-12 h-12 bg-black border border-brand/20 flex items-center justify-center text-brand font-black text-xl neon-text">!</div>
                <div>
                  <p className="text-[9px] font-black text-slate-600 uppercase tracking-widest mb-1 opacity-60">Status_Report</p>
                  <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
                    {courses.length === 0 ? "Pending Data Stream" : `${courses.length} RECORD(S) READY FOR SYNC`}
                  </p>
                </div>
              </div>
              <button 
                onClick={saveSemester}
                disabled={courses.length === 0}
                className="px-12 py-5 bg-brand hover:bg-brand-dark disabled:bg-white/5 disabled:text-slate-800 text-white rounded-none text-[11px] font-black uppercase tracking-[0.5em] transition-all shadow-2xl shadow-brand/30 hover:scale-[1.05] active:scale-95 group/save neon-text"
              >
                COMMIT_MATRIX_SYNC
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.semesters.map(s => (
              <div key={s.id} className="glass-card rounded-none p-8 flex justify-between items-center group/card border border-white/5 hover:border-brand/40 transition-all duration-500 hover:shadow-2xl hover:shadow-brand/5 cursor-pointer bg-black/40" onClick={() => loadForEdit(s)}>
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-brand uppercase tracking-[0.4em] mb-4 neon-text leading-none">{s.name}</span>
                  <div className="flex flex-col gap-2">
                    <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-none">{s.courses.length} COURSE_ENTRIES</span>
                    <div className="flex items-baseline gap-3">
                      <span className="text-4xl font-display font-black text-slate-100 neon-text leading-none">{s.sgpa.toFixed(2)}</span>
                      <span className="text-[10px] font-black text-slate-700 tracking-widest">SGPA</span>
                    </div>
                  </div>
                </div>
                <div className="w-14 h-14 bg-black text-slate-700 group-hover/card:text-brand border border-white/5 group-hover/card:border-brand/30 transition-all duration-500 flex items-center justify-center">
                  <Edit3 className="w-6 h-6" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
