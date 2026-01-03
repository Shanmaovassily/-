
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { X, Check, Zap, AlertTriangle, Activity } from 'lucide-react';
import { CatStatus, BreathRecord, Ripple, AppSettings } from '../types';
import { STATUS_CONFIG, TRANSLATIONS } from '../constants';
import { SoundEngine } from '../services/audio';

interface BlindTapCounterProps {
  settings: AppSettings;
  onSave: (record: BreathRecord) => void;
  onCancel: () => void;
}

export const BlindTapCounter: React.FC<BlindTapCounterProps> = ({ settings: initialSettings, onSave, onCancel }) => {
  // Set initial state to true to force selection on entry
  const [isStatusSelectorOpen, setIsStatusSelectorOpen] = useState(true);
  // Track if this is the forced initial selection upon entry
  const [isInitialSelection, setIsInitialSelection] = useState(true);

  const [selectedStatus, setSelectedStatus] = useState<CatStatus>(CatStatus.SLEEPING);
  const [measureDuration, setMeasureDuration] = useState(initialSettings.measureDuration);

  const [isActive, setIsActive] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [count, setCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(measureDuration);
  const [ripples, setRipples] = useState<Ripple[]>([]);
  
  // Animation state for the counter number to "pop"
  const [isPopping, setIsPopping] = useState(false);

  const lastTapTimeRef = useRef<number>(0);
  const MIN_TAP_INTERVAL = 450; 
  
  const t = TRANSLATIONS[initialSettings.language];

  useEffect(() => {
    // Logic moved to useState initialization to prevent flash
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0 && isActive) {
      setIsActive(false);
      setIsFinished(true);
      // Play Completion Sound & Vibrate
      SoundEngine.playComplete();
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      
      // Removed auto-opening of status selector here per user request
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  useEffect(() => {
    if (!isActive && !isFinished) {
        setTimeLeft(measureDuration);
    }
  }, [measureDuration, isActive, isFinished]);

  const handleTap = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    // If selecting status or finished, don't count taps
    if (isFinished || isStatusSelectorOpen) return;

    // Sound & Vibration Logic
    SoundEngine.playTap();
    if (navigator.vibrate) navigator.vibrate(75);
    
    const now = Date.now();
    // Debounce fast taps
    if (now - lastTapTimeRef.current < MIN_TAP_INTERVAL) return;
    
    if (!isActive) setIsActive(true);
    lastTapTimeRef.current = now;
    
    setCount((prev) => prev + 1);
    
    // Trigger pop animation
    setIsPopping(true);
    setTimeout(() => setIsPopping(false), 150);
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as any).clientX;
      clientY = (e as any).clientY;
    }

    const newRipple = { id: Date.now(), x: clientX, y: clientY };
    setRipples((prev) => [...prev, newRipple]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
    }, 600);
  }, [isActive, isFinished, isStatusSelectorOpen]);

  const calculateBpm = () => Math.round((count / measureDuration) * 60);

  const bpm = calculateBpm();

  // Traffic Light Logic
  const feedback = useMemo(() => {
    if (!isFinished) return null;

    if (selectedStatus === CatStatus.POST_EXERCISE) {
        return {
            level: 'info',
            color: 'text-blue-500 dark:text-blue-400',
            hex: '#3B82F6',
            bg: 'bg-blue-50 dark:bg-blue-500/10',
            borderColor: 'border-blue-200 dark:border-blue-500/20',
            title: t.feedback.info.title,
            desc: t.feedback.info.resultDesc,
            icon: Activity
        };
    }

    const threshold = initialSettings.thresholdBpm;
    const diff = bpm - threshold;

    if (diff > 10) {
        return {
            level: 'danger',
            color: 'text-red-500',
            hex: '#EF4444',
            bg: 'bg-red-50 dark:bg-red-500/10',
            borderColor: 'border-red-200 dark:border-red-500/20',
            title: t.feedback.danger.label,
            desc: t.feedback.danger.resultDesc,
            icon: AlertTriangle
        };
    }
    
    if (diff >= 0) {
        return {
            level: 'warning',
            color: 'text-orange-500 dark:text-orange-400',
            hex: '#F97316',
            bg: 'bg-orange-50 dark:bg-orange-500/10',
            borderColor: 'border-orange-200 dark:border-orange-500/20',
            title: t.feedback.warning.label,
            desc: t.feedback.warning.resultDesc,
            icon: AlertTriangle
        };
    }

    return {
        level: 'safe',
        color: 'text-emerald-500 dark:text-emerald-400',
        hex: '#10B981',
        bg: 'bg-emerald-50 dark:bg-emerald-500/10',
        borderColor: 'border-emerald-200 dark:border-emerald-500/20',
        title: t.feedback.safe.label,
        desc: t.feedback.safe.resultDesc,
        icon: Check
    };
  }, [isFinished, bpm, selectedStatus, initialSettings.thresholdBpm, t]);

  const handleSave = () => {
    onSave({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      bpm: bpm,
      status: selectedStatus,
      duration: measureDuration,
      rawCount: count,
    });
  };

  const handleReset = () => {
    setIsActive(false);
    setIsFinished(false);
    setCount(0);
    setTimeLeft(measureDuration);
    lastTapTimeRef.current = 0;
  };

  const currentTheme = STATUS_CONFIG[selectedStatus].theme;

  // Handle closing logic: if it's the initial forced selection, cancel the whole measurement.
  const handleCloseOrCancel = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isInitialSelection) {
          onCancel();
      } else {
          setIsStatusSelectorOpen(false);
      }
  };

  return (
    <div 
        className="fixed inset-0 z-50 flex flex-col bg-slate-50 dark:bg-[#020617] text-slate-900 dark:text-gray-100 font-sans h-[100dvh] select-none overflow-hidden touch-none transition-colors duration-700 ease-in-out cursor-pointer" 
        onClick={handleTap}
    >
        
        {/* Header Section - Pointer events none on wrapper to allow clicking through empty space */}
        <div className="flex-none pt-12 px-6 pb-4 z-30 flex flex-col items-center w-full transition-all duration-700 pointer-events-none opacity-100">
            <div className="w-full flex items-center justify-between mb-6">
                <button 
                    onClick={(e) => { e.stopPropagation(); onCancel(); }} 
                    className="pointer-events-auto p-3 rounded-full bg-white dark:bg-white/5 backdrop-blur-md text-slate-600 dark:text-white border border-slate-200 dark:border-white/5 shadow-sm active-press hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                    <X size={24} />
                </button>
                
                <div className="flex flex-col items-center">
                    <span className="text-[12px] font-bold text-slate-400 dark:text-gray-400 mb-1 tracking-wider uppercase">
                        {isActive ? t.measure.measuring : t.measure.ready}
                    </span>
                    <button 
                         onClick={(e) => { 
                             e.stopPropagation(); 
                             if(!isActive) setIsStatusSelectorOpen(true); 
                         }}
                         className={`pointer-events-auto flex items-center gap-2 px-4 py-1.5 rounded-full transition-all border ${isActive ? 'bg-transparent border-transparent cursor-default' : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 active-press shadow-sm'}`}
                    >
                         <span className={`text-lg font-bold ${currentTheme.text}`}>
                            {t.status[selectedStatus]}
                         </span>
                         {!isActive && <span className="text-[10px] font-bold text-blue-500 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/20 px-2 py-0.5 rounded-md">{t.measure.change}</span>}
                    </button>
                </div>
                {/* Spacer to balance the X button */}
                <div className="w-12 h-12 pointer-events-none" /> 
            </div>

            {/* Duration Selector - Hidden when active for blind mode focus */}
            {!isStatusSelectorOpen && !isFinished && (
                <div className={`bg-white dark:bg-white/5 backdrop-blur-md p-1 rounded-2xl flex gap-1 animate-pop-in duration-500 border border-slate-200 dark:border-white/5 shadow-sm pointer-events-auto transition-all duration-500 ${isActive ? 'translate-y-[-20px] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}>
                    {[15, 30, 60].map(d => (
                        <button
                            key={d}
                            onClick={(e) => { e.stopPropagation(); if(!isActive) setMeasureDuration(d); }}
                            className={`w-16 h-9 rounded-[14px] text-[13px] font-bold transition-all shadow-sm active-press ${
                                measureDuration === d 
                                ? 'bg-slate-900 dark:bg-white text-white dark:text-gray-900 shadow ring-1 ring-black/5' 
                                : 'bg-transparent text-slate-400 dark:text-gray-400 hover:text-slate-600 dark:hover:text-white shadow-none'
                            }`}
                        >
                            {d}{t.common.seconds}
                        </button>
                    ))}
                </div>
            )}
        </div>

        {/* Main Content */}
        <div className="flex-1 w-full flex flex-col items-center justify-center relative z-10 pointer-events-none -mt-4">
            
            {/* Timer Circle */}
            <div className={`relative mb-8 transition-transform duration-150 ease-spring ${isPopping ? 'scale-105' : 'scale-100'}`}>
                {/* Removed opacity change on active state */}
                <svg className="w-[240px] h-[240px] transform -rotate-90 drop-shadow-sm transition-opacity duration-1000 opacity-100" viewBox="0 0 288 288">
                    <circle cx="144" cy="144" r="128" className="stroke-slate-200 dark:stroke-[#1F293B]" strokeWidth="10" fill="none" /> 
                    <circle
                        cx="144" cy="144" r="128" stroke={(isFinished && feedback?.hex) ? feedback.hex : currentTheme.accent} strokeWidth="10" fill="none"
                        strokeDasharray={2 * Math.PI * 128}
                        strokeDashoffset={isActive ? (1 - timeLeft / measureDuration) * (2 * Math.PI * 128) : 0}
                        strokeLinecap="round"
                        className="transition-all duration-1000 ease-linear"
                    />
                </svg>
                
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                     {isFinished ? (
                         <div className="flex flex-col items-center animate-pop-in">
                            <span className={`text-[72px] font-medium font-roboto leading-none ${feedback?.color || 'text-slate-900 dark:text-white'}`}>{bpm}</span>
                            <span className="text-slate-400 dark:text-gray-500 text-sm font-bold tracking-widest mt-2">{t.common.bpm}</span>
                         </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center pt-4 transition-opacity duration-500 opacity-100">
                            <span className="text-[80px] font-medium text-slate-900 dark:text-white tabular-nums leading-[0.9] font-roboto tracking-tight">{timeLeft}</span>
                            <span className="text-slate-400 dark:text-gray-500 text-xs font-bold tracking-[0.2em] mt-3 uppercase">{t.measure.timeLeft}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Count Display or Feedback */}
            {!isFinished ? (
                <div className="flex flex-col items-center transition-all duration-300 h-24 justify-start">
                    <span className="text-[10px] font-bold text-slate-400 dark:text-gray-500 uppercase tracking-widest mb-1 transition-opacity duration-500 opacity-100">{t.measure.currentCount}</span>
                    <span className={`text-[48px] font-medium tabular-nums leading-none font-roboto ${currentTheme.text} drop-shadow-sm transition-all duration-100 ease-spring ${isPopping ? 'scale-125' : 'scale-100'} opacity-100`}>
                        {count}
                    </span>
                </div>
            ) : (
                <div className={`pointer-events-auto mx-6 p-4 rounded-2xl border backdrop-blur-md animate-pop-in max-w-[85%] ${feedback?.bg} ${feedback?.borderColor}`}>
                    <div className="flex items-center gap-2 mb-1.5">
                        {feedback?.icon && <feedback.icon size={18} className={feedback.color} strokeWidth={2.5} />}
                        <h3 className={`text-base font-bold ${feedback?.color}`}>{feedback?.title}</h3>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-gray-300 leading-relaxed font-medium">
                        {feedback?.desc}
                    </p>
                </div>
            )}
        </div>

        {/* Footer - Pointer events logic: allow click-through when measuring, catch clicks when finished/buttons present */}
        <div className="flex-none w-full px-8 pt-8 pb-[calc(env(safe-area-inset-bottom)+2rem)] z-30 transition-all duration-700 bg-gradient-to-t from-slate-50 via-slate-50 dark:from-[#020617] dark:via-[#020617] to-transparent opacity-100 pointer-events-none">
             {isFinished ? (
                 <div className="flex gap-4 animate-pop-in pointer-events-auto" style={{ animationDelay: '100ms' }}>
                    <button onClick={(e) => { e.stopPropagation(); handleReset(); }} className="h-16 flex-1 bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/5 text-slate-500 dark:text-gray-400 font-bold rounded-2xl active-press hover:bg-slate-100 dark:hover:bg-[#334155] transition-all shadow-sm text-lg">
                        {t.common.retry}
                    </button>
                    <button onClick={(e) => { e.stopPropagation(); handleSave(); }} className="h-16 flex-1 text-white font-bold rounded-2xl shadow-xl active-press text-lg transition-transform hover:scale-[1.02]" style={{ backgroundColor: (isFinished && feedback?.hex) ? feedback.hex : currentTheme.accent }}>
                        {t.common.save}
                    </button>
                 </div>
            ) : (
                <div 
                    className={`flex items-center justify-center gap-2 h-14 rounded-[20px] transition-all duration-500 ${
                        isActive ? 'bg-transparent' : 'bg-white dark:bg-[#1E293B] border border-slate-200 dark:border-white/5 shadow-sm'
                    }`}
                >
                    {!isActive ? (
                        <>
                            <Zap size={16} className="text-slate-400 dark:text-gray-400" />
                            <span className="font-medium text-slate-400 dark:text-gray-400 text-xs tracking-wide">{t.measure.tapStart}</span>
                        </>
                    ) : (
                         <span className="font-medium text-slate-500 dark:text-gray-500 text-xs animate-pulse tracking-wide">{t.measure.tapMeasuring}</span>
                    )}
                </div>
            )}
        </div>

        {/* Ripple Layer - Enhanced visual feedback for blind usage */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
            {ripples.map((ripple) => (
                <span key={ripple.id} className="absolute animate-ping rounded-full opacity-40 blur-sm"
                style={{ 
                    left: ripple.x - 100, // Larger ripple
                    top: ripple.y - 100, 
                    width: 200, 
                    height: 200, 
                    backgroundColor: currentTheme.accent, 
                    animationDuration: '700ms' 
                }}
                />
            ))}
        </div>

        {/* Status Selector Sheet */}
        {isStatusSelectorOpen && (
            <div className="fixed inset-0 z-[100] flex flex-col pointer-events-auto cursor-default">
                {/* Backdrop: Solid opaque color, no blur. This blocks ghosting. */}
                <div 
                    className="absolute inset-0 bg-slate-50 dark:bg-[#020617] animate-in fade-in duration-1000" 
                    onClick={handleCloseOrCancel} 
                />
                
                {/* Modal Sheet: Solid background, no glassmorphism */}
                <div className="relative mt-auto bg-white dark:bg-[#0F172A] rounded-t-[32px] p-6 pb-[calc(env(safe-area-inset-bottom)+2rem)] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] dark:shadow-[0_-10px_40px_rgba(0,0,0,0.3)] animate-slow-slide-up overflow-hidden border-t border-slate-200 dark:border-white/10 ring-1 ring-black/5 dark:ring-white/5">
                    <div className="w-12 h-1.5 bg-slate-300 dark:bg-gray-600 rounded-full mx-auto mb-8 opacity-50" />
                    
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                                {isFinished ? t.measure.selectStatus : t.measure.selectStatus}
                            </h2>
                            <p className="text-xs text-slate-500 dark:text-gray-400 font-medium mt-1">{t.measure.selectStatusDesc}</p>
                        </div>
                        <button onClick={handleCloseOrCancel} className="p-2 bg-slate-100 dark:bg-[#1E293B] rounded-full active-press hover:bg-slate-200 dark:hover:bg-[#334155] transition-colors border border-slate-200 dark:border-white/5">
                            <X size={20} className="text-slate-500 dark:text-gray-400"/>
                        </button>
                    </div>

                    <div className="space-y-4 mb-10">
                         {Object.values(CatStatus).map((status) => {
                            const config = STATUS_CONFIG[status];
                            const isSelected = selectedStatus === status;
                            return (
                                <button 
                                    key={status} 
                                    onClick={(e) => { e.stopPropagation(); setSelectedStatus(status); }} 
                                    className={`w-full flex items-center p-4 rounded-2xl border transition-all duration-300 active-press
                                        ${isSelected ? `bg-slate-100 dark:bg-[#1E293B] shadow-md ring-1 ring-inset ring-black/5 dark:ring-white/10 border-transparent scale-[1.01]` : 'bg-transparent border-slate-200 dark:border-white/5 text-slate-500 dark:text-gray-500 hover:border-slate-300 dark:hover:border-white/10'}
                                    `} 
                                    style={isSelected ? { ringColor: config.theme.accent } : {}}
                                >
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mr-4 transition-all duration-300 border border-slate-200 dark:border-white/5
                                        ${isSelected ? `${config.theme.bg} ${config.theme.text}` : 'bg-slate-200 dark:bg-[#1E293B] text-slate-500 dark:text-gray-500'}
                                    `}>
                                        <config.icon size={22} strokeWidth={2.5} />
                                    </div>
                                    <div className="flex-1 text-left">
                                        <span className={`font-bold text-lg block ${isSelected ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-gray-400'}`}>{t.status[status]}</span>
                                        <span className="text-xs text-slate-500 dark:text-gray-500 font-medium">
                                            {t.statusDesc[status]}
                                        </span>
                                    </div>
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${isSelected ? 'border-transparent' : 'bg-transparent border-slate-300 dark:border-gray-600'}`} style={isSelected ? { backgroundColor: config.theme.accent } : {}}>
                                        {isSelected && <Check size={14} className="text-white" strokeWidth={4} />}
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                    
                    <button 
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            setIsStatusSelectorOpen(false); 
                            if (isInitialSelection) setIsInitialSelection(false);
                        }} 
                        className="w-full bg-blue-600 text-white font-bold py-5 rounded-2xl active-press shadow-lg shadow-blue-900/40 text-lg tracking-wide hover:bg-blue-500 transition-colors"
                    >
                        {isFinished ? t.common.confirm : t.dashboard.startMeasure}
                    </button>
                </div>
            </div>
        )}
    </div>
  );
};
