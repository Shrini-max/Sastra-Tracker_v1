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
import { AlertCircle, CheckCircle2, TrendingUp, GraduationCap, Layers } from 'lucide-react';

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
    <div className="space-y-8 pb-10">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          label="Cumulative GPA" 
          value={cgpa.toFixed(2)} 
          sub={classification.label}
          badge={classification.class}
          color={getGpaColor(cgpa)}
        />
        <MetricCard 
          label="Last SGPA" 
          value={lastSem?.sgpa.toFixed(2) || '—'} 
          sub={lastSem?.name || 'No data'}
          color={getGpaColor(lastSem?.sgpa || 0)}
        />
        <MetricCard 
          label="Credits Earned" 
          value={`${tc}`} 
          max={`/ ${rules.totalCredits}`}
          sub={
            <div className="w-full mt-2">
              <div className="flex justify-between text-[10px] font-bold mb-1">
                <span>PROGRESS</span>
                <span>{progress.toFixed(0)}%</span>
              </div>
              <div className="pbar"><div className="pfill bg-emerald-500" style={{ width: `${progress}%` }} /></div>
            </div>
          }
        />
        <MetricCard 
          label="Arrears Status" 
          value={hasArrears ? 'Active' : 'Clear'} 
          sub={hasArrears ? 'Action needed' : 'Outstanding results'}
          icon={hasArrears ? <AlertCircle className="w-8 h-8 text-red-500" /> : <CheckCircle2 className="w-8 h-8 text-emerald-500" />}
        />
      </div>

      {/* Chart Section */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 h-[400px] shadow-sm">
        <Line data={chartData} options={chartOptions as any} />
      </div>

      {/* History Table */}
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-100 dark:border-slate-700 flex justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <h3 className="font-bold text-slate-800 dark:text-slate-100">Semester History</h3>
          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded">
            {semesters.length} TOTAL
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
                <th className="px-6 py-3">Semester</th>
                <th className="px-6 py-3">Credits</th>
                <th className="px-6 py-3">SGPA</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700">
              {semesters.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="font-bold text-slate-800 dark:text-slate-100">{s.name}</p>
                    <p className="text-[10px] text-slate-400 font-medium uppercase">{s.courses.length} courses</p>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-500 dark:text-slate-400">{s.tc} pts</td>
                  <td className="px-6 py-4">
                    <span className="font-black text-lg" style={{ color: getGpaColor(s.sgpa) }}>{s.sgpa.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4">
                    {s.courses.some(c => c.pt === 0) ? (
                      <span className="text-[10px] font-bold text-red-600 uppercase tracking-tight bg-red-50 dark:bg-red-950/30 px-2.5 py-1 rounded border border-red-100 dark:border-red-900/50">Pending Arrears</span>
                    ) : (
                      <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-tight bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-1 rounded border border-emerald-100 dark:border-emerald-900/50">Cleared</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value, max, sub, badge, color, icon }: any) {
  return (
    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 relative overflow-hidden group hover:border-blue-600/30 transition-colors shadow-sm">
      <div className="absolute top-0 left-0 w-full h-1 bg-blue-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-500" />
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100" style={{ color }}>{value}</span>
        {max && <span className="text-sm font-bold text-slate-400 dark:text-slate-600">{max}</span>}
      </div>
      <div className="flex items-center gap-2">
        {typeof sub === 'string' ? <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{sub}</p> : sub}
        {badge && <span className={cn("text-[9px] font-black px-1.5 py-0.5 rounded border uppercase", badge.replace('border-amber-500/20', 'border-amber-200').replace('border-blue-500/20', 'border-blue-200').replace('border-purple-500/20', 'border-purple-200').replace('border-slate-500/20', 'border-slate-200'))}>{badge.split(' ').pop()}</span>}
      </div>
    </div>
  );
}
