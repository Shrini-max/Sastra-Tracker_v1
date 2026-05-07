import { useMemo } from 'react';
import { AppData, Semester } from '../types';
import { calculateCGPA, classifyGPA, getGpaColor, cn } from '../lib/utils';
import { PROGRAMMES } from '../constants';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { AlertCircle, CheckCircle2, TrendingUp, GraduationCap, Layers, Zap } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

interface DashboardProps {
  data: AppData;
  onUpdate: (data: Partial<AppData>) => void;
}

export default function Dashboard({ data }: DashboardProps) {
  const { semesters, profile } = data;
  const tc = useMemo(() => semesters.reduce((acc, s) => acc + s.tc, 0), [semesters]);
  const cgpa = useMemo(() => calculateCGPA(semesters), [semesters]);
  const hasArrears = useMemo(() => semesters.some(s => s.courses.some(c => c.pt === 0)), [semesters]);
  const rules = PROGRAMMES[profile.programme];
  const lastSem = semesters[semesters.length - 1];
  const classification = classifyGPA(cgpa, hasArrears);

  const progress = Math.min((tc / rules.totalCredits) * 100, 100);

  const chartData = {
    labels: semesters.map(s => s.name),
    datasets: [
      {
        label: 'SGPA',
        data: semesters.map(s => s.sgpa),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.1)',
        tension: 0.4,
        fill: true,
        pointRadius: 6,
        pointHoverRadius: 8,
      },
      {
        label: 'Running CGPA',
        data: semesters.map((_, i) => calculateCGPA(semesters.slice(0, i + 1))),
        borderColor: '#10b981',
        backgroundColor: 'transparent',
        borderDash: [5, 5],
        tension: 0.4,
        pointRadius: 4,
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: { min: 0, max: 10, ticks: { color: '#64748b' }, grid: { color: 'rgba(255, 255, 255, 0.05)' } },
      x: { ticks: { color: '#64748b' }, grid: { display: false } }
    },
    plugins: {
      legend: { position: 'top' as const, labels: { color: '#94a3b8', font: { family: 'Inter', weight: 'bold' } } }
    }
  };

  if (semesters.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <div className="w-24 h-24 bg-brand/10 rounded-full flex items-center justify-center text-5xl mb-6">🎓</div>
        <h3 className="text-2xl font-bold mb-2">Welcome, {profile.name || 'Student'}!</h3>
        <p className="text-text-muted max-w-md mx-auto mb-8">
          Your dashboard is empty. Add your semester data to start tracking your academic journey.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-12 pb-32">
      {/* Top Banner Stats */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="glass-card rounded-none p-8 flex flex-col justify-between h-48 border-l-4 border-brand shadow-xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
            <GraduationCap className="w-12 h-12 text-brand" />
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] neon-text leading-none">Current_Archive</span>
          <div>
            <h4 className="text-5xl font-display font-black text-brand neon-text leading-none">{cgpa.toFixed(2)}</h4>
            <p className="text-[10px] text-slate-600 font-black uppercase mt-4 tracking-widest leading-none">Global_Score</p>
          </div>
        </div>

        <div className="glass-card rounded-none p-8 flex flex-col justify-between h-48 border-l-4 border-white/5 shadow-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
            <Layers className="w-12 h-12 text-white" />
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] neon-text leading-none">History_Registry</span>
          <div>
            <h4 className="text-5xl font-display font-black text-slate-100 leading-none">{semesters.length}</h4>
            <p className="text-[10px] text-slate-600 font-black uppercase mt-4 tracking-widest leading-none">Cycles_Logged</p>
          </div>
        </div>

        <div className="glass-card rounded-none p-8 flex flex-col justify-between h-48 border-l-4 border-white/5 shadow-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
            <TrendingUp className="w-12 h-12 text-white" />
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] neon-text leading-none">Operational_Status</span>
          <div className="space-y-4">
            <h4 className="text-xl font-display font-black text-emerald-500 leading-tight uppercase neon-text">{classification.label}</h4>
            <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest leading-none">Stability_Index</p>
          </div>
        </div>

        <div className="glass-card rounded-none p-8 flex flex-col justify-between h-48 border-l-4 border-white/5 shadow-xl relative overflow-hidden group">
           <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform">
            <Zap className="w-12 h-12 text-white" />
          </div>
          <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.4em] neon-text leading-none">Unit_Resonance</span>
          <div>
            <h4 className="text-5xl font-display font-black text-slate-100 leading-none">{tc}</h4>
            <p className="text-[10px] text-slate-600 font-black uppercase mt-4 tracking-widest leading-none">Matrix_Units</p>
          </div>
        </div>
      </section>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <section className="lg:col-span-2 space-y-8">
          <div className="flex justify-between items-center px-2">
            <h3 className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-4 tracking-[0.6em] neon-text leading-none">
              <TrendingUp className="w-6 h-6 text-brand" /> Performance_History
            </h3>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                 <div className="w-2 h-2 rounded-none bg-brand shadow-[0_0_8px_#ff003c]" />
                 <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest leading-none">SGPA_VECTOR</span>
              </div>
            </div>
          </div>
          
          <div className="glass-card rounded-none p-6 h-[400px] shadow-2xl relative border border-white/5">
            <Line 
              data={{
                labels: semesters.map(s => s.name.toUpperCase()),
                datasets: [
                  {
                    label: 'SGPA',
                    data: semesters.map(s => s.sgpa),
                    borderColor: '#ff003c',
                    backgroundColor: 'rgba(255, 0, 60, 0.1)',
                    tension: 0.2,
                    fill: true,
                    pointRadius: 4,
                    pointBackgroundColor: '#ff003c',
                    borderWidth: 3,
                  }
                ]
              }} 
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: { min: 0, max: 10, ticks: { color: '#333', font: { family: 'monospace', weight: '900', size: 10 } }, grid: { color: 'rgba(255, 255, 255, 0.05)' } },
                  x: { ticks: { color: '#333', font: { family: 'monospace', weight: '900', size: 10 } }, grid: { display: false } }
                },
                plugins: {
                  legend: { display: false }
                }
              } as any} 
            />
          </div>
        </section>

        <section className="space-y-8">
           <h3 className="text-[10px] font-black text-slate-500 uppercase flex items-center gap-4 tracking-[0.6em] neon-text leading-none pl-2">
            <Layers className="w-6 h-6 text-brand" /> Operational_Feed
          </h3>
          <div className="glass-card rounded-none p-8 space-y-6 shadow-2xl border border-white/5">
             {semesters.length === 0 ? (
               <div className="text-center py-20 opacity-20">
                 <p className="text-[10px] font-black uppercase tracking-[0.4em]">Matrix_Empty</p>
               </div>
             ) : (
               semesters.slice().reverse().map((sem) => (
                 <div key={sem.id} className="group p-6 bg-white/5 hover:bg-white/10 border-l-2 border-transparent hover:border-brand rounded-none transition-all cursor-default relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-1 h-8 bg-brand/40 animate-pulse" />
                    </div>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest opacity-60">SEM_{sem.name.slice(-1) || 'X'}</span>
                      <span className="text-xl font-display font-black text-brand neon-text leading-none">{sem.sgpa.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between items-end">
                      <h5 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{sem.name}</h5>
                      <span className="text-[10px] text-slate-600 font-mono opacity-40 uppercase">{sem.tc} UNITS</span>
                    </div>
                 </div>
               ))
             )}
          </div>
        </section>
      </div>
    </div>
  );
}
