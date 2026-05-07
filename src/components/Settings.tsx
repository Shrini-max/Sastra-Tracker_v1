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
    <div className="space-y-8 pb-32">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Profile Section */}
        <section className="glass-card rounded-none p-10 shadow-2xl shadow-brand/5 relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1 h-full bg-brand/30" />
          <h3 className="text-[10px] font-black text-slate-500 mb-8 flex items-center gap-3 tracking-[0.4em] uppercase neon-text">
            <ShieldCheck className="w-5 h-5 text-brand" /> Identity Matrix
          </h3>
          <div className="space-y-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-brand uppercase tracking-widest px-1 opacity-60">Architect Name</label>
              <input 
                type="text" 
                value={profile.name}
                onChange={(e) => onUpdate({ profile: { ...profile, name: e.target.value }})}
                className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 placeholder:text-slate-800 transition-all font-mono"
                placeholder="e.g. SHRINIT"
              />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-brand uppercase tracking-widest px-1 opacity-60">Study Branch</label>
              <input 
                type="text" 
                value={profile.branch}
                onChange={(e) => onUpdate({ profile: { ...profile, branch: e.target.value }})}
                className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 transition-all font-mono"
              />
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-brand uppercase tracking-widest px-1 opacity-60">Batch Node</label>
                <input 
                  type="text" 
                  value={profile.batch}
                  onChange={(e) => onUpdate({ profile: { ...profile, batch: e.target.value }})}
                  className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 transition-all font-mono"
                  placeholder="2023–27"
                />
              </div>
              <div className="space-y-3">
                <label className="text-[10px] font-black text-brand uppercase tracking-widest px-1 opacity-60">Scheme Arc</label>
                <select 
                  value={profile.programme}
                  onChange={(e) => onUpdate({ profile: { ...profile, programme: e.target.value as any }})}
                  className="w-full bg-white/5 border-b border-brand/20 rounded-none px-6 py-4 text-sm font-black text-slate-200 focus:border-brand focus:bg-brand/5 transition-all appearance-none font-mono"
                >
                  <option value="btech" className="bg-black">B.TECH (8 SEM)</option>
                  <option value="mtech" className="bg-black">INTEGRATED (10 SEM)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Sync Strategy */}
        <section className="glass-card rounded-none p-10 relative overflow-hidden group shadow-2xl shadow-brand/5">
          <div className="absolute inset-0 bg-brand/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          <h3 className="text-[10px] font-black text-slate-500 mb-8 flex items-center gap-3 tracking-[0.4em] uppercase neon-text">
            <RefreshCcw className="w-5 h-5 text-brand" /> Cloud Resilience
          </h3>
          
          {user ? (
            <div className="flex flex-col items-center sm:items-start gap-8 relative z-10">
              <div className="relative">
                <div className="w-24 h-24 bg-slate-900 rounded-none flex items-center justify-center border-4 border-slate-800 overflow-hidden shadow-2xl">
                  <img src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.displayName}`} className="w-full h-full object-cover grayscale brightness-150" alt="" />
                </div>
                <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-none bg-brand border-4 border-black shadow-lg flex items-center justify-center">
                  <div className="w-2 h-2 rounded-none bg-white animate-pulse" />
                </div>
              </div>
              <div className="flex-1 text-center sm:text-left space-y-2">
                <h4 className="text-3xl font-display font-black tracking-[0.1em] text-slate-100 uppercase neon-text">{user.displayName}</h4>
                <p className="text-slate-500 text-xs font-black uppercase tracking-[0.2em]">{user.email}</p>
                <div className="pt-6 flex flex-wrap justify-center sm:justify-start gap-6">
                  <div className="flex items-center gap-2 px-4 py-2 bg-brand/10 text-brand rounded-none text-[10px] font-black uppercase tracking-widest border border-brand/20 neon-text">
                    Uplink Established
                  </div>
                  <button onClick={logout} className="text-[10px] font-black uppercase text-red-500 hover:bg-brand hover:text-white px-5 py-2 rounded-none transition-all tracking-[0.2em] border-2 border-brand/20">
                    Terminate Link
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10 relative z-10">
              <div className="max-w-md mx-auto space-y-8">
                <div className="w-20 h-20 bg-brand/10 rounded-none mx-auto flex items-center justify-center text-brand border border-brand/20">
                  <RefreshCcw className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="text-xl font-black tracking-[0.1em] text-slate-100 uppercase mb-2">Initialize Data Sync</h4>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">Link your account to enable architectural redundancy across all physical interfaces.</p>
                </div>
                <button 
                  onClick={login}
                  className="w-full py-5 bg-brand hover:bg-brand-dark text-white rounded-none font-black text-[11px] uppercase tracking-[0.4em] shadow-2xl shadow-brand/30 active:scale-95 transition-all neon-text"
                >
                  Authorize Google Link
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Data Operations */}
      <section className="glass-card rounded-none p-12 shadow-2xl shadow-black/40 border border-white/5">
        <h3 className="text-[10px] font-black text-slate-500 mb-10 flex items-center gap-3 tracking-[0.4em] uppercase neon-text">
          <Download className="w-5 h-5 text-brand" /> Lifecycle Management
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <button 
            onClick={handleExport}
            className="group flex flex-col items-center justify-center gap-4 p-8 bg-white/5 border border-transparent hover:border-brand/30 rounded-none transition-all hover:scale-[1.02] shadow-sm"
          >
            <div className="w-12 h-12 bg-black rounded-none flex items-center justify-center text-slate-600 group-hover:text-brand transition-colors border border-white/5 shadow-sm">
              <Download className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 group-hover:text-brand transition-colors">Export .JSON</span>
          </button>
          
          <label className="group flex flex-col items-center justify-center gap-4 p-8 bg-white/5 border border-transparent hover:border-brand/30 rounded-none transition-all hover:scale-[1.02] cursor-pointer shadow-sm">
            <div className="w-12 h-12 bg-black rounded-none flex items-center justify-center text-slate-600 group-hover:text-brand transition-colors border border-white/5 shadow-sm">
              <Upload className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 group-hover:text-brand transition-colors">Restore State</span>
            <input type="file" accept=".json" onChange={handleImport} className="hidden" />
          </label>

          <button 
            onClick={resetData}
            className="group flex flex-col items-center justify-center gap-4 p-8 bg-brand/5 border border-transparent hover:border-brand/30 rounded-none transition-all hover:scale-[1.02] shadow-sm"
          >
            <div className="w-12 h-12 bg-black rounded-none flex items-center justify-center text-brand/40 group-hover:text-brand transition-colors border border-brand/20 shadow-sm">
              <Trash2 className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-brand/60 group-hover:text-brand transition-colors">Purge Node</span>
          </button>
        </div>
      </section>

      <footer className="text-center pt-20 border-t border-white/5">
        <div className="flex justify-center gap-10 mb-8">
          <a href="#" className="w-14 h-14 rounded-none bg-black border border-white/5 flex items-center justify-center text-slate-500 hover:text-brand transition-all shadow-sm hover:scale-110">
            <Github className="w-6 h-6" />
          </a>
          <a href="#" className="w-14 h-14 rounded-none bg-black border border-white/5 flex items-center justify-center text-slate-500 hover:text-brand transition-all shadow-sm hover:scale-110">
            <ExternalLink className="w-6 h-6" />
          </a>
        </div>
        <p className="text-[11px] font-black text-slate-600 uppercase tracking-[0.8em] font-mono">Nexus Arced // [2026.SYS]</p>
      </footer>
    </div>
  );
}
