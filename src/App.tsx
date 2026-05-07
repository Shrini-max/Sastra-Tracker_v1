import { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Calculator, 
  PlusCircle, 
  TrendingUp, 
  Settings as SettingsIcon,
  LogOut,
  User,
  RefreshCcw,
  Menu,
  X,
  Moon,
  Sun
} from 'lucide-react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, FB_ON } from './lib/firebase';
import { AppData, Semester } from './types';
import { DEFAULT_TEMPLATES, PROGRAMMES } from './constants';
import { calculateCGPA, cn, uid } from './lib/utils';
import Dashboard from './components/Dashboard';
import InternalsCalc from './components/InternalsCalc';
import SemesterManager from './components/SemesterManager';
import Predictor from './components/Predictor';
import Settings from './components/Settings';
import { AnimatePresence, motion } from 'motion/react';

const DATA_VERSION = 4;
const KEY = 'sastra_v4';

const initialData: AppData = {
  version: DATA_VERSION,
  updatedAt: null,
  profile: { name: '', branch: 'Electronics & Communication Engineering', batch: '', programme: 'btech' },
  semesters: [],
  templates: DEFAULT_TEMPLATES,
  plannedCourses: [],
  arrearOverrides: {},
  arrearCIA: {}
};

export default function App() {
  const [data, setData] = useState<AppData>(() => {
    const local = localStorage.getItem(KEY);
    if (local) {
      try {
        const parsed = JSON.parse(local);
        // Basic migration if needed
        return { ...initialData, ...parsed };
      } catch (e) {
        return initialData;
      }
    }
    return initialData;
  });

  const [activeTab, setActiveTab] = useState('dashboard');
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<'offline' | 'syncing' | 'synced'>('offline');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
  });

  useEffect(() => {
    localStorage.setItem('theme', theme);
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [theme]);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(data));
  }, [data]);

  // Firebase Auth
  useEffect(() => {
    if (!FB_ON) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u) {
        setSyncStatus('syncing');
        // Initial load from cloud
        getDoc(doc(db, 'users', u.uid, 'data', 'main')).then((snap) => {
          if (snap.exists()) {
            const cloudData = snap.data() as AppData;
            // Conflict resolution: keep newer version or ask user (defaulting to newer for now)
            const localDate = data.updatedAt ? new Date(data.updatedAt).getTime() : 0;
            const cloudDate = cloudData.updatedAt ? new Date(cloudData.updatedAt).getTime() : 0;
            if (cloudDate > localDate) {
              setData(cloudData);
            }
          }
          setSyncStatus('synced');
        });
      } else {
        setSyncStatus('offline');
      }
    });
  }, []);

  // Real-time Cloud Sync
  useEffect(() => {
    if (!user || !FB_ON) return;
    const timeout = setTimeout(async () => {
      setSyncStatus('syncing');
      try {
        const updatedData = { ...data, updatedAt: new Date().toISOString() };
        await setDoc(doc(db, 'users', user.uid, 'data', 'main'), updatedData);
        setSyncStatus('synced');
      } catch (e) {
        console.error('Sync failed', e);
        setSyncStatus('offline');
      }
    }, 1000);
    return () => clearTimeout(timeout);
  }, [data, user]);

  const handleUpdateData = (newData: Partial<AppData>) => {
    setData(prev => ({ ...prev, ...newData, updatedAt: new Date().toISOString() }));
  };

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (e) {
      console.error('Login failed', e);
    }
  };

  const logout = () => signOut(auth);

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'internals', label: 'Internals', icon: Calculator },
    { id: 'semester', label: 'Add Sem', icon: PlusCircle },
    { id: 'predictor', label: 'Predictor', icon: TrendingUp },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  const cgpa = useMemo(() => calculateCGPA(data.semesters), [data.semesters]);

  const renderTab = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard data={data} onUpdate={handleUpdateData} />;
      case 'internals': return <InternalsCalc data={data} onUpdate={handleUpdateData} />;
      case 'semester': return <SemesterManager data={data} onUpdate={handleUpdateData} />;
      case 'predictor': return <Predictor data={data} onUpdate={handleUpdateData} />;
      case 'settings': return <Settings data={data} onUpdate={handleUpdateData} user={user} login={login} logout={logout} />;
      default: return null;
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen overflow-hidden font-sans bg-slate-950 text-slate-100">
      {/* Sidebar Rail */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-24 transform transition-all duration-500 md:relative md:translate-x-0 flex flex-col items-center py-8 gap-12 bg-black border-slate-900 border-r shadow-2xl shadow-black/5",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="w-12 h-12 bg-brand rounded-none flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-brand/20 active:scale-90 transition-transform neon-text">
          S
        </div>
        
        <nav className="flex flex-col items-center gap-4 w-full px-4">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setIsMobileMenuOpen(false); }}
              title={tab.label}
              className={cn(
                "p-4 rounded-none transition-all duration-300 relative group flex flex-col items-center gap-1 w-full",
                activeTab === tab.id 
                  ? "bg-brand text-white shadow-xl shadow-brand/20" 
                  : "text-slate-500 hover:text-slate-200 hover:bg-slate-900"
              )}
            >
              <tab.icon className={cn("w-6 h-6 transition-transform group-hover:scale-110", activeTab === tab.id ? "stroke-[2.5]" : "")} />
              <span className={cn(
                "text-[9px] font-black uppercase tracking-tighter transition-all",
                activeTab === tab.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"
              )}>{tab.label.slice(0, 4)}</span>
            </button>
          ))}
        </nav>

        <div className="mt-auto flex flex-col items-center gap-6 w-full px-4">
          <div className="relative group cursor-pointer" onClick={() => setActiveTab('settings')}>
            <div className="w-12 h-12 rounded-none bg-slate-900/50 border-2 border-transparent group-hover:border-brand p-1 transition-all overflow-hidden">
              <img 
                src={user?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.displayName || 'guest'}`} 
                className="w-full h-full object-cover grayscale brightness-125" 
                alt="Profile" 
              />
            </div>
            <div className={cn(
              "absolute -bottom-1 -right-1 w-3 h-3 rounded-none",
              syncStatus === 'synced' ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]"
            )} />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden relative">
        {/* Top Header */}
        <header className="h-20 flex items-center justify-between px-10 z-40 transition-colors bg-black/40 backdrop-blur-3xl border-b border-white/5">
          <div className="flex items-center gap-6">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-3 bg-slate-900 rounded-none text-slate-500">
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-brand uppercase tracking-[0.5em] mb-1 neon-text">
                SASTRA.NET // UNIT-K
              </span>
              <h2 className="text-xl font-display font-black text-slate-100 tracking-[0.2em] uppercase">
                {tabs.find(t => t.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-10">
            <div className="flex items-center gap-4 bg-slate-900/50 rounded-none p-3 px-6 brutalist-border">
              <div className="text-right">
                <p className="text-[9px] font-black uppercase text-slate-500 tracking-widest leading-none mb-1 opacity-50">SCORE_DATA</p>
                <p className="text-2xl font-display font-black text-brand neon-text leading-none">{cgpa.toFixed(2)}</p>
              </div>
              <div className="w-10 h-10 rounded-none bg-brand/5 flex items-center justify-center text-brand">
                <LayoutDashboard className="w-5 h-5" />
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden pt-4 pb-24 px-6 md:px-12 bg-[#020202]">
          <AnimatePresence mode="wait">
            <motion.div
              layout
              key={activeTab}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
              className="max-w-7xl mx-auto w-full h-full"
            >
              {renderTab()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Global Progress Line (Top Decor) */}
        <div className="absolute top-20 left-0 right-0 h-px bg-white/5" />
      </main>

      {/* Mobile Nav Overlay */}
      {isMobileMenuOpen && (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-md z-[45] md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-6 left-6 right-6 h-20 rounded-none border flex justify-around items-center px-4 z-50 shadow-2xl bg-black/90 border-slate-900 backdrop-blur-2xl">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1.5 p-3 rounded-none transition-all duration-300",
              activeTab === tab.id ? "text-brand bg-brand/5 scale-110" : "text-slate-600 hover:text-slate-200"
            )}
          >
            <tab.icon className={cn("w-6 h-6", activeTab === tab.id ? "stroke-[2.5]" : "")} />
            {activeTab === tab.id && <motion.div layoutId="mobile-indicator" className="w-1 h-1 bg-current" />}
          </button>
        ))}
      </nav>
    </div>
  );
}
