import { useState, useMemo } from 'react';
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

    const avgPct = selected.reduce((acc, v) => acc + v.pct, 0) / selected.length;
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
  }, [tmpl, inputs]);

  const endSemScore = parseFloat(endSem) || 0;
  const grandTotal = ciaTotal + (parseFloat(endSem) || 0);
  const resultGrade = GRADE_SCALE.find(g => grandTotal >= g.min) || GRADE_SCALE[GRADE_SCALE.length - 1];

  const targetG = GRADE_SCALE.find(g => g.p === targetGrade) || GRADE_SCALE[GRADE_SCALE.length - 2];
  const needed = Math.max(0, targetG.min - ciaTotal);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Template Selector */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="font-bold flex items-center gap-2 text-slate-400 text-[10px] uppercase tracking-widest">
            <Settings className="w-4 h-4" /> Subject Template
          </h3>
          <div className="flex flex-wrap gap-2">
            {templates.map(t => (
              <button
                key={t.id}
                onClick={() => { setSelectedTmplId(t.id); setInputs({}); }}
                className={cn(
                  "px-3 py-1.5 rounded text-[10px] font-bold uppercase transition-all tracking-wider",
                  selectedTmplId === t.id 
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
        </div>
        
        <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg flex gap-3">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0" />
          <div className="text-xs text-slate-600 leading-relaxed">
            <p className="font-bold text-slate-800 mb-1">{tmpl.name}</p>
            {tmpl.components.map(c => (
              <span key={c.id} className="mr-3">
                • {c.name} ({c.ciaMarks}m{c.bestOf ? `, Best ${c.bestOf}` : ''})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Components Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {tmpl.components.map((comp, ci) => {
          const res = computeComponent(comp, ci);
          return (
            <div key={comp.id} className="bg-white border border-slate-200 rounded-lg p-6 group shadow-sm">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h4 className="font-bold text-slate-800">{comp.name}</h4>
                  <p className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1">
                    CONTRIBUTES {comp.ciaMarks} CIA MARKS
                  </p>
                </div>
                {res && (
                  <div className="text-right">
                    <span className="text-2xl font-bold text-blue-600">{res.contrib.toFixed(1)}</span>
                    <span className="text-[10px] font-bold text-slate-400 ml-1">/ {comp.ciaMarks}</span>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {comp.entries.map((e, ei) => (
                  <div key={ei} className="relative">
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">{e.label} (Max {e.max})</label>
                    <input
                      type="number"
                      value={inputs[`${ci}-${ei}`] || ''}
                      onChange={(ev) => setInputs({ ...inputs, [`${ci}-${ei}`]: ev.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-sm font-medium"
                      placeholder="0"
                    />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Results Section */}
      <div className="bg-white border border-slate-200 rounded-lg p-8 relative overflow-hidden shadow-sm">
        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
        
        <div className="relative flex flex-col md:flex-row items-center gap-10">
          <div className="text-center md:text-left">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[.25em] mb-4">Total CIA Calculated</h3>
            <div className="flex items-baseline gap-2">
              <span className="text-7xl font-bold tracking-tight text-emerald-600">{ciaTotal.toFixed(1)}</span>
              <span className="text-xl font-bold text-slate-400">/ 50</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-6">
            <div className="flex flex-col sm:flex-row items-end gap-6 pb-6 border-b border-slate-100">
              <div className="flex-1 w-full">
                <label className="text-[10px] font-bold text-blue-600 uppercase mb-2 block tracking-wider">Actual End Sem Marks (/50)</label>
                <input
                  type="number"
                  value={endSem}
                  onChange={(e) => setEndSem(e.target.value)}
                  placeholder="Enter score..."
                  className="w-full bg-slate-50 border border-slate-200 rounded px-6 py-3.5 text-xl font-bold placeholder:text-slate-300 italic"
                />
              </div>
              {endSem && (
                <div className="text-center">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Final Grade</p>
                  <div className="min-w-[80px] h-12 bg-slate-50 border border-slate-200 rounded flex items-center justify-center">
                    <span className="text-2xl font-bold" style={{ color: resultGrade.c }}>{resultGrade.g}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <div className="flex justify-between items-center mb-3">
                <h4 className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-2 tracking-widest">
                  <TrendingUp className="w-4 h-4 text-blue-600" /> Score Predictor
                </h4>
                <select 
                  value={targetGrade} 
                  onChange={(e) => setTargetGrade(parseInt(e.target.value))}
                  className="bg-slate-100 border border-slate-200 rounded px-3 py-1 font-bold text-[10px] uppercase tracking-wider"
                >
                  {GRADE_SCALE.filter(g => g.p > 0).map(g => (
                    <option key={g.p} value={g.p}>Target: {g.g} Grade</option>
                  ))}
                </select>
              </div>

              {needed > 50 ? (
                <div className="bg-red-50 border border-red-100 p-4 rounded">
                  <p className="text-red-600 text-xs leading-relaxed font-semibold">
                    ⚠️ <strong>{targetG.g} Grade</strong> unreachable. You need <strong>{needed.toFixed(1)} / 50</strong> in End Sem.
                  </p>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded">
                  <p className="text-emerald-700 text-xs leading-relaxed font-semibold">
                    To get an <strong>{targetG.g} ({targetG.d})</strong>, you need at least <strong className="text-lg underline decoration-blue-600/30 decoration-4 underline-offset-2 tracking-tight text-emerald-800">{needed.toFixed(1)} / 50</strong> in your End Sem exam.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
