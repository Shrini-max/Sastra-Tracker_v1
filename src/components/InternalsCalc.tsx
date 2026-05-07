import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { AppData, InternalTemplate, InternalComponent } from '../types';
import { cn, getGradeFromPoints, getGpaColor, uid } from '../lib/utils';
import { GRADE_SCALE, DEFAULT_TEMPLATES } from '../constants';
import { Settings, Info, Plus, ChevronRight, X, Trash2, TrendingUp } from 'lucide-react';

interface InternalsCalcProps {
  data: AppData;
  onUpdate: (data: Partial<AppData>) => void;
}

export default function InternalsCalc({ data, onUpdate }: InternalsCalcProps) {
  const [selectedTmplId, setSelectedTmplId] = useState(data.templates?.[0]?.id || 'tmpl_theory');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [endSem, setEndSem] = useState('');
  const [targetGrade, setTargetGrade] = useState(5);

  const templates = data.templates || DEFAULT_TEMPLATES;
  const tmpl = useMemo(() => templates.find(t => t.id === selectedTmplId) || templates[0], [templates, selectedTmplId]);

  const totalCiaPossible = useMemo(() => {
    return tmpl.components.reduce((acc, c) => acc + c.ciaMarks, 0);
  }, [tmpl]);

  const computeComponent = (comp: InternalComponent, ci: number) => {
    const valid = comp.entries.map((e, ei) => {
      const v = parseFloat(inputs[`${ci}-${ei}`] || '');
      if (isNaN(v)) return null;
      return { pct: Math.min(v, e.max) / e.max * 100, ei };
    });

    const nonNull = valid.filter((v): v is { pct: number; ei: number } => v !== null);
    if (!nonNull.length) return null;

    let selected = nonNull;
    if (comp.bestOf && nonNull.length > comp.bestOf) {
      selected = [...nonNull].sort((a, b) => b.pct - a.pct).slice(0, comp.bestOf);
    }

    // Divide by the total number of slots (bestOf or entries.length) to correctly scale contribution
    const divisor = comp.bestOf || comp.entries.length;
    const avgPct = selected.reduce((acc, v) => acc + v.pct, 0) / divisor;
    const contrib = (avgPct / 100) * comp.ciaMarks;
    
    return { contrib, avgPct, countedCount: selected.length };
  };

  const ciaTotal = useMemo(() => {
    let total = 0;
    tmpl.components.forEach((comp, ci) => {
      const res = computeComponent(comp, ci);
      if (res) total += res.contrib;
    });
    return total;
  }, [computeComponent, tmpl, inputs]);

  const endSemWeight = 100 - totalCiaPossible;
  const endSemScore = parseFloat(endSem) || 0;
  // Use Math.round for the final grand total as most systems round for grade boundaries
  const grandTotal = Math.round(ciaTotal + endSemScore);
  const resultGrade = GRADE_SCALE.find(g => grandTotal >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];

  const targetG = GRADE_SCALE.find(g => g.p === targetGrade) || GRADE_SCALE[GRADE_SCALE.length - 2];
  const needed = Math.max(0, targetG.min - ciaTotal);

  return (
    <div className="space-y-10 max-w-5xl mx-auto pb-24">
      {/* Template Selector */}
      <section className="glass-card rounded-none p-10 shadow-2xl shadow-brand/5 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand/5 rounded-none -mr-32 -mt-32 blur-3xl opacity-50" />
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 mb-10 relative z-10">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-brand uppercase tracking-[0.6em] mb-2 neon-text">SCHEME_CALIBRATION</span>
            <h3 className="text-2xl font-black text-slate-100 flex items-center gap-3 tracking-[0.1em]">
              Subject Matrix
            </h3>
          </div>
          <div className="flex flex-wrap gap-3 bg-white/5 p-2 rounded-none">
            {templates.map(t => (
              <button
                key={t.id}
                onClick={() => { setSelectedTmplId(t.id); setInputs({}); }}
                className={cn(
                  "px-6 py-3 rounded-none text-[11px] font-black uppercase transition-all tracking-widest",
                  selectedTmplId === t.id 
                    ? "bg-brand text-white shadow-xl shadow-brand/30 neon-text" 
                    : "bg-transparent text-slate-500 hover:text-slate-100"
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
        
        <div className="bg-white/5 rounded-none p-6 flex flex-col md:flex-row gap-6 relative z-10 border border-white/5">
          <div className="w-14 h-14 bg-black rounded-none flex items-center justify-center text-brand shadow-sm border border-brand/20">
            <Info className="w-6 h-6" />
          </div>
          <div className="flex-1 space-y-4">
            <h4 className="text-lg font-black text-slate-200 tracking-tight">{tmpl.name} SCHEME</h4>
            <div className="flex flex-wrap gap-2">
              {tmpl.components.map(c => (
                <div key={c.id} className="bg-black px-4 py-2 rounded-none text-[10px] font-black text-slate-500 border border-white/5 uppercase tracking-tighter">
                  {c.name}: {c.ciaMarks}M {c.bestOf ? `(Best ${c.bestOf})` : ''}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Components Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {tmpl.components.map((comp, ci) => {
          const res = computeComponent(comp, ci);
          return (
            <motion.div 
              layout
              key={comp.id} 
              className="glass-card rounded-none p-10 group shadow-2xl shadow-black/40 hover:-translate-y-1 transition-all duration-300 relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-1 h-full bg-brand/30" />
              <div className="flex justify-between items-start mb-10">
                <div>
                  <h4 className="text-xl font-black text-slate-100 tracking-tight">{comp.name}</h4>
                  <p className="text-[10px] text-slate-500 font-black tracking-[0.2em] uppercase mt-2">
                    RESONANCE: {comp.ciaMarks} CIA_UNITS
                  </p>
                </div>
                {res && (
                  <div className="text-right">
                    <span className="text-4xl font-display font-black text-brand leading-none neon-text">{res.contrib.toFixed(1)}</span>
                    <span className="text-[10px] font-black text-slate-600 ml-1">/ {comp.ciaMarks}</span>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                {comp.entries.map((e, ei) => (
                  <div key={ei} className="space-y-2">
                    <div className="flex justify-between items-center px-2">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest leading-none opacity-60">{e.label}</label>
                      <span className="text-[9px] font-black text-slate-700">MAX {e.max}</span>
                    </div>
                    <input
                      type="number"
                      value={inputs[`${ci}-${ei}`] || ''}
                      onChange={(ev) => setInputs({ ...inputs, [`${ci}-${ei}`]: ev.target.value })}
                      className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 placeholder:text-slate-800 transition-all font-mono"
                      placeholder="00"
                    />
                  </div>
                ))}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Results Section */}
      <section className="glass-card rounded-none p-12 relative overflow-hidden shadow-2xl shadow-brand/10 border-2 border-brand/10">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-brand/5 rounded-none -mr-[250px] -mt-[250px] blur-3xl" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-16">
          <div className="text-center md:text-left shrink-0">
            <span className="text-[10px] font-black text-brand uppercase tracking-[0.6em] mb-4 block neon-text">CORE_AGGREGATE</span>
            <div className="flex items-baseline gap-3">
              <span className="text-9xl font-display font-black tracking-tighter text-brand leading-none neon-text">{ciaTotal.toFixed(1)}</span>
              <span className="text-2xl font-black text-slate-700 leading-none">/ {totalCiaPossible}</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-10">
            <div className="flex flex-col sm:flex-row items-end gap-10 pb-10 border-b border-white/5">
              <div className="flex-1 w-full space-y-4">
                <label className="text-[10px] font-black text-brand uppercase tracking-[0.4em] block pl-1 neon-text">ASSESSMENT_SCORE (/{endSemWeight})</label>
                <input
                  type="number"
                  value={endSem}
                  onChange={(e) => setEndSem(e.target.value)}
                  placeholder="INPUT_VALUE"
                  className="w-full bg-brand/5 border-none rounded-none px-8 py-6 text-3xl font-black text-slate-100 placeholder:text-slate-900 focus:ring-0 focus:bg-brand/10 transition-all shadow-inner font-mono"
                />
              </div>
              {endSem && (
                <div className="text-center group">
                  <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">COURSE_GRADE</p>
                  <div className="min-w-[120px] h-20 bg-black border-2 border-brand/20 rounded-none flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform duration-500">
                    <span className="text-4xl font-display font-black neon-text" style={{ color: resultGrade.c }}>{resultGrade.g}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="flex justify-between items-center px-1">
                <h4 className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-3 tracking-[0.3em]">
                  <TrendingUp className="w-5 h-5 text-brand" /> Projection_Target
                </h4>
                <select 
                  value={targetGrade} 
                  onChange={(e) => setTargetGrade(parseInt(e.target.value))}
                  className="bg-brand/5 border-none rounded-none px-5 py-2.5 font-black text-[11px] uppercase tracking-widest text-slate-400 focus:ring-0 appearance-none shadow-sm cursor-pointer"
                >
                  {GRADE_SCALE.filter(g => g.p > 0).map(g => (
                    <option key={g.p} value={g.p} className="bg-black">GRADE: {g.g}</option>
                  ))}
                </select>
              </div>

              {needed > endSemWeight ? (
                <div className="bg-brand/5 border-l-4 border-brand p-8 rounded-none relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                    <X className="w-16 h-16 text-brand" />
                   </div>
                  <p className="text-brand text-sm leading-relaxed font-black uppercase tracking-widest relative z-10">
                    STATUS: CRITICAL // TARGET_GRADE_UNREACHABLE <br/>
                    <span className="text-xs font-medium opacity-50 normal-case mt-1 block">Vector indicates threshold exceedance: {needed.toFixed(1)}/{endSemWeight} required.</span>
                  </p>
                </div>
              ) : (
                <div className="bg-white/5 border-l-4 border-emerald-500/50 p-8 rounded-none relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:rotate-12 transition-transform">
                    <TrendingUp className="w-16 h-16 text-emerald-500" />
                  </div>
                  <p className="text-slate-300 text-sm leading-relaxed relative z-10 flex flex-col">
                    <span className="font-black uppercase tracking-[0.3em] text-[9px] mb-2 text-emerald-500/50">Vector Lock Established</span>
                    <span className="text-lg font-black tracking-[0.05em] uppercase">
                      To secure <span className="text-brand underline underline-offset-4 decoration-2 neon-text">{targetG.g} Grade</span>, acquire <span className="text-white bg-brand/40 px-3 py-1 rounded-none ml-1 shadow-[0_0_10px_#ff003c]">{needed.toFixed(1)} / {endSemWeight}</span> in assessment.
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
