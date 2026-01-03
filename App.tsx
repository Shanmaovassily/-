
import React, { useState, useEffect, useMemo } from 'react';
import { Settings, Plus, Activity, Clock, ArrowLeft, X, Edit2, Check, Trash2, PawPrint, Moon, Sun } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { BlindTapCounter } from './components/BlindTapCounter';
import { HistoryChart } from './components/HistoryChart';
import { HistoryList } from './components/HistoryList';
import { 
    getRecords, saveRecord, updateRecord, deleteRecord, 
    getSettings, saveSettings, 
    getCats, saveCat, deleteCat, getCurrentCatId, setCurrentCatId 
} from './services/storage';
import { BreathRecord, AppSettings, CatStatus, CatProfile, Theme } from './types';
import { STATUS_CONFIG, TRANSLATIONS } from './constants';

type TimeRange = 'today' | '3days' | '7days' | '30days';
type View = 'home' | 'history';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('home');
  const [isMeasuring, setIsMeasuring] = useState(false);
  
  // Modal States
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSettingsClosing, setIsSettingsClosing] = useState(false);
  
  const [isCatManagerOpen, setIsCatManagerOpen] = useState(false);
  const [isCatManagerClosing, setIsCatManagerClosing] = useState(false);
  
  // Cat Management Data
  const [cats, setCats] = useState<CatProfile[]>([]);
  const [currentCatId, setCatIdState] = useState<string>('');
  const [editingCat, setEditingCat] = useState<CatProfile | null>(null); // If set, we are in Add/Edit mode
  const [deleteConfirmCatId, setDeleteConfirmCatId] = useState<string | null>(null); // Track deletion confirmation
  const [exitingCatId, setExitingCatId] = useState<string | null>(null); // Track exit animation
  
  const [records, setRecords] = useState<BreathRecord[]>([]);
  const [settings, setSettings] = useState<AppSettings>(getSettings());
  
  // Dashboard Filters
  const [dashboardStatus, setDashboardStatus] = useState<CatStatus>(CatStatus.SLEEPING);
  const [timeRange, setTimeRange] = useState<TimeRange>('7days');

  // Localization shortcut
  const t = TRANSLATIONS[settings.language];

  // Theme Management
  useEffect(() => {
    const root = window.document.documentElement;
    const metaThemeColor = document.querySelector('meta[name="theme-color"]');
    
    // Default to light if not set
    const activeTheme = settings.theme || 'light';

    if (activeTheme === 'dark') {
        root.classList.add('dark');
        // Dark background #020617
        metaThemeColor?.setAttribute('content', '#020617');
    } else {
        root.classList.remove('dark');
        // Light background #F8FAFC
        metaThemeColor?.setAttribute('content', '#F8FAFC'); 
    }
  }, [settings.theme]);

  const toggleTheme = () => {
      // 1. Add class to force slow transitions on everything
      document.documentElement.classList.add('theme-transitioning');
      
      // 2. Change the theme state
      const newTheme = settings.theme === 'dark' ? 'light' : 'dark';
      updateSetting('theme', newTheme);

      // 3. Remove the class after the transition is done (750ms)
      // This restores snappy UI interactions for buttons/hovers
      setTimeout(() => {
          document.documentElement.classList.remove('theme-transitioning');
      }, 750);
  };

  useEffect(() => {
    // Initial Load
    const currentSettings = getSettings();
    setSettings(currentSettings);
    const loadedCats = getCats();
    setCats(loadedCats);
    
    // Determine active cat
    const storedCatId = getCurrentCatId();
    const activeId = storedCatId && loadedCats.find(c => c.id === storedCatId) 
        ? storedCatId 
        : (loadedCats[0]?.id || '');
        
    setCatIdState(activeId);
    if(activeId !== storedCatId) setCurrentCatId(activeId);
    
    setRecords(getRecords());
  }, []);

  // Compute active cat profile
  const currentCat = useMemo(() => 
    cats.find(c => c.id === currentCatId) || { name: 'Cat', breed: '', id: '' }
  , [cats, currentCatId]);

  // Compute records for current cat ONLY
  const catRecords = useMemo(() => 
    records.filter(r => r.catId === currentCatId)
  , [records, currentCatId]);

  // --- Helper Functions for Modal Animations ---
  const openCatManager = () => {
      setIsCatManagerOpen(true);
      setIsCatManagerClosing(false);
  };

  const closeCatManager = () => {
      setIsCatManagerClosing(true);
      setTimeout(() => {
          setIsCatManagerOpen(false);
          setIsCatManagerClosing(false);
          setEditingCat(null); // Reset edit state when fully closed
          setDeleteConfirmCatId(null); // Reset delete state
          setExitingCatId(null);
      }, 300); // 300ms matches animate-pop-out duration
  };

  const openSettings = () => {
      setIsSettingsOpen(true);
      setIsSettingsClosing(false);
  };

  const closeSettings = () => {
      setIsSettingsClosing(true);
      setTimeout(() => {
          setIsSettingsOpen(false);
          setIsSettingsClosing(false);
      }, 300);
  };

  // --- Actions ---

  const handleSwitchCat = (id: string) => {
      setCatIdState(id);
      setCurrentCatId(id);
  };

  const handleSaveCat = (cat: CatProfile) => {
      const updatedCats = saveCat(cat);
      setCats(updatedCats);
      setEditingCat(null);
      if (!currentCatId || !cats.find(c => c.id === cat.id)) {
          handleSwitchCat(cat.id);
      }
  };

  // 2-Step Deletion Logic with Animation
  const handleDeleteCat = (id: string) => {
      if (deleteConfirmCatId === id) {
          // Second click: Trigger exit animation
          setExitingCatId(id);
          
          // Wait for animation then delete
          setTimeout(() => {
              const updatedCats = deleteCat(id);
              setCats(updatedCats);
              if (currentCatId === id) {
                  const nextId = updatedCats[0]?.id || '';
                  handleSwitchCat(nextId);
              }
              setDeleteConfirmCatId(null);
              setExitingCatId(null);
          }, 300); // 300ms transition time
      } else {
          // First click: Request confirmation
          setDeleteConfirmCatId(id);
          if (navigator.vibrate) navigator.vibrate(20);
          
          // Auto-reset after 3 seconds if not confirmed
          setTimeout(() => {
              setDeleteConfirmCatId(prev => prev === id ? null : prev);
          }, 3000);
      }
  };

  const handleSaveRecord = (record: BreathRecord) => {
    // Attach current cat ID to the record
    const recordWithCat = { ...record, catId: currentCatId };
    const updated = saveRecord(recordWithCat);
    setRecords(updated);
    setIsMeasuring(false);
    setDashboardStatus(record.status);
  };

  const handleDeleteRecord = (id: string) => {
    const updated = deleteRecord(id);
    setRecords(updated);
  };

  const handleUpdateStatus = (id: string, newStatus: CatStatus) => {
    const record = records.find(r => r.id === id);
    if (record) {
      const updatedRecord = { ...record, status: newStatus };
      const updatedList = updateRecord(updatedRecord);
      setRecords(updatedList);
    }
  };

  const updateSetting = (key: keyof AppSettings, value: any) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  const statusRecords = useMemo(() => {
      return catRecords.filter(r => r.status === dashboardStatus);
  }, [catRecords, dashboardStatus]);

  const chartData = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    let cutoff = 0;
    const getCutoffDate = (daysToSubtract: number) => {
        const d = new Date(todayStart);
        d.setDate(d.getDate() - daysToSubtract);
        return d.getTime();
    };

    switch (timeRange) {
        case 'today': cutoff = todayStart.getTime(); break;
        case '3days': cutoff = getCutoffDate(2); break;
        case '7days': cutoff = getCutoffDate(6); break;
        case '30days': cutoff = getCutoffDate(29); break;
    }
    return statusRecords.filter(r => r.timestamp >= cutoff);
  }, [statusRecords, timeRange]);

  const avgBpm = useMemo(() => {
    if (statusRecords.length === 0) return 0;
    const recent = statusRecords.slice(0, 10);
    const sum = recent.reduce((acc, curr) => acc + curr.bpm, 0);
    return Math.round(sum / recent.length);
  }, [statusRecords]);

  // Traffic Light Logic
  const healthStatus = useMemo(() => {
     if (statusRecords.length === 0) {
         return { 
             label: t.feedback.noData.label, 
             color: 'text-slate-500 dark:text-slate-500', 
             dot: 'bg-slate-400 dark:bg-slate-600',
             title: t.feedback.noData.title,
             desc: t.feedback.noData.desc(t.status[dashboardStatus])
         };
     }

     // Use the LATEST record for status evaluation to match the large displayed number
     // This prevents the "Latest is 44 (High) but Avg is 38 (Medium)" confusion
     const latestBpm = statusRecords[0].bpm;

     if (dashboardStatus === CatStatus.POST_EXERCISE) {
         return {
             label: t.feedback.postExercise.label, 
             color: 'text-blue-500 dark:text-blue-400', 
             dot: 'bg-blue-500',
             title: t.feedback.postExercise.title,
             desc: t.feedback.postExercise.desc
         };
     }
     
     const diff = latestBpm - settings.thresholdBpm;

     if (diff > 10) {
        return { 
            label: t.feedback.danger.label, 
            color: 'text-red-500 dark:text-red-400', 
            dot: 'bg-red-500',
            title: t.feedback.danger.title,
            desc: t.feedback.danger.desc
        };
     }
     
     if (diff >= 0) {
         return { 
             label: t.feedback.warning.label, 
             color: 'text-orange-500 dark:text-orange-400', 
             dot: 'bg-orange-500',
             title: t.feedback.warning.title,
             desc: t.feedback.warning.desc
         };
     }

     return { 
         label: t.feedback.safe.label, 
         color: 'text-emerald-500 dark:text-emerald-400', 
         dot: 'bg-emerald-500',
         title: t.feedback.safe.title,
         desc: t.feedback.safe.desc
     };
  }, [statusRecords, settings.thresholdBpm, dashboardStatus, t]);

  if (isMeasuring) {
    return (
      <BlindTapCounter 
        settings={settings}
        onSave={handleSaveRecord}
        onCancel={() => setIsMeasuring(false)}
      />
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col font-sans bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-gray-100">
      
      {currentView === 'home' && (
          // Header
          <header className="sticky top-0 z-30 bg-slate-50/80 dark:bg-[#020617]/80 backdrop-blur-xl px-6 pt-12 pb-4 border-b border-slate-200 dark:border-white/5 flex justify-between items-center animate-in slide-in-from-top-2">
            <div onClick={openCatManager} className="cursor-pointer group active-press">
                 <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-3 tracking-tight">
                    {currentCat.name}
                    <div className="bg-slate-200 dark:bg-white/5 p-1.5 rounded-full border border-slate-300 dark:border-white/10 opacity-50 group-hover:opacity-100">
                        <Edit2 size={14} className="text-slate-600 dark:text-white" />
                    </div>
                 </h1>
                 <p className="text-xs text-blue-500 dark:text-blue-200/60 font-bold tracking-wide mt-1 ml-0.5">{currentCat.breed}</p>
            </div>
            
            <div className="flex items-center gap-3">
                <button 
                    onClick={toggleTheme}
                    className="p-3 rounded-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white shadow-sm active-press"
                >
                    {settings.theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
                </button>
                <button 
                    onClick={openSettings}
                    className="p-3 rounded-full bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white shadow-sm active-press"
                >
                    <Settings size={20} strokeWidth={2} />
                </button>
            </div>
          </header>
      )}

      {/* Main Content */}
      <main className="flex-1 px-5 pt-8 pb-[calc(env(safe-area-inset-bottom)+6rem)] overflow-y-auto no-scrollbar space-y-5 z-20">
        
        {currentView === 'home' && (
            <div className="space-y-4 relative z-10">
                
                {/* Status Selector */}
                <div className="flex p-1.5 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-white/5 rounded-2xl mb-1 shadow-sm animate-slide-up-fade stagger-1">
                    {Object.values(CatStatus).map((status) => {
                        const isActive = dashboardStatus === status;
                        const config = STATUS_CONFIG[status];
                        return (
                            <button
                                key={status}
                                onClick={() => {
                                    setDashboardStatus(status);
                                }}
                                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold active-press ${
                                    isActive
                                    ? `bg-slate-100 dark:bg-[#1E293B] ${config.activeColor} shadow-sm scale-100 ring-1 ring-black/5 dark:ring-white/10`
                                    : 'text-slate-400 dark:text-gray-500 hover:bg-slate-50 dark:hover:bg-white/5 scale-[0.98]'
                                }`}
                            >
                                <config.icon 
                                    size={16} 
                                    strokeWidth={isActive ? 2.5 : 2} 
                                    className={`${isActive ? 'animate-scale-bounce' : ''}`} 
                                />
                                {t.status[status]}
                            </button>
                        )
                    })}
                </div>

                {/* Status Card (Updated Layout) */}
                <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-[#1E293B] p-6 shadow-sm border border-slate-200 dark:border-white/5 animate-slide-up-fade stagger-2 min-h-[160px] flex flex-col justify-center group">
                    
                    {/* Background Decorative Icon */}
                    {(() => {
                        const StatusIcon = STATUS_CONFIG[dashboardStatus].icon;
                        return (
                            <div className="absolute -right-6 -bottom-6 opacity-[0.07] dark:opacity-[0.04] transform -rotate-12 transition-all duration-500 group-hover:scale-110 group-hover:rotate-0">
                                <StatusIcon size={180} className={healthStatus.color} strokeWidth={1} />
                            </div>
                        );
                    })()}

                    <div className="relative z-10 flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-3">
                                <span className="relative flex h-2.5 w-2.5">
                                  {healthStatus.dot.includes('emerald') && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-40"></span>}
                                  {healthStatus.dot.includes('red') && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-40"></span>}
                                  {healthStatus.dot.includes('orange') && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-40"></span>}
                                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${healthStatus.dot}`}></span>
                                </span>
                                <span className={`text-xs font-bold tracking-wider uppercase ${healthStatus.color}`}>
                                    {healthStatus.label}
                                </span>
                            </div>
                            
                            <div className="animate-in fade-in">
                                <h2 className={`text-2xl font-bold tracking-tight mb-2 ${statusRecords.length > 0 ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-gray-500'}`}>
                                    {healthStatus.title}
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed font-medium">
                                    {healthStatus.desc}
                                </p>
                            </div>
                        </div>

                        {/* Right Side Stats (Latest Record) */}
                        {statusRecords.length > 0 && (
                            <div className="flex flex-col items-end justify-center self-center pl-4 shrink-0 animate-in slide-in-from-right-4 fade-in duration-700">
                                <div className="flex items-baseline gap-1">
                                    <span className={`text-5xl font-bold font-roboto tracking-tighter ${healthStatus.color} drop-shadow-sm`}>
                                        {statusRecords[0].bpm}
                                    </span>
                                </div>
                                <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest mt-1 opacity-80">
                                    {t.common.bpm}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-2 gap-4 animate-slide-up-fade stagger-3">
                    {/* Avg Card */}
                    <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-white/5 flex flex-col gap-2 hover:scale-[1.02]">
                        <div className="bg-blue-500/10 w-10 h-10 rounded-xl flex items-center justify-center text-blue-500 dark:text-blue-400 mb-1">
                            <Activity size={22} strokeWidth={2.5} />
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-gray-400">
                            {t.status[dashboardStatus]}{t.dashboard.avg}
                        </span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-bold text-slate-900 dark:text-white font-roboto">{avgBpm}</span>
                            <span className="text-xs text-slate-400 dark:text-gray-500">{t.common.bpm}</span>
                        </div>
                    </div>
                    {/* Count Card */}
                    <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-white/5 flex flex-col gap-2 hover:scale-[1.02]">
                         <div className="bg-purple-500/10 w-10 h-10 rounded-xl flex items-center justify-center text-purple-500 dark:text-purple-400 mb-1">
                            <Clock size={22} strokeWidth={2.5} />
                        </div>
                        <span className="text-xs font-medium text-slate-500 dark:text-gray-400">
                            {t.status[dashboardStatus]}{t.dashboard.count}
                        </span>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-bold text-slate-900 dark:text-white font-roboto">{statusRecords.length}</span>
                        </div>
                    </div>
                </div>

                {/* Chart Section */}
                <div className="bg-white dark:bg-[#1E293B] rounded-2xl p-5 shadow-sm border border-slate-200 dark:border-white/5 animate-slide-up-fade stagger-4">
                     <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">{t.dashboard.trends}</h3>
                        <div className="bg-slate-100 dark:bg-black/20 p-1 rounded-lg flex gap-1 border border-slate-200 dark:border-white/5">
                             {(['today', '7days', '30days'] as const).map(tr => (
                                 <button
                                    key={tr}
                                    onClick={() => setTimeRange(tr)}
                                    className={`px-3 py-1 text-[10px] font-bold rounded-md active-press ${
                                        timeRange === tr ? 'bg-white dark:bg-[#334155] text-slate-900 dark:text-white shadow-sm ring-1 ring-black/5 dark:ring-white/5' : 'text-slate-500 dark:text-gray-500 hover:text-slate-700'
                                    }`}
                                 >
                                     {tr === 'today' ? t.dashboard.ranges.today : tr === '7days' ? t.dashboard.ranges.days7 : t.dashboard.ranges.days30}
                                 </button>
                             ))}
                        </div>
                     </div>
                     <HistoryChart records={chartData} threshold={settings.thresholdBpm} timeRange={timeRange} language={settings.language} />
                </div>

                {/* Recent History */}
                <div className="animate-slide-up-fade stagger-5">
                    <div className="flex items-center justify-between mb-3 px-2">
                        <h3 className="font-bold text-slate-900 dark:text-white text-base">{t.status[dashboardStatus]}{t.dashboard.history}</h3>
                        <button onClick={() => setCurrentView('history')} className="text-xs text-blue-500 dark:text-blue-400 font-bold hover:text-blue-600 bg-blue-500/10 px-2 py-1 rounded-md active-press">{t.dashboard.viewAll}</button>
                    </div>
                    <HistoryList 
                        records={statusRecords.slice(0, 3)} 
                        onDelete={handleDeleteRecord} 
                        onUpdateStatus={handleUpdateStatus} 
                        showHeader={false}
                        threshold={settings.thresholdBpm}
                        language={settings.language}
                    />
                </div>
            </div>
        )}

        {currentView === 'history' && (
             <div className="animate-in slide-in-from-right-8 duration-300 ease-out-expo space-y-4">
                 {/* History Header matches main header gradient flow */}
                 <div className="sticky top-0 z-30 bg-slate-50/95 dark:bg-[#020617]/95 backdrop-blur-sm -mx-5 px-5 pt-12 pb-4 -mb-4 flex items-center gap-4 border-b border-slate-200 dark:border-white/5">
                     <button 
                        onClick={() => setCurrentView('home')}
                        className="p-2 -ml-2 rounded-full hover:bg-slate-200 dark:hover:bg-white/10 hover:shadow-sm text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white active-press"
                     >
                         <ArrowLeft size={20} />
                     </button>
                     <span className="text-lg font-bold text-slate-900 dark:text-white tracking-wide">{t.dashboard.history}</span>
                 </div>
                 
                 <div className="relative z-10 pt-6">
                     <HistoryList 
                        records={catRecords} 
                        onDelete={handleDeleteRecord} 
                        onUpdateStatus={handleUpdateStatus} 
                        threshold={settings.thresholdBpm}
                        language={settings.language}
                     />
                 </div>
                 <div className="h-10"></div>
             </div>
        )}

      </main>

      {/* --- Full Screen Pages (Root Level) --- */}

      {/* Cat Manager */}
      {(isCatManagerOpen || isCatManagerClosing) && (
             <div className={`fixed inset-0 z-[60] bg-slate-50 dark:bg-[#020617] flex flex-col ${isCatManagerClosing ? 'animate-pop-out' : 'animate-pop-in'}`}>
                 
                 {/* Navigation Header */}
                 <div className="px-6 pt-12 pb-4 flex items-center justify-between bg-slate-50 dark:bg-[#020617] sticky top-0 z-10 border-b border-slate-200 dark:border-white/5 shadow-sm">
                     <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                        {editingCat 
                            ? (editingCat.id ? t.profile.editTitle : t.profile.addTitle)
                            : t.profile.manageTitle
                        }
                     </h2>
                     <button 
                        onClick={() => {
                            if(editingCat) {
                                setEditingCat(null); // Go back to list
                            }
                            else {
                                closeCatManager(); // Close
                            }
                        }} 
                        className="p-2.5 rounded-full bg-white dark:bg-[#1E293B] text-slate-500 dark:text-gray-400 border border-slate-200 dark:border-white/5 active-press hover:bg-slate-100 dark:hover:bg-[#334155]"
                     >
                         {editingCat ? <ArrowLeft size={24} /> : <X size={24} />}
                     </button>
                 </div>
                 
                 {/* Content Area */}
                 <div className="flex-1 overflow-y-auto p-6 pt-6 no-scrollbar pb-[calc(env(safe-area-inset-bottom)+2rem)]">
                     
                     {/* Edit/Add Mode */}
                     {editingCat ? (
                         <div className="space-y-6 max-w-lg mx-auto animate-in fade-in slide-in-from-bottom-2 duration-300">
                             <div className="bg-white dark:bg-[#1E293B] p-5 rounded-3xl border border-slate-200 dark:border-white/5 space-y-6 shadow-sm">
                                 <div>
                                     <label className="block text-xs font-bold text-slate-400 dark:text-gray-400 mb-2.5 px-1 uppercase tracking-wider">{t.profile.name}</label>
                                     <input 
                                        type="text" 
                                        value={editingCat.name}
                                        onChange={(e) => setEditingCat({...editingCat, name: e.target.value})}
                                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-white/5 text-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 placeholder-slate-400 dark:placeholder-gray-600 shadow-inner"
                                        placeholder={t.profile.namePlaceholder}
                                        autoFocus
                                     />
                                 </div>
                                 <div>
                                     <label className="block text-xs font-bold text-slate-400 dark:text-gray-400 mb-2.5 px-1 uppercase tracking-wider">{t.profile.breed}</label>
                                     <input 
                                        type="text" 
                                        value={editingCat.breed}
                                        onChange={(e) => setEditingCat({...editingCat, breed: e.target.value})}
                                        className="w-full px-5 py-4 rounded-2xl bg-slate-50 dark:bg-[#0F172A] border border-slate-200 dark:border-white/5 text-lg text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 placeholder-slate-400 dark:placeholder-gray-600 shadow-inner"
                                        placeholder={t.profile.breedPlaceholder}
                                     />
                                 </div>
                             </div>
                             <button 
                                onClick={() => handleSaveCat(editingCat)}
                                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 rounded-2xl active-press shadow-xl shadow-blue-900/20 text-lg tracking-wide border border-white/10"
                             >
                                 {t.common.save}
                             </button>
                         </div>
                     ) : (
                        /* List Mode */
                         <div className="space-y-4 max-w-lg mx-auto">
                             <div className="space-y-3">
                                 {cats.map((cat) => {
                                     const isDeleting = deleteConfirmCatId === cat.id;
                                     const isExiting = exitingCatId === cat.id;
                                     
                                     return (
                                     <div 
                                        key={cat.id}
                                        onClick={() => handleSwitchCat(cat.id)}
                                        className={`group relative p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all duration-300 ease-out-expo
                                            ${currentCatId === cat.id 
                                                ? 'bg-blue-50 dark:bg-blue-500/10 border-blue-200 dark:border-blue-500/30 shadow-md ring-1 ring-blue-500/20' 
                                                : 'bg-white dark:bg-[#1E293B] border-slate-200 dark:border-white/5 hover:border-slate-300 dark:hover:border-white/10 hover:bg-slate-50 dark:hover:bg-[#283548]'
                                            }
                                            ${isExiting ? 'opacity-0 -translate-x-12 max-h-0 py-0 mb-0 overflow-hidden border-0' : 'opacity-100 max-h-40'}
                                        `}
                                     >
                                         <div className="flex items-center gap-4">
                                             <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors
                                                 ${currentCatId === cat.id ? 'bg-blue-500 text-white' : 'bg-slate-100 dark:bg-white/5 text-slate-400 dark:text-gray-500'}
                                             `}>
                                                 <PawPrint size={24} />
                                             </div>
                                             <div>
                                                 <h4 className={`font-bold text-xl tracking-tight mb-0.5 ${currentCatId === cat.id ? 'text-blue-900 dark:text-white' : 'text-slate-700 dark:text-gray-200'}`}>
                                                     {cat.name}
                                                 </h4>
                                                 <p className="text-sm text-slate-500 dark:text-gray-500 font-medium">{cat.breed || ' '}</p>
                                             </div>
                                         </div>

                                         <div className="flex items-center gap-2">
                                             {currentCatId === cat.id && (
                                                 <div className="hidden sm:flex text-blue-500 dark:text-blue-400 text-xs font-bold px-3 py-1.5 bg-blue-50 dark:bg-blue-500/10 rounded-lg mr-2 items-center gap-1">
                                                     <Check size={12} strokeWidth={3} />
                                                     {t.profile.current}
                                                 </div>
                                             )}
                                             
                                             {/* Edit Button - Collapses when deleting */}
                                             <button 
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setEditingCat(cat);
                                                }}
                                                className={`rounded-xl text-slate-400 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white active-press transition-all duration-300 ease-out-expo overflow-hidden whitespace-nowrap
                                                    ${isDeleting 
                                                        ? 'w-0 p-0 opacity-0' 
                                                        : 'w-11 p-3 opacity-100'
                                                    }
                                                `}
                                             >
                                                 <Edit2 size={20} />
                                             </button>
                                             
                                             {/* Delete Button - Expands when deleting */}
                                             {cats.length > 1 && (
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteCat(cat.id);
                                                    }}
                                                    className={`rounded-xl transition-all duration-300 ease-out-expo flex items-center justify-center active-press overflow-hidden
                                                        ${isDeleting
                                                        ? 'bg-red-500 text-white shadow-md w-32 px-4 py-3' // Expanded State: Wider w-32 and explicit py-3
                                                        : 'text-slate-400 dark:text-gray-400 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500 dark:hover:text-red-400 w-11 p-3' // Normal State
                                                        }
                                                    `}
                                                >
                                                    <Trash2 size={20} strokeWidth={isDeleting ? 2.5 : 2} className="shrink-0" />
                                                    {/* Text Label for Confirm State */}
                                                    <span className={`font-bold ml-2 text-sm whitespace-nowrap transition-all duration-300 ${isDeleting ? 'w-auto opacity-100' : 'w-0 opacity-0 hidden'}`}>
                                                        {t.common.delete}
                                                    </span>
                                                </button>
                                             )}
                                         </div>
                                     </div>
                                 )})}
                             </div>

                             <button 
                                onClick={() => {
                                    setEditingCat({ id: uuidv4(), name: '', breed: '' });
                                }}
                                className="w-full mt-6 bg-white dark:bg-[#1E293B] hover:bg-slate-50 dark:hover:bg-[#283548] text-slate-400 dark:text-gray-400 hover:text-slate-600 dark:hover:text-gray-200 border border-dashed border-slate-300 dark:border-white/10 font-bold py-5 rounded-2xl active-press flex items-center justify-center gap-2.5 text-lg"
                             >
                                 <Plus size={22} />
                                 {t.profile.addTitle}
                             </button>
                         </div>
                     )}
                 </div>
             </div>
        )}

      {/* Settings Page */}
      {(isSettingsOpen || isSettingsClosing) && (
        <div className={`fixed inset-0 z-[60] bg-slate-50 dark:bg-[#020617] flex flex-col ${isSettingsClosing ? 'animate-pop-out' : 'animate-pop-in'}`}>
            <div className="px-6 pt-12 pb-4 flex items-center justify-between bg-slate-50 dark:bg-[#020617] sticky top-0 z-10 border-b border-slate-200 dark:border-white/5">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t.settings.title}</h2>
                <button 
                    onClick={() => {
                        closeSettings();
                    }} 
                    className="p-2 rounded-full bg-white dark:bg-[#1E293B] text-slate-400 dark:text-gray-400 border border-slate-200 dark:border-white/5 active-press hover:bg-slate-100 dark:hover:bg-[#334155] hover:text-slate-900 dark:hover:text-white"
                >
                    <X size={24} />
                </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 pt-2 no-scrollbar pb-[calc(env(safe-area-inset-bottom)+2rem)]">
                <div className="space-y-8 max-w-lg mx-auto">
                    {/* Language */}
                    <div className="bg-white dark:bg-[#1E293B] p-5 rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm">
                        <span className="text-sm font-bold text-slate-400 dark:text-gray-400 mb-4 block uppercase tracking-wider">{t.settings.language}</span>
                        <div className="flex bg-slate-100 dark:bg-[#0F172A] rounded-xl p-1.5 border border-slate-200 dark:border-white/5">
                            {(['zh', 'en'] as const).map((lang) => (
                                <button
                                    key={lang}
                                    onClick={() => updateSetting('language', lang)}
                                    className={`flex-1 py-3 rounded-lg text-sm font-bold ${
                                        settings.language === lang 
                                        ? 'bg-white dark:bg-[#1E293B] text-slate-900 dark:text-white shadow-md ring-1 ring-black/5 dark:ring-white/10' 
                                        : 'text-slate-500 dark:text-gray-500 hover:text-slate-700 dark:hover:text-gray-300'
                                    }`}
                                >
                                    {lang === 'zh' ? '中文' : 'English'}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Threshold */}
                    <div className="bg-white dark:bg-[#1E293B] p-5 rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm">
                        <div className="flex justify-between mb-6">
                            <span className="text-sm font-bold text-slate-400 dark:text-gray-400 uppercase tracking-wider">{t.settings.threshold}</span>
                            <div className="bg-red-500/10 text-red-500 dark:text-red-400 px-3 py-1 rounded-lg text-sm font-bold border border-red-500/20">
                                {settings.thresholdBpm} <span className="text-xs opacity-70">{t.common.bpm}</span>
                            </div>
                        </div>
                        <input 
                            type="range" min="20" max="60" 
                            value={settings.thresholdBpm}
                            onChange={(e) => updateSetting('thresholdBpm', parseInt(e.target.value))}
                            className="w-full h-2 bg-slate-100 dark:bg-[#0F172A] rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                        <div className="flex justify-between mt-2 text-xs text-slate-500 dark:text-gray-600 font-medium">
                            <span>20</span>
                            <span>60</span>
                        </div>
                    </div>

                    {/* Duration */}
                    <div className="bg-white dark:bg-[#1E293B] p-5 rounded-2xl border border-slate-200 dark:border-white/5 shadow-sm">
                        <span className="text-sm font-bold text-slate-400 dark:text-gray-400 mb-4 block uppercase tracking-wider">{t.settings.duration}</span>
                        <div className="flex gap-3">
                            {[15, 30, 60].map(sec => (
                                <button
                                    key={sec}
                                    onClick={() => updateSetting('measureDuration', sec)}
                                    className={`flex-1 py-4 rounded-xl text-sm font-bold border active-press ${
                                        settings.measureDuration === sec 
                                        ? 'border-blue-500/50 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-sm' 
                                        : 'border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-[#0F172A] text-slate-500 dark:text-gray-500 hover:bg-white dark:hover:bg-white/5'
                                    }`}
                                >
                                    {sec}{t.common.seconds}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {currentView === 'home' && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+2rem)] left-0 right-0 px-6 z-20 flex justify-center pointer-events-none animate-pop-in duration-700 delay-300">
            <button
                onClick={() => {
                    setIsMeasuring(true);
                }}
                className="pointer-events-auto bg-blue-600 hover:bg-blue-500 text-white rounded-2xl py-4 px-8 flex items-center gap-3 active-press shadow-xl shadow-blue-900/40 group border border-white/10"
            >
                <Plus size={20} strokeWidth={3} className="group-hover:rotate-90 transition-transform duration-300" />
                <span className="font-bold text-base tracking-wide">{t.dashboard.startMeasure}</span>
            </button>
        </div>
      )}

    </div>
  );
};

export default App;
