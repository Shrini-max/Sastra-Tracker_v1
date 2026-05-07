import { User as FirebaseUser } from 'firebase/auth';
import { AppData, InternalTemplate } from '../types';
import { RefreshCcw, LogOut, Download, Upload, Trash2, ShieldCheck, Github, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';
import { DEFAULT_TEMPLATES } from '../constants';

interface SettingsProps {
  data: AppData;
  onUpdate: (data: Partial<AppData>) => void;
  user: FirebaseUser | null;
  login: () => void;
  logout: () => void;
}

export default function Settings({ data, onUpdate, user, login, logout }: SettingsProps) {
  const { profile, templates = DEFAULT_TEMPLATES } = data;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sastra_tracker_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: any) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target?.result as string);
        if (imported.semesters && imported.profile) {
          onUpdate(imported);
          alert('Data imported successfully!');
        }
      } catch (err) {
        alert('Invalid backup file');
      }
    };
    reader.readAsText(file);
  };

  const resetData = () => {
    if (confirm('Are you absolute sure? This will PERMANENTLY delete all local and cloud data.')) {
      onUpdate({
        semesters: [],
        profile: { name: '', branch: 'Electronics & Communication Engineering', batch: '', programme: 'btech' },
        arrearOverrides: {},
        arrearCIA: {},
        plannedCourses: [],
        updatedAt: new Date().toISOString()
      });
    }
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Profile Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm">
        <h3 className="font-bold flex items-center gap-2 mb-6 uppercase text-[10px] tracking-widest text-slate-400">
          <ShieldCheck className="w-4 h-4 text-blue-600" /> Academic Account Profile
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Institutional Name</label>
            <input 
              type="text" 
              value={profile.name}
              onChange={(e) => onUpdate({ profile: { ...profile, name: e.target.value }})}
              className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-sm font-bold text-slate-700"
              placeholder="e.g. John Doe"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Study Branch</label>
            <input 
              type="text" 
              value={profile.branch}
              onChange={(e) => onUpdate({ profile: { ...profile, branch: e.target.value }})}
              className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-sm font-bold text-slate-700"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Batch Identifier</label>
            <input 
              type="text" 
              value={profile.batch}
              onChange={(e) => onUpdate({ profile: { ...profile, batch: e.target.value }})}
              className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-sm font-bold text-slate-700"
              placeholder="e.g. 2023–27"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Programme Matrix</label>
            <select 
              value={profile.programme}
              onChange={(e) => onUpdate({ profile: { ...profile, programme: e.target.value as any }})}
              className="w-full bg-slate-50 border border-slate-200 rounded px-4 py-2.5 text-sm font-bold text-slate-700"
            >
              <option value="btech">B.Tech Sequence (08)</option>
              <option value="mtech">Integrated Matrix (10)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Sync Strategy */}
      <section className="bg-white border border-slate-200 rounded-lg p-8 relative overflow-hidden group shadow-sm">
        <div className="absolute inset-0 bg-blue-50/30 opacity-0 group-hover:opacity-100 transition-opacity" />
        <h3 className="font-bold flex items-center gap-2 mb-6 uppercase text-[10px] tracking-widest text-slate-400">
          <RefreshCcw className="w-4 h-4 text-blue-600" /> Persistence Layer
        </h3>
        
        {user ? (
          <div className="flex flex-col sm:flex-row items-center gap-6 relative">
            <div className="w-16 h-16 bg-slate-100 rounded-lg flex items-center justify-center border border-slate-200 overflow-hidden shadow-sm">
              <img src={user.photoURL || ''} className="w-full h-full object-cover" alt="" />
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h4 className="text-lg font-black tracking-tight text-slate-800">{user.displayName}</h4>
              <p className="text-slate-400 text-xs mb-4 uppercase font-bold tracking-wider">{user.email}</p>
              <div className="flex flex-wrap justify-center sm:justify-start gap-4">
                <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded text-[9px] font-bold uppercase tracking-wider">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Operational
                </div>
                <button onClick={logout} className="text-[10px] font-black uppercase text-red-500 hover:text-red-400 transition-colors tracking-widest flex items-center gap-1.5 border-b border-red-200 pb-0.5">
                  <LogOut className="w-3 h-3" /> Terminate Session
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 relative">
            <div className="max-w-md mx-auto">
              <h4 className="text-sm font-bold uppercase tracking-widest text-slate-800 mb-3">Sync Node Connection</h4>
              <p className="text-xs text-slate-400 mb-8 font-medium px-4">Initialize cloud persistence to redundant storage nodes for cross-device availability.</p>
              <button 
                onClick={login}
                className="inline-flex items-center gap-3 px-8 py-3.5 bg-blue-600 text-white rounded font-bold text-xs uppercase tracking-widest shadow-lg shadow-blue-600/20 active:scale-95 transition-transform"
              >
                Establish Secure Auth
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Data Operations */}
      <section className="bg-white border border-slate-200 rounded-lg p-8 shadow-sm">
        <h3 className="font-bold flex items-center gap-2 mb-6 uppercase text-[10px] tracking-widest text-slate-400">
          <Download className="w-4 h-4" /> Repository Operations
        </h3>
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={handleExport}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded text-[10px] font-bold uppercase tracking-widest text-slate-600 transition-all"
          >
            <Download className="w-3.5 h-3.5" /> Export Data Object
          </button>
          
          <label className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded text-[10px] font-bold uppercase tracking-widest text-slate-600 transition-all cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Ingest Data Source
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>

          <button 
            onClick={resetData}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-red-50 border border-red-100 text-red-600 hover:bg-red-100 rounded text-[10px] font-bold uppercase tracking-widest transition-all"
          >
            <Trash2 className="w-3.5 h-3.5" /> Wipe Repository
          </button>
        </div>
      </section>

      <footer className="text-center pt-8 border-t border-slate-100">
        <div className="flex justify-center gap-6 mb-4">
          <a href="#" className="text-slate-300 hover:text-blue-600 transition-colors"><Github className="w-5 h-5" /></a>
          <a href="#" className="text-slate-300 hover:text-blue-600 transition-colors"><ExternalLink className="w-5 h-5" /></a>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Built for SASTRA Students · 2026</p>
      </footer>
    </div>
  );
}
