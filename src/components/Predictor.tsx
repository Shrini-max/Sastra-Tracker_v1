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
    <div className="space-y-8 pb-20">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Current Standing */}
        <div className="glass-card rounded-none p-10 shadow-2xl shadow-brand/5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-brand/30 group-hover:bg-brand/50 transition-colors" />
          <h3 className="text-[10px] font-black text-slate-500 uppercase mb-8 flex items-center gap-3 tracking-[0.4em] neon-text">
            <TrendingUp className="w-5 h-5 text-brand" /> Academic Standing
          </h3>
          <div className="flex flex-col gap-10">
            <div className="relative">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4 opacity-60">Baseline CGPA</p>
              <div className="flex items-baseline gap-4">
                <span className="text-8xl font-display font-black tracking-tighter text-brand neon-text leading-none">{currentCGPA.toFixed(2)}</span>
                <div className="flex flex-col">
                  <span className="text-xs font-black text-emerald-500 uppercase tracking-tight neon-text">Verified</span>
                  <span className="text-sm font-bold text-slate-600 uppercase tracking-widest">Current</span>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-6 pt-10 border-t border-white/5">
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2 tracking-widest leading-none">Matrix Points</p>
                <p className="text-xl font-bold text-slate-200 font-mono tracking-widest leading-none">{currentCredits}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2 tracking-widest leading-none">Remaining</p>
                <p className="text-xl font-bold text-slate-200 font-mono tracking-widest leading-none">{remSems} <span className="text-[10px] font-medium text-slate-500 uppercase">Nodes</span></p>
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-2 tracking-widest leading-none">Position</p>
                <select 
                  value={currentSem} 
                  onChange={(e) => onUpdate({ profile: { ...profile, currentSem: parseInt(e.target.value) }})}
                  className="w-full bg-white/5 border-b border-brand/20 rounded-none px-3 py-2 text-[10px] font-black text-slate-300 focus:ring-0 focus:border-brand transition-all appearance-none uppercase tracking-widest"
                >
                  {Array.from({ length: tSems }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n} className="bg-black">NODE {n}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Target */}
        <div className="glass-card rounded-none p-10 relative overflow-hidden shadow-2xl shadow-brand/5 group">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-brand/5 rounded-none blur-[120px] group-hover:bg-brand/10 transition-colors" />
          <h3 className="text-[10px] font-black text-slate-500 uppercase mb-8 flex items-center gap-3 tracking-[0.4em] relative z-10 neon-text">
            <Sparkles className="w-5 h-5 text-brand" /> Target Projections
          </h3>
          <div className="space-y-10 relative z-10">
            <div className="relative group/input">
              <label className="text-[10px] font-black text-slate-500 uppercase mb-4 block tracking-widest opacity-60">Target Final Matrix</label>
              <div className="relative">
                <input 
                  type="number" 
                  step="0.05"
                  min="5" max="10"
                  value={targetCGPA}
                  onChange={(e) => setTargetCGPA(parseFloat(e.target.value))}
                  className="w-full h-24 bg-brand/5 border-none rounded-none px-10 text-7xl font-display font-black text-brand focus:ring-0 focus:bg-brand/10 neon-text placeholder:text-brand/10 transition-all font-mono"
                />
                <div className="absolute right-10 top-1/2 -translate-y-1/2 pointer-events-none">
                  <span className="text-xl font-black text-white/5 tracking-[0.5em] select-none">VECTOR</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-brand uppercase tracking-widest block px-1 opacity-60">Avg Credit Resonance</label>
              <input 
                type="number"
                value={avgCreditsPerSem}
                onChange={(e) => setAvgCreditsPerSem(parseInt(e.target.value))}
                className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-lg font-black text-slate-200 focus:border-brand focus:bg-brand/5 transition-all font-mono tracking-widest"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Arrear Simulator */}
      {activeArrears.length > 0 && (
        <div className="glass-card rounded-[3rem] p-10 shadow-2xl shadow-slate-900/5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
            <div>
              <h3 className="text-2xl font-black flex items-center gap-3 text-slate-800 dark:text-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <AlertCircle className="w-6 h-6" />
                </div>
                Arrear Simulator
              </h3>
              <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mt-3 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 rounded-full inline-block border border-slate-100 dark:border-slate-800">
                SASTRA 25-Point CIA Rule Applied
              </p>
            </div>
          </div>

          <div className="space-y-6 mb-12">
            {activeArrears.map(a => {
              const key = `${a.semId}-${a.course.id}`;
              const isToggled = arrearOverrides[key] !== undefined;
              
              return (
                <div key={key} className={cn(
                  "p-8 rounded-[2rem] border-2 transition-all duration-300",
                  isToggled 
                    ? "bg-brand/5 border-brand/20 shadow-xl shadow-brand/5" 
                    : "bg-slate-50 dark:bg-slate-900/30 border-transparent shadow-sm"
                )}>
                  <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8">
                    <button 
                      onClick={() => handleToggleArrear(key, !isToggled)}
                      className={cn(
                        "w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all shrink-0",
                        isToggled ? "bg-brand border-brand text-white" : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700"
                      )}
                    >
                      {isToggled && <Check className="w-5 h-5 stroke-[3]" />}
                    </button>
                    <div className="flex-1">
                      <p className="text-xl font-bold leading-tight mb-1 text-slate-800 dark:text-slate-100">{a.course.name}</p>
                      <div className="flex gap-3">
                        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{a.semName}</span>
                        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500">·</span>
                        <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{a.course.credits} Credits</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6 w-full lg:w-auto">
                      <div className="flex-1 lg:flex-none">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 block tracking-tighter">CIA Score</label>
                        <input 
                          type="number"
                          value={arrearCIA[key] || ''}
                          onChange={(e) => handleUpdateArrearCIA(key, e.target.value)}
                          placeholder="0-50"
                          className="w-full lg:w-24 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm font-black text-slate-700 dark:text-slate-200 focus:ring-4 focus:ring-blue-500/10"
                        />
                      </div>
                      
                      <div className="flex-1 lg:flex-none">
                        <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 block tracking-tighter">Target Grade</label>
                        <select 
                          value={arrearOverrides[key] || 5}
                          disabled={!isToggled}
                          onChange={(e) => handleUpdateArrearGrade(key, parseInt(e.target.value))}
                          className={cn(
                            "w-full lg:w-36 border-2 disabled:opacity-30 rounded-2xl px-4 py-3 text-sm font-black outline-none transition-all",
                            isToggled ? "bg-white dark:bg-slate-950 border-brand/30 text-brand" : "bg-slate-100 dark:bg-slate-800 border-transparent text-slate-400"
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

          <div className="flex flex-col lg:flex-row items-center gap-10 p-10 rounded-[2.5rem] bg-brand/5 border border-brand/10">
            <div className="flex items-center gap-10">
              <div className="text-center group/stat">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase mb-2 tracking-widest">Base</p>
                <p className="text-3xl font-display font-black text-slate-400 dark:text-slate-600 transition-colors">{currentCGPA.toFixed(2)}</p>
              </div>
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-brand/10 text-brand shadow-lg shadow-brand/10">
                <ArrowRight className="w-6 h-6 stroke-[3]" />
              </div>
              <div className="text-center">
                <p className="text-[10px] font-black text-brand uppercase mb-2 tracking-widest">Simulated</p>
                <p className="text-6xl font-display font-black" style={{ color: getGpaColor(simCGPA) }}>{simCGPA.toFixed(2)}</p>
              </div>
            </div>
            
            <div className="flex-1 w-full relative">
              <div className={cn(
                "p-8 rounded-[2rem] border-2 flex items-center gap-6",
                simCGPA > currentCGPA 
                  ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400" 
                  : "bg-slate-500/10 border-slate-500/20 text-slate-400"
              )}>
                <div className="w-12 h-12 rounded-[1rem] bg-current opacity-10 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-black leading-tight truncate">Simulated Path Analysis</p>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mt-1">
                    +{ (simCGPA - currentCGPA).toFixed(3) } CGPA GAIN DETECTED
                  </p>
                  <div className="mt-4 pbar w-full h-1"><div className="pfill bg-current" style={{ width: `${Math.min(100, (simCGPA-currentCGPA)*100)}%` }} /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Projection Results */}
      <div className="glass-card rounded-none p-12 shadow-2xl shadow-brand/10 border-2 border-brand/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand/5 rounded-none -mr-48 -mt-48 blur-[100px]" />
        
        <div className="flex flex-col lg:flex-row gap-16 items-center relative z-10">
          <div className="text-center lg:text-left shrink-0">
            <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em] mb-6 neon-text">Target Trace Performance</h4>
            {neededAvgSGPA > 10 ? (
              <div className="space-y-4">
                <span className="text-9xl font-display font-black tracking-tighter text-brand drop-shadow-xl neon-text">VOID_</span>
                <p className="text-sm font-black text-brand uppercase tracking-[0.2em] opacity-60">BEYOND_MATHEMATICAL_LIMIT</p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-baseline justify-center lg:justify-start gap-4">
                  <span className="text-[10rem] font-display font-black tracking-tighter text-brand leading-[0.8] drop-shadow-2xl neon-text">{neededAvgSGPA <= 0 ? '0.00' : neededAvgSGPA.toFixed(2)}</span>
                  <div className="flex flex-col">
                    <span className="text-3xl font-black text-slate-100 tracking-widest neon-text">SGPA</span>
                    <span className="text-[11px] font-black text-brand uppercase tracking-[0.4em] mt-2 opacity-80">REQUIRED</span>
                  </div>
                </div>
                <p className="text-[10px] font-black text-slate-700 uppercase tracking-[0.6em] mt-8">Vector stability required per node</p>
              </div>
            )}
          </div>

          <div className="flex-1 space-y-12">
            <p className="text-base text-slate-300 leading-relaxed text-center lg:text-left font-medium">
              To finalize Graduation Sequence at <strong className="text-brand font-black neon-text">{targetCGPA.toFixed(2)} CGPA</strong> across <strong className="text-white font-black">{remSems} NODES</strong>, maintain this operational resonance.
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="bg-white/5 backdrop-blur-3xl border border-white/5 p-8 rounded-none shadow-xl">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-4 tracking-widest opacity-60">Feasibility Confidence</p>
                <div className={cn(
                  "text-xs font-black uppercase tracking-[0.2em] flex items-center gap-4",
                  neededAvgSGPA <= 7 ? "text-emerald-500" : 
                  neededAvgSGPA <= 8.5 ? "text-brand" : 
                  neededAvgSGPA <= 10 ? "text-red-600" : "text-white/20"
                )}>
                  <div className={cn("w-2.5 h-2.5 rounded-none animate-pulse", 
                    neededAvgSGPA <= 7 ? "bg-emerald-500" : 
                    neededAvgSGPA <= 8.5 ? "bg-brand" : "bg-red-600"
                  )} />
                  {neededAvgSGPA <= 7 ? "HIGH_PROBABILITY" : 
                   neededAvgSGPA <= 8.5 ? "NOMINAL_TRACE" : 
                   neededAvgSGPA <= 10 ? "CRITICAL_OVERLOAD" : "NULL_VECTOR"}
                </div>
              </div>
              <div className="bg-white/5 backdrop-blur-3xl border border-white/5 p-8 rounded-none shadow-xl">
                <p className="text-[10px] font-black text-slate-500 uppercase mb-4 tracking-widest opacity-60">Theoretical Ceiling</p>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-black text-slate-100 font-display tracking-widest neon-text">
                    {((simCGPA * currentCredits + 10 * remCredits) / (currentCredits + remCredits)).toFixed(2)}
                  </span>
                  <span className="text-[10px] font-black text-slate-700 uppercase tracking-[0.4em]">MAX_UNIT</span>
                </div>
              </div>
            </div>

            <button 
              onClick={() => { setTargetCGPA(currentCGPA); }}
              className="w-full py-5 text-[11px] font-black uppercase tracking-[0.5em] text-slate-600 hover:text-brand border border-white/5 hover:border-brand/40 rounded-none transition-all flex items-center justify-center gap-4 group/reset bg-black/40"
            >
              <RotateCcw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-700" />
              Recalibrate Baseline
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
