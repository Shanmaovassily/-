import React, { useState } from 'react';
import { format } from 'date-fns';
import { Share2, Trash2, Edit2, Check, FileText, X } from 'lucide-react';
import { BreathRecord, CatStatus, Language } from '../types';
import { STATUS_CONFIG, TRANSLATIONS } from '../constants';

interface HistoryListProps {
  records: BreathRecord[];
  onDelete: (id: string) => void;
  onUpdateStatus: (id: string, newStatus: CatStatus) => void;
  showHeader?: boolean;
  threshold?: number;
  language: Language;
}

export const HistoryList: React.FC<HistoryListProps> = ({ records, onDelete, onUpdateStatus, showHeader = true, threshold = 30, language }) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [exitingId, setExitingId] = useState<string | null>(null); // Track exit animation
  const [isCopied, setIsCopied] = useState(false);

  const t = TRANSLATIONS[language];

  const handleExport = () => {
    const text = records.map(r => 
      `[${format(new Date(r.timestamp), 'yyyy-MM-dd HH:mm')}] ${r.bpm} ${t.common.bpm} (${t.status[r.status]})`
    ).join('\n');
    
    const onSuccess = () => {
        setIsCopied(true);
        if (navigator.vibrate) navigator.vibrate(50);
        setTimeout(() => setIsCopied(false), 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(onSuccess).catch(() => alert("Failed to copy"));
    } else {
         const textArea = document.createElement("textarea");
         textArea.value = text;
         textArea.style.position = 'fixed';
         textArea.style.opacity = '0';
         document.body.appendChild(textArea);
         textArea.focus();
         textArea.select();
         try {
            document.execCommand('copy');
            onSuccess();
         } catch (err) {
            alert("Clipboard unavailable");
         }
         document.body.removeChild(textArea);
    }
  };

  const handleUpdate = (id: string, newStatus: CatStatus) => {
      onUpdateStatus(id, newStatus);
      setEditingId(null);
  }

  // Wrapper for delete with animation
  const handleDeleteWrapper = (id: string) => {
     if (deleteConfirmId === id) {
         setExitingId(id);
         setTimeout(() => {
             onDelete(id);
             setDeleteConfirmId(null);
             setExitingId(null);
         }, 300);
     } else {
         setDeleteConfirmId(id);
         if (navigator.vibrate) navigator.vibrate(20);
         setTimeout(() => setDeleteConfirmId(prev => prev === id ? null : prev), 3000);
     }
  };

  return (
    <div className="flex flex-col gap-3">
      {showHeader && (
          <div className="flex items-center justify-between px-2 mb-1">
            <h2 className="text-base font-bold text-slate-800 dark:text-gray-100">{t.history.title}</h2>
            <button 
              onClick={handleExport}
              disabled={isCopied}
              className={`
                flex items-center gap-1 text-[10px] font-bold transition-all border px-2.5 py-1.5 rounded-lg active-press duration-300
                ${isCopied 
                    ? 'text-emerald-500 dark:text-emerald-400 border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10' 
                    : 'text-slate-400 dark:text-gray-400 border-slate-200 dark:border-white/5 bg-white dark:bg-[#1E293B] hover:border-blue-400/30 hover:text-blue-500 dark:hover:text-blue-400'
                }
              `}
            >
              {isCopied ? <Check size={12} /> : <Share2 size={12} />}
              {isCopied ? t.common.copied : t.common.copy}
            </button>
          </div>
      )}

      {/* About Card - Balanced for Dark Mode */}
      {showHeader && (
        <div className="rounded-2xl bg-blue-50 dark:bg-blue-500/5 p-4 border border-blue-100 dark:border-blue-400/10 flex gap-3 items-start mx-1 mb-1 transition-colors duration-500">
             <div className="bg-blue-100 dark:bg-blue-500/10 p-1.5 rounded-lg text-blue-500 dark:text-blue-400 shrink-0">
                 <FileText size={18} />
             </div>
             <div>
                 <h3 className="font-bold text-blue-700 dark:text-blue-200 text-[13px]">{t.history.aboutTitle}</h3>
                 <p className="text-[11px] text-blue-600 dark:text-blue-300 mt-1 leading-relaxed opacity-70 dark:opacity-60">
                     {t.history.aboutDesc}
                 </p>
             </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {records.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-gray-500 bg-white dark:bg-[#1E293B] rounded-2xl border border-dashed border-slate-200 dark:border-white/5 shadow-sm mx-1 animate-in fade-in zoom-in-95 duration-500 transition-colors duration-500">
                <FileText size={32} className="opacity-20 dark:opacity-10 mb-3" />
                <p className="text-xs font-medium opacity-60">{t.history.empty}</p>
            </div>
        )}
        {records.map((record, index) => {
            const config = STATUS_CONFIG[record.status];
            const StatusIcon = config.icon;
            const isEditing = editingId === record.id;
            const isDeleting = deleteConfirmId === record.id;
            const isExiting = exitingId === record.id;
            
            // Calculate status badge style based on Threshold Traffic Light system
            const diff = record.bpm - threshold;
            let badgeLabel = t.history.badge.normal;
            let badgeClass = 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/10';

            if (record.status === CatStatus.POST_EXERCISE) {
                badgeLabel = t.history.badge.postExercise;
                badgeClass = 'bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/10';
            } else if (diff > 10) {
                badgeLabel = t.history.badge.high;
                badgeClass = 'bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/10';
            } else if (diff >= 0) {
                badgeLabel = t.history.badge.elevated;
                badgeClass = 'bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/10';
            }
            
            return (
                <div 
                    key={record.id} 
                    className={`group relative flex items-center gap-3.5 rounded-2xl bg-white dark:bg-[#1E293B] p-4 shadow-sm border border-slate-200 dark:border-white/5 transition-all duration-300 ease-out-expo hover:bg-slate-50 dark:hover:bg-[#1E293B]/80 animate-slide-up-fade
                        ${isExiting ? 'opacity-0 -translate-x-12 max-h-0 py-0 mb-0 overflow-hidden border-0' : 'opacity-100 max-h-40'}
                    `}
                    style={{ animationDelay: `${index * 50}ms` }}
                >
                    {/* 1. Icon Section - Compact */}
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-500 ${config.theme.bg} ${config.theme.text}`}>
                        <StatusIcon size={20} strokeWidth={2.5} />
                    </div>
                    
                    {/* 2. Info Section */}
                    <div className="flex-1 flex flex-col gap-0.5 min-w-0">
                        <span className="text-sm font-bold text-slate-800 dark:text-gray-100 font-roboto truncate leading-tight transition-colors duration-500">
                            {format(new Date(record.timestamp), language === 'en' ? 'MMM dd HH:mm' : 'MM月dd日 HH:mm')}
                        </span>
                        
                        <div className="flex items-center">
                            {isEditing ? (
                                <div className="flex gap-1.5 animate-in slide-in-from-left-2 fade-in duration-300">
                                     {Object.values(CatStatus).map((status) => {
                                        const sConf = STATUS_CONFIG[status];
                                        return (
                                            <button 
                                                key={status} 
                                                onClick={() => handleUpdate(record.id, status)} 
                                                className={`p-1.5 rounded-md transition-transform active-press ${sConf.theme.bg} ${sConf.theme.text}`}
                                            >
                                                <sConf.icon size={12} strokeWidth={2.5}/>
                                            </button>
                                        )
                                     })}
                                     <button onClick={() => setEditingId(null)} className="p-1.5 rounded-md bg-slate-200 dark:bg-gray-700 text-slate-500 dark:text-gray-400"><X size={12}/></button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => setEditingId(record.id)} 
                                    className="text-[11px] text-slate-500 dark:text-gray-500 flex items-center gap-1 hover:text-blue-500 dark:hover:text-blue-400 transition-colors font-medium group/edit"
                                >
                                    {t.status[record.status]}
                                    <Edit2 size={10} className="opacity-30 group-hover/edit:opacity-100 transition-opacity"/>
                                </button>
                            )}
                        </div>
                    </div>
                    
                    {/* 3. Metrics Section - Collapses when Deleting */}
                    <div className={`flex flex-col items-end gap-0.5 shrink-0 transition-all duration-300 ease-out-expo overflow-hidden ${isDeleting ? 'w-0 opacity-0' : 'w-16 opacity-100'}`}>
                        <div className="flex items-baseline gap-0.5">
                            <span className="text-xl font-bold text-slate-900 dark:text-white font-roboto leading-none transition-colors duration-500">
                                {record.bpm}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-gray-500 font-bold">{t.common.bpm}</span>
                        </div>
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md transition-colors whitespace-nowrap ${badgeClass}`}>
                            {badgeLabel}
                        </span>
                    </div>

                    {/* 4. Delete Action - Expands when Deleting */}
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteWrapper(record.id);
                        }}
                        className={`rounded-xl transition-all duration-300 ease-out-expo shrink-0 flex items-center justify-center active-press overflow-hidden
                            ${isDeleting 
                            ? 'bg-red-500 text-white shadow-md w-28 px-4 py-2' // Wide Confirm State: w-28 and py-2
                            : 'text-slate-400 dark:text-gray-600 hover:text-slate-600 dark:hover:text-gray-400 w-10 p-2' // Normal State
                            }
                        `}
                    >
                         <Trash2 size={16} strokeWidth={isDeleting ? 2.5 : 2} className="shrink-0" />
                         <span className={`font-bold ml-2 text-xs whitespace-nowrap transition-all duration-300 ${isDeleting ? 'w-auto opacity-100' : 'w-0 opacity-0 hidden'}`}>
                            {t.common.delete}
                         </span>
                    </button>
                </div>
            );
        })}
      </div>
    </div>
  );
};