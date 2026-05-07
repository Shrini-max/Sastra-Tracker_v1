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
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Panel: Settings & Add */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 shadow-sm">
            <h3 className="font-bold mb-4 flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <span className="w-5 h-5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded flex items-center justify-center text-[10px] font-bold border border-blue-100 dark:border-blue-900/50">01</span>
              General Info
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Select Semester</label>
                <select 
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {Array.from({ length: 10 }, (_, i) => `Semester ${i + 1}`).map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <span className="w-5 h-5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 rounded flex items-center justify-center text-[10px] font-bold border border-blue-100 dark:border-blue-900/50">02</span>
                Add Course
              </h3>
              <div className="flex bg-slate-100 dark:bg-slate-900 p-0.5 rounded-md">
                <button 
                  onClick={() => setEditMode('single')}
                  className={cn(
                    "px-2 py-1 text-[9px] font-black uppercase tracking-tighter rounded transition-all",
                    editMode === 'single' ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-400"
                  )}
                >
                  Single
                </button>
                <button 
                  onClick={() => setEditMode('bulk')}
                  className={cn(
                    "px-2 py-1 text-[9px] font-black uppercase tracking-tighter rounded transition-all",
                    editMode === 'bulk' ? "bg-white dark:bg-slate-800 text-blue-600 shadow-sm" : "text-slate-400"
                  )}
                >
                  Bulk
                </button>
              </div>
            </div>

            {editMode === 'single' ? (
              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Course Name</label>
                  <input 
                    type="text" 
                    value={courseInput.name}
                    onChange={(e) => setCourseInput({...courseInput, name: e.target.value})}
                    placeholder="e.g. VLSI Design"
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm placeholder:text-slate-300 dark:placeholder:text-slate-600 font-medium text-slate-700 dark:text-slate-300"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Credits</label>
                    <input 
                      type="number" 
                      value={courseInput.credits}
                      onChange={(e) => setCourseInput({...courseInput, credits: parseInt(e.target.value) || 0})}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Mode</label>
                    <select 
                      value={courseInput.mode}
                      onChange={(e) => setCourseInput({...courseInput, mode: e.target.value as any})}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      <option value="marks">Marks /100</option>
                      <option value="grade">Grade Point</option>
                    </select>
                  </div>
                </div>
                {courseInput.mode === 'marks' ? (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Total Marks (0-100)</label>
                    <div className="relative">
                      <input 
                        type="number" 
                        value={courseInput.marks}
                        onChange={(e) => setCourseInput({...courseInput, marks: e.target.value})}
                        placeholder="e.g. 85"
                        className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                      />
                      {courseInput.marks && (
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase" style={{ color: getGradeFromMarks(parseFloat(courseInput.marks)).c }}>
                            {getGradeFromMarks(parseFloat(courseInput.marks)).g} GRADE
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 block">Expected Grade</label>
                    <select 
                      value={courseInput.pt}
                      onChange={(e) => setCourseInput({...courseInput, pt: parseInt(e.target.value)})}
                      className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300"
                    >
                      {GRADE_SCALE.map(g => (
                        <option key={g.p} value={g.p}>{g.g} — {g.p} pts</option>
                      ))}
                    </select>
                  </div>
                )}
                <button 
                  onClick={handleAddCourse}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-blue-500/20"
                >
                  + Add Course Entry
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-end mb-1.5">
                    <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Paste Course List</label>
                  </div>
                  <p className="text-[9px] text-slate-400 dark:text-slate-500 mb-2 italic">Format: Course Name, Credits, Grade (optional)</p>
                  <textarea 
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={"VLSI Design, 4, S\nEmbedded Systems, 3, A\n..."}
                    className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-3 text-sm font-medium h-48 resize-none font-mono placeholder:text-slate-300 dark:placeholder:text-slate-600 focus:bg-white dark:focus:bg-slate-950 focus:border-blue-300 transition-all text-slate-700 dark:text-slate-300"
                  />
                </div>
                <button 
                  onClick={handleBulkAdd}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold uppercase tracking-wider transition-all shadow-lg shadow-blue-500/20"
                >
                  Parse & Add Courses
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Panel: List & Review */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 min-h-[400px] flex flex-col shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center gap-3">
                <h3 className="font-bold text-slate-800 dark:text-slate-100">Courses Workspace</h3>
                {courses.length > 0 && (
                  <button 
                    onClick={selectAll}
                    className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tight flex items-center gap-1 hover:text-blue-600 transition-colors"
                  >
                    {selectedIds.size === courses.length ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                    {selectedIds.size === courses.length ? 'Deselect' : 'Select All'}
                  </button>
                )}
              </div>
              {courses.length > 0 && (
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Projected SGPA</p>
                    <p className="font-bold text-2xl leading-none text-blue-600" style={{ color: getGpaColor(sgpa) }}>{sgpa.toFixed(2)}</p>
                  </div>
                  <button onClick={() => { setCourses([]); setSelectedIds(new Set()); }} className="p-2 text-slate-300 dark:text-slate-600 hover:text-red-500 transition-colors">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Bulk Action Bar */}
            {selectedIds.size > 0 && (
              <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-900/50 rounded-lg flex flex-wrap items-center gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="flex items-center gap-2 pr-4 border-r border-blue-200 dark:border-blue-800">
                  <span className="text-[10px] font-black text-blue-600 dark:text-blue-400 uppercase">{selectedIds.size} Selected</span>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">Credits:</span>
                  {[2, 3, 4].map(v => (
                    <button 
                      key={v}
                      onClick={() => bulkSetCredits(v)}
                      className="px-2 py-1 bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 rounded text-[10px] font-bold text-blue-600 hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                    >
                      {v}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase">Grade:</span>
                  <select 
                    onChange={(e) => bulkSetGrade(parseInt(e.target.value))}
                    className="bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-700 rounded text-[10px] font-bold text-blue-600 px-2 py-1 outline-none"
                  >
                    <option value="">Set Grade</option>
                    {GRADE_SCALE.map(g => (
                      <option key={g.p} value={g.p}>{g.g}</option>
                    ))}
                  </select>
                </div>

                <button 
                  onClick={bulkDelete}
                  className="ml-auto text-[10px] font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 px-2 py-1 rounded transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Remove Selected
                </button>
              </div>
            )}

            {courses.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-full flex items-center justify-center text-3xl mb-4 grayscale opacity-40">📊</div>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Awaiting course data</p>
              </div>
            ) : (
              <div className="flex-1">
                <div className="overflow-hidden border border-slate-100 dark:border-slate-700 rounded">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-900/50 text-left text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest border-b border-slate-100 dark:border-slate-700">
                        <th className="w-10 px-6 py-3"></th>
                        <th className="px-6 py-3">Course Name</th>
                        <th className="px-6 py-3 text-center">Credits</th>
                        <th className="px-6 py-3 text-center">Grade</th>
                        <th className="px-6 py-3"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-700 text-slate-700 dark:text-slate-300">
                      {courses.map(c => (
                        <tr 
                          key={c.id} 
                          className={cn(
                            "text-sm transition-colors",
                            selectedIds.has(c.id) ? "bg-blue-50/50 dark:bg-blue-900/10" : "hover:bg-slate-50 dark:hover:bg-slate-700/50"
                          )}
                        >
                          <td className="px-6 py-4">
                            <button 
                              onClick={() => toggleSelect(c.id)}
                              className={cn(
                                "transition-colors",
                                selectedIds.has(c.id) ? "text-blue-600" : "text-slate-300 dark:text-slate-700"
                              )}
                            >
                              {selectedIds.has(c.id) ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                            </button>
                          </td>
                          <td 
                            className="px-6 py-4 max-w-[240px] truncate font-bold cursor-pointer"
                            onClick={() => toggleSelect(c.id)}
                          >
                            {c.name}
                          </td>
                          <td className="px-6 py-4 text-center font-medium text-slate-500 dark:text-slate-400">{c.credits}</td>
                          <td className="px-6 py-4 text-center">
                            <span className="font-bold flex flex-col items-center leading-tight" style={{ color: getGpaColor(c.pt) }}>
                              {c.grade}
                              <span className="text-[9px] font-black text-slate-300 dark:text-slate-600 tracking-tighter">{c.pt} PTS</span>
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button onClick={() => removeCourse(c.id)} className="text-slate-200 dark:text-slate-700 hover:text-red-500 transition-colors p-1">
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-slate-100 dark:border-slate-700 flex justify-end gap-3">
              <button 
                onClick={saveSemester}
                disabled={courses.length === 0}
                className="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-20 disabled:grayscale text-white rounded text-xs font-bold uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20 active:scale-95"
              >
                {editingSemId ? 'Update' : 'Confirm & Save'} Semester
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.semesters.map(s => (
              <div key={s.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-4 rounded-lg flex justify-between items-center group hover:border-blue-600/40 transition-colors shadow-sm">
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-100">{s.name}</h4>
                  <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{s.courses.length} Courses · SGPA: {s.sgpa.toFixed(2)}</p>
                </div>
                <button 
                  onClick={() => loadForEdit(s)}
                  className="w-9 h-9 flex items-center justify-center rounded bg-slate-50 dark:bg-slate-900 text-slate-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-blue-600 transition-all border border-slate-200 dark:border-slate-700"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
