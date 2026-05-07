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
import { AnimatePresence, motion } from 'framer-motion';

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
    <div className={cn(
      "flex flex-col md:flex-row h-screen overflow-hidden",
      theme === 'dark' ? "bg-slate-900 text-slate-100" : "bg-slate-50 text-slate-900"
    )}>
      {/* Side Icon Rail */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-16 transform transition-transform duration-300 md:relative md:translate-x-0 flex flex-col items-center py-6 gap-8",
        theme === 'dark' ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200",
        "border-r",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold text-lg mb-4">🎓</div>
        
        <nav className="flex flex-col items-center gap-6 w-full">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setIsMobileMenuOpen(false); }}
              title={tab.label}
              className={cn(
                "p-2.5 rounded transition-all duration-200 relative group",
                activeTab === tab.id 
                  ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600" 
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/50"
              )}
            >
              <tab.icon className="w-6 h-6" />
              {activeTab === tab.id && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-blue-600 rounded-r shadow-[0_0_10px_rgba(37,99,235,0.3)]" />
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto flex flex-col items-center gap-4">
          <button 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            className="p-2.5 rounded text-slate-400 hover:text-blue-600 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
          >
            {theme === 'light' ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6" />}
          </button>
          <div className={cn(
            "w-2 h-2 rounded-full",
            syncStatus === 'synced' ? "bg-emerald-500" : "bg-amber-400"
          )} />
          {user ? (
            <button onClick={logout} className="p-2 text-slate-300 hover:text-red-500 transition-colors">
              <LogOut className="w-5 h-5" />
            </button>
          ) : (
            <button onClick={login} className="p-2 text-slate-300 hover:text-blue-600 transition-colors">
              <User className="w-5 h-5" />
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className={cn(
          "h-14 flex items-center justify-between px-6 z-40 border-b",
          theme === 'dark' ? "bg-slate-800 border-slate-700" : "bg-white border-slate-200"
        )}>
          <div className="flex items-center gap-3">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-2 text-slate-400">
              {isMobileMenuOpen ? <X /> : <Menu />}
            </button>
            <span className={cn(
              "font-bold tracking-tight text-lg uppercase",
              theme === 'dark' ? "text-slate-200" : "text-slate-800"
            )}>
              {tabs.find(t => t.id === activeTab)?.label} <span className="text-blue-600">PANEL</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-6">
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-widest leading-none mb-1">Global Weight</p>
              <p className="text-sm text-blue-600 font-bold">{cgpa.toFixed(2)} CGPA</p>
            </div>
            {user && (
              <div className="flex items-center gap-3 pl-6 border-l border-slate-100 dark:border-slate-700">
                <div className="text-right">
                  <p className={cn(
                    "text-xs font-bold truncate max-w-[120px]",
                    theme === 'dark' ? "text-slate-200" : "text-slate-800"
                  )}>{user.displayName?.split(' ')[0]}</p>
                  <p className="text-[9px] font-bold text-emerald-500 uppercase flex items-center gap-1 justify-end">
                    <RefreshCcw className="w-2.5 h-2.5" /> Live
                  </p>
                </div>
                <img src={user.photoURL || ''} className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600" alt="" />
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Workspace */}
        <div className={cn(
          "flex-1 overflow-y-auto overflow-x-hidden p-6 md:p-8",
          theme === 'dark' ? "bg-slate-900" : "bg-slate-50/50"
        )}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="max-w-6xl mx-auto w-full"
            >
              {renderTab()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Status Bar */}
        <footer className="h-8 bg-slate-900 text-slate-400 text-[10px] flex items-center justify-between px-6 uppercase tracking-widest font-bold">
          <div className="flex gap-6">
            <span>Core v4.0.2</span>
            <span>Status: {syncStatus === 'synced' ? 'Online' : 'Pending'}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className={cn("w-1.5 h-1.5 rounded-full", syncStatus === 'synced' ? "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "bg-amber-400")} />
            <span>SASTRA Internal Network</span>
          </div>
        </footer>
      </main>

      {/* Mobile Nav */}
      <nav className={cn(
        "md:hidden fixed bottom-0 left-0 right-0 border-t flex justify-around p-3 z-50 transition-colors",
        theme === 'dark' ? "bg-slate-800/90 border-slate-700" : "bg-white/90 border-slate-200",
        "backdrop-blur-xl"
      )}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded transition-all",
              activeTab === tab.id ? "text-blue-600" : "text-slate-400 dark:text-slate-500"
            )}
          >
            <tab.icon className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
