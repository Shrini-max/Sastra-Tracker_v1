import { useState, useMemo } from 'react';
import { AppData, Course, Semester } from '../types';
import { calculateCGPA, classifyGPA, getGpaColor, cn, uid, getGradeFromPoints } from '../lib/utils';
import { GRADE_SCALE, PROGRAMMES } from '../constants';
import { AlertCircle, ArrowRight, TrendingUp, Sparkles, CheckCircle2, RotateCcw, Check } from 'lucide-react';

interface PredictorProps {
  data: AppData;
  onUpdate: (data: Partial<AppData>) => void;
}

export default function Predictor({ data, onUpdate }: PredictorProps) {
  const { semesters, profile, arrearOverrides = {}, arrearCIA = {}, plannedCourses = [] } = data;
  const currentCGPA = useMemo(() => calculateCGPA(semesters), [semesters]);
  const currentCredits = useMemo(() => semesters.reduce((acc, s) => acc + s.tc, 0), [semesters]);
  
  const rules = PROGRAMMES[profile.programme];
  const tSems = rules.semesters;
  const currentSem = profile.currentSem || Math.min(semesters.length + 1, tSems);
  const remSems = Math.max(0, tSems - currentSem);

  const [targetCGPA, setTargetCGPA] = useState(7.5);
  const [avgCreditsPerSem, setAvgCreditsPerSem] = useState(22);

  // Arrear Clearance Sim
  const activeArrears = useMemo(() => {
    const arr: { semId: string; semName: string; course: Course }[] = [];
    semesters.forEach(s => s.courses.forEach(c => {
      if (c.pt === 0) arr.push({ semId: s.id, semName: s.name, course: c });
    }));
    return arr;
  }, [semesters]);

  const simCGPA = useMemo(() => {
    if (Object.keys(arrearOverrides).length === 0) return currentCGPA;
    const modSems = semesters.map(s => {
      const modCourses = s.courses.map(c => {
        const key = `${s.id}-${c.id}`;
        if (arrearOverrides[key] !== undefined) {
          const pt = arrearOverrides[key];
          return { ...c, pt, grade: getGradeFromPoints(pt).g };
        }
        return c;
      });
      return { ...s, courses: modCourses, sgpa: modCourses.reduce((acc, c) => acc + c.credits * c.pt, 0) / modCourses.reduce((acc, c) => acc + c.credits, 0) };
    });
    return calculateCGPA(modSems);
  }, [semesters, arrearOverrides, currentCGPA]);

  // Target Projection
  const remCredits = remSems * avgCreditsPerSem;
  const neededAvgSGPA = useMemo(() => {
    if (remCredits <= 0) return 0;
    const targetPoints = targetCGPA * (currentCredits + remCredits);
    const currentPoints = simCGPA * currentCredits;
    return (targetPoints - currentPoints) / remCredits;
  }, [targetCGPA, currentCredits, remCredits, simCGPA]);

  const handleToggleArrear = (key: string, enabled: boolean) => {
    const newOverrides = { ...arrearOverrides };
    if (enabled) {
      newOverrides[key] = 5; 
    } else {
      delete newOverrides[key];
    }
    onUpdate({ arrearOverrides: newOverrides });
  };

  const handleUpdateArrearGrade = (key: string, pt: number) => {
    onUpdate({ arrearOverrides: { ...arrearOverrides, [key]: pt } });
  };

  const handleUpdateArrearCIA = (key: string, cia: string) => {
    const val = parseFloat(cia);
    if (isNaN(val)) {
      const newCIA = { ...arrearCIA };
      delete newCIA[key];
      onUpdate({ arrearCIA: newCIA });
    } else {
      onUpdate({ arrearCIA: { ...arrearCIA, [key]: Math.min(Math.max(val, 0), 50) } });
    }
  };

  const renderCIAPills = (key: string) => {
    const cia = arrearCIA[key] || 0;
    const effectiveCIA = Math.max(cia, 25);
    const applied = cia < 25;

    return (
      <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex-1 min-w-[120px]">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1.5 leading-none">Effective CIA</p>
          <div className="flex items-center gap-2">
            <span className={cn("text-xl font-black", applied ? "text-amber-500" : "text-emerald-500")}>{effectiveCIA}</span>
            {applied && <span className="text-[9px] font-bold text-amber-500/80 uppercase">Raised to 25</span>}
          </div>
        </div>
        <div className="flex-[2] min-w-[200px]">
          <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2 leading-none">Min End Sem needed for</p>
          <div className="flex flex-wrap gap-1.5">
            {GRADE_SCALE.filter(g => g.p > 0).map(g => {
              const need = g.min - effectiveCIA;
              if (need > 50) return null;
              return (
                <span key={g.g} className="text-[9px] font-bold bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-700">
                  <span style={{ color: g.c }}>{g.g}</span>: <span className={cn(need <= 25 ? "text-emerald-500 dark:text-emerald-400" : "text-slate-400")}>{Math.ceil(Math.max(0, need))}</span>
                </span>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  if (semesters.length === 0) {
    return (
      <div className="py-20 text-center opacity-50 flex flex-col items-center">
        <TrendingUp className="w-16 h-16 mb-4 text-slate-300" />
        <p className="text-sm font-bold uppercase tracking-widest text-slate-400">Add semester data to use the predictor</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current Standing */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-8 shadow-sm">
          <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-6 flex items-center gap-2 tracking-[.2em]">
            <TrendingUp className="w-4 h-4 text-blue-600" /> Current Standing
          </h3>
          <div className="flex flex-col gap-6">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Base CGPA</p>
              <div className="flex items-baseline gap-2">
                <span className="text-6xl font-bold tracking-tight text-slate-800 dark:text-slate-100" style={{ color: getGpaColor(currentCGPA) }}>{currentCGPA.toFixed(2)}</span>
                <span className="text-sm font-bold text-slate-300 dark:text-slate-600">Live</span>
              </div>
            </div>
            
            <div className="flex gap-8">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Earned</p>
                <p className="font-bold text-slate-700 dark:text-slate-300">{currentCredits} pts</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Queue</p>
                <p className="font-bold text-slate-700 dark:text-slate-300">{remSems} Sems</p>
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Status</p>
                <select 
                  value={currentSem} 
                  onChange={(e) => onUpdate({ profile: { ...profile, currentSem: parseInt(e.target.value) }})}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-400 focus:bg-white dark:focus:bg-slate-950"
                >
                  {Array.from({ length: tSems }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>In Sem {n}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Target */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-8 relative overflow-hidden shadow-sm">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-50 dark:bg-blue-900/10 rounded-full blur-3xl opacity-40 shrink-0" />
          <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-6 flex items-center gap-2 tracking-[.25em] relative z-10">
            <Sparkles className="w-4 h-4 text-blue-600" /> Target Analytics
          </h3>
          <div className="space-y-6 relative z-10">
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">Target Final CGPA</label>
              <input 
                type="number" 
                step="0.05"
                min="5" max="10"
                value={targetCGPA}
                onChange={(e) => setTargetCGPA(parseFloat(e.target.value))}
                className="w-full h-14 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-6 text-4xl font-bold text-blue-600 focus:bg-blue-50 dark:focus:bg-blue-900/5 focus:border-blue-300"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block tracking-widest">Avg Credits per Sem</label>
              <input 
                type="number"
                value={avgCreditsPerSem}
                onChange={(e) => setAvgCreditsPerSem(parseInt(e.target.value))}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-4 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Arrear Simulator */}
      {activeArrears.length > 0 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
            <div>
              <h3 className="font-bold flex items-center gap-2 text-slate-800 dark:text-slate-100">
                <AlertCircle className="w-5 h-5 text-amber-500" /> Arrear Simulator
              </h3>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">SASTRA 25-Point CIA Rule Applied</p>
            </div>
          </div>

          <div className="space-y-4 mb-8">
            {activeArrears.map(a => {
              const key = `${a.semId}-${a.course.id}`;
              const isToggled = arrearOverrides[key] !== undefined;
              
              return (
                <div key={key} className={cn(
                  "p-5 rounded border transition-all",
                  isToggled 
                    ? "bg-emerald-50 dark:bg-emerald-900/5 border-emerald-200 dark:border-emerald-800" 
                    : "bg-slate-50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800"
                )}>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <input 
                      type="checkbox"
                      checked={isToggled}
                      onChange={(e) => handleToggleArrear(key, e.target.checked)}
                      className="w-5 h-5 rounded accent-emerald-600 cursor-pointer"
                    />
                    <div className="flex-1">
                      <p className="font-bold leading-none mb-1 text-slate-800 dark:text-slate-100">{a.course.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{a.semName} · {a.course.credits} Credits</p>
                    </div>
                    
                    <div className="flex items-center gap-4 w-full sm:w-auto mt-4 sm:mt-0">
                      <div>
                        <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">CIA /50</label>
                        <input 
                          type="number"
                          value={arrearCIA[key] || ''}
                          onChange={(e) => handleUpdateArrearCIA(key, e.target.value)}
                          placeholder="CIA"
                          className="w-full sm:w-16 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                        />
                      </div>
                      
                      <div className="relative">
                        <label className="text-[8px] font-black text-slate-400 uppercase mb-1 block">Target</label>
                        <select 
                          value={arrearOverrides[key] || 5}
                          disabled={!isToggled}
                          onChange={(e) => handleUpdateArrearGrade(key, parseInt(e.target.value))}
                          className={cn(
                            "w-full sm:w-28 border disabled:opacity-30 rounded px-2 py-1.5 text-xs font-bold outline-none",
                            isToggled ? "bg-white dark:bg-slate-950 border-emerald-300 dark:border-emerald-700" : "bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                          )}
                        >
                          {GRADE_SCALE.filter(g => g.p > 0).map(g => (
                            <option key={g.p} value={g.p}>{g.g} ({g.p} pts)</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                  
                  {isToggled && renderCIAPills(key)}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-8 p-6 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-6">
              <div className="text-center">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-widest leading-none">Base</p>
                <p className="text-2xl font-bold text-slate-300 dark:text-slate-600">{currentCGPA.toFixed(2)}</p>
              </div>
              <ArrowRight className="text-slate-300 dark:text-slate-600" strokeWidth={3} />
              <div className="text-center">
                <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 tracking-widest leading-none">Simulated</p>
                <p className="text-4xl font-bold" style={{ color: getGpaColor(simCGPA) }}>{simCGPA.toFixed(2)}</p>
              </div>
            </div>
            <div className="flex-1 w-full">
              <div className={cn(
                "p-4 rounded border flex items-center gap-3",
                simCGPA > currentCGPA 
                  ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-100 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400" 
                  : "bg-slate-50 dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-400 dark:text-slate-500"
              )}>
                <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold leading-tight truncate">Simulation Analysis</p>
                  <p className="text-[9px] font-bold uppercase tracking-wider opacity-80 mt-0.5">
                    +{ (simCGPA - currentCGPA).toFixed(3) } GAIN DETECTED
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projection Results */}
      <div className="bg-white dark:bg-slate-800 border border-blue-100 dark:border-blue-900/30 rounded-lg p-8 shadow-xl shadow-blue-600/5">
        <div className="flex flex-col lg:flex-row gap-10 items-center">
          <div className="text-center lg:text-left shrink-0">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-[.25em] mb-4">Required Trajectory</h4>
            {neededAvgSGPA > 10 ? (
              <div className="space-y-2">
                <span className="text-7xl font-bold tracking-tighter text-red-500">FAILED</span>
                <p className="text-xs font-bold text-red-400 uppercase tracking-widest">Target Beyond Limits</p>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex items-baseline justify-center lg:justify-start gap-1">
                  <span className="text-8xl font-black tracking-tighter text-blue-600 dark:text-blue-500">{neededAvgSGPA <= 0 ? '0.00' : neededAvgSGPA.toFixed(2)}</span>
                  <span className="text-xl font-bold text-slate-300 dark:text-slate-600">SGPA</span>
                </div>
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Necessary Avg Per Sem</p>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-6">
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400 leading-relaxed text-center lg:text-left">
              To achieve <strong>{targetCGPA.toFixed(2)} CGPA</strong> across <strong>{remSems}</strong> remaining semesters (avg <strong>{avgCreditsPerSem}</strong> credits each), you'll need the performance shown.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-lg">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">Feasibility</p>
                <div className={cn(
                  "text-xs font-black uppercase tracking-wider flex items-center gap-2",
                  neededAvgSGPA <= 7 ? "text-emerald-500" : 
                  neededAvgSGPA <= 8.5 ? "text-amber-500" : 
                  neededAvgSGPA <= 10 ? "text-red-500" : "text-red-700"
                )}>
                  <div className={cn("w-2 h-2 rounded-full animate-pulse", 
                    neededAvgSGPA <= 7 ? "bg-emerald-500" : 
                    neededAvgSGPA <= 8.5 ? "bg-amber-500" : "bg-red-500"
                  )} />
                  {neededAvgSGPA <= 7 ? "High Probability" : 
                   neededAvgSGPA <= 8.5 ? "Target Achievable" : 
                   neededAvgSGPA <= 10 ? "Limit Push Recommended" : "Beyond Matrix"}
                </div>
              </div>
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-5 rounded-lg">
                <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">Max Ceiling</p>
                <span className="text-sm font-black text-slate-700 dark:text-slate-200">
                  {((simCGPA * currentCredits + 10 * remCredits) / (currentCredits + remCredits)).toFixed(2)} CGPA
                </span>
              </div>
            </div>

            <button 
              onClick={() => { setTargetCGPA(currentCGPA); }}
              className="w-full py-2.5 text-[9px] font-black uppercase tracking-[.2em] text-slate-300 hover:text-blue-600 border border-dashed border-slate-200 dark:border-slate-700 hover:border-blue-600 rounded transition-all flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3 h-3" /> Reset Projection Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
