/**
 * QueueManager Component
 * T050: Update QueueManager.tsx to use real-time listener hook
 * FR-006: Real-time queue synchronization across devices
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  Stethoscope,
  CheckCircle,
  XCircle,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  AlertTriangle,
  Play,
  Check,
  Phone,
  User as UserIcon,
  Activity,
  GripVertical,
  Loader2
} from 'lucide-react';
import { QueueStatus, PriorityLevel, Doctor } from '../types';
import { useClinic } from '../contexts/ClinicContext';
import { useAuth } from '../contexts/AuthContext';
import { useQueueListener } from '../services/firebase';

interface QueueManagerProps {
  t: (key: any) => string;
}

const QueueManager: React.FC<QueueManagerProps> = ({ t }) => {
  const { user } = useAuth();
  const { doctors, settings } = useClinic();
  const clinicId = user?.clinicId;

  // T050: Use real-time queue listener
  const {
    waitingQueue,
    inProgressQueue,
    loading,
    error,
    isPending,
    updateStatus,
    updatePriority,
    reorderQueue,
    removeQueueItem,
  } = useQueueListener(clinicId);

  const [selectedDoctor, setSelectedDoctor] = useState<string>('all');
  const [now, setNow] = useState(Date.now());
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const isRTL = settings.language === 'ar';

  // Live timer update
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  // T049: Status transitions via Firestore
  const handleStatusChange = async (id: string, status: QueueStatus) => {
    await updateStatus(id, status);
  };

  // T051: Queue movement operations (local reorder with debounced sync)
  const moveQueue = (index: number, direction: 'up' | 'down' | 'top') => {
    const filteredWaiting = waitingQueue.filter(q =>
      selectedDoctor === 'all' || q.doctorId === selectedDoctor
    );

    // Find the actual index in the full waiting queue
    const actualIndex = waitingQueue.findIndex(q => q.id === filteredWaiting[index]?.id);
    if (actualIndex === -1) return;

    let targetIndex = actualIndex;
    if (direction === 'top') {
      targetIndex = 0;
    } else if (direction === 'up' && actualIndex > 0) {
      targetIndex = actualIndex - 1;
    } else if (direction === 'down' && actualIndex < waitingQueue.length - 1) {
      targetIndex = actualIndex + 1;
    }

    if (targetIndex !== actualIndex) {
      reorderQueue(actualIndex, targetIndex);
    }
  };

  // T051: Drag-and-drop reordering
  const handleReorder = (sourceIdx: number, targetIdx: number) => {
    if (sourceIdx === targetIdx) return;

    const filteredWaiting = waitingQueue.filter(q =>
      selectedDoctor === 'all' || q.doctorId === selectedDoctor
    );

    // Map filtered indices to actual indices
    const actualSourceIdx = waitingQueue.findIndex(q => q.id === filteredWaiting[sourceIdx]?.id);
    const actualTargetIdx = waitingQueue.findIndex(q => q.id === filteredWaiting[targetIdx]?.id);

    if (actualSourceIdx !== -1 && actualTargetIdx !== -1) {
      reorderQueue(actualSourceIdx, actualTargetIdx);
    }
  };

  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const onDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex !== null) {
      handleReorder(draggedIndex, index);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const formatWaitTime = (startTime: number) => {
    const diff = Math.floor((now - startTime) / 60000);
    if (diff < 1) return isRTL ? 'الآن' : 'Just now';
    return isRTL ? `${diff} د` : `${diff}m`;
  };

  const getPriorityColor = (level: PriorityLevel) => {
    switch (level) {
      case PriorityLevel.EMERGENCY: return 'bg-red-500 text-white animate-pulse';
      case PriorityLevel.URGENT: return 'bg-amber-500 text-white';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  // Filter queue based on selected doctor
  const filteredWaiting = waitingQueue.filter(q =>
    selectedDoctor === 'all' || q.doctorId === selectedDoctor
  );

  const filteredActive = inProgressQueue.filter(q =>
    selectedDoctor === 'all' || q.doctorId === selectedDoctor
  );

  // Per-doctor waiting position: each doctor's queue is numbered independently
  // starting at 1 (waitingQueue is already sorted by `order`).
  const doctorPositions = useMemo(() => {
    const counters: Record<string, number> = {};
    const map: Record<string, number> = {};
    for (const item of waitingQueue) {
      counters[item.doctorId] = (counters[item.doctorId] || 0) + 1;
      map[item.id] = counters[item.doctorId];
    }
    return map;
  }, [waitingQueue]);

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-blue-500" size={32} />
        <span className="ml-3 text-slate-500 font-medium">
          {isRTL ? 'جاري تحميل قائمة الانتظار...' : 'Loading queue...'}
        </span>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <AlertTriangle className="mx-auto text-red-500 mb-2" size={32} />
        <p className="text-red-700 font-medium">{error.message}</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative flex-1 md:flex-none">
            <label htmlFor="doctor-filter" className="sr-only">{isRTL ? 'فلترة حسب الطبيب' : 'Filter by doctor'}</label>
            <select
              id="doctor-filter"
              className="w-full md:w-64 px-4 py-2.5 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-bold appearance-none shadow-sm"
              value={selectedDoctor}
              onChange={(e) => setSelectedDoctor(e.target.value)}
            >
              <option value="all">{isRTL ? 'كل الأطباء' : 'All Doctors'}</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <Stethoscope size={16} className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'left-4' : 'right-4'} text-slate-400`} aria-hidden="true" />
          </div>
        </div>
        <p className="text-sm font-bold text-slate-400 w-full md:w-auto text-center md:text-right">
          {t('queue_add_via_invoice_hint')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Currently Being Seen */}
        <div className="lg:col-span-1 space-y-6">
          <div className="flex items-center gap-2 px-1">
            <Play size={18} className="text-emerald-500 fill-emerald-500" aria-hidden="true" />
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">{t('in_progress')}</h3>
          </div>
          <div className="space-y-4">
            {filteredActive.map(item => (
              <div key={item.id} className={`bg-slate-900 text-white p-6 rounded-[2rem] shadow-xl border border-slate-800 relative overflow-hidden group ${isPending(item.id) ? 'opacity-70' : ''}`}>
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Activity size={80} aria-hidden="true" />
                </div>
                <div className="relative z-10 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xl font-black">{item.patientName}</h4>
                      <p className="text-blue-400 text-xs font-bold uppercase tracking-widest">{item.doctorName}</p>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                      {isPending(item.id) ? (
                        <Loader2 className="animate-spin inline" size={10} />
                      ) : 'Live'}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-slate-400 text-sm font-bold">
                    <div className="flex items-center gap-1.5">
                      <Clock size={14} aria-hidden="true" />
                      {formatWaitTime(item.startTime!)}
                    </div>
                    {item.patientPhone && (
                      <div className="flex items-center gap-1.5">
                        <Phone size={14} aria-hidden="true" />
                        {item.patientPhone}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleStatusChange(item.id, QueueStatus.COMPLETED)}
                    disabled={isPending(item.id)}
                    className="w-full py-3 bg-white text-slate-900 rounded-2xl font-black text-sm hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPending(item.id) ? (
                      <Loader2 className="animate-spin" size={18} />
                    ) : (
                      <Check size={18} aria-hidden="true" />
                    )}
                    {t('finish')}
                  </button>
                </div>
              </div>
            ))}
            {filteredActive.length === 0 && (
              <div className="bg-white border-2 border-dashed border-slate-200 rounded-[2rem] py-12 text-center text-slate-400">
                <Clock className="mx-auto mb-2 opacity-20" size={32} aria-hidden="true" />
                <p className="text-xs font-bold uppercase tracking-widest">{isRTL ? 'لا توجد جلسات حالية' : 'No active sessions'}</p>
              </div>
            )}
          </div>
        </div>

        {/* Waiting List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Clock size={18} className="text-blue-500" aria-hidden="true" />
              <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">{t('waiting')} ({filteredWaiting.length})</h3>
            </div>
          </div>
          <div className="space-y-3">
            {filteredWaiting.map((item, index) => (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => onDragStart(e, index)}
                onDragOver={(e) => onDragOver(e, index)}
                onDrop={(e) => onDrop(e, index)}
                onDragEnd={() => { setDraggedIndex(null); setDragOverIndex(null); }}
                className={`bg-white p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between group cursor-default
                  ${draggedIndex === index ? 'opacity-40 scale-95 border-blue-400 border-dashed' : 'border-slate-100 shadow-sm'}
                  ${dragOverIndex === index && draggedIndex !== index ? 'border-t-4 border-t-blue-500 pt-2' : ''}
                  ${isPending(item.id) ? 'opacity-70' : ''}
                  hover:shadow-md
                `}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing px-1">
                    <GripVertical size={20} aria-hidden="true" />
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg ${getPriorityColor(item.priority)}`}>
                    {doctorPositions[item.id] ?? index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-800 truncate">{item.patientName}</h4>
                      {item.priority !== PriorityLevel.NORMAL && (
                        <AlertTriangle size={14} className={item.priority === PriorityLevel.EMERGENCY ? 'text-red-500' : 'text-amber-500'} aria-hidden="true" />
                      )}
                      {isPending(item.id) && (
                        <Loader2 className="animate-spin text-blue-500" size={14} />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-medium text-slate-500 mt-0.5">
                      <span className="flex items-center gap-1"><Stethoscope size={12} aria-hidden="true" /> {item.doctorName}</span>
                      <span className="flex items-center gap-1"><Clock size={12} aria-hidden="true" /> {t('time_waiting')}: {formatWaitTime(item.checkInTime)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="hidden md:flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => moveQueue(index, 'top')} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title={isRTL ? 'إلى الأعلى' : 'To Top'} aria-label={isRTL ? 'إلى الأعلى' : 'To Top'}><ChevronsUp size={16} aria-hidden="true" /></button>
                    <button onClick={() => moveQueue(index, 'up')} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title={isRTL ? 'تحريك لأعلى' : 'Move Up'} aria-label={isRTL ? 'تحريك لأعلى' : 'Move Up'}><ArrowUp size={16} aria-hidden="true" /></button>
                    <button onClick={() => moveQueue(index, 'down')} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title={isRTL ? 'تحريك لأسفل' : 'Move Down'} aria-label={isRTL ? 'تحريك لأسفل' : 'Move Down'}><ArrowDown size={16} aria-hidden="true" /></button>
                    <button onClick={() => handleStatusChange(item.id, QueueStatus.CANCELLED)} disabled={isPending(item.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" title={isRTL ? 'إلغاء' : 'Cancel'} aria-label={isRTL ? 'إلغاء' : 'Cancel'}><XCircle size={16} aria-hidden="true" /></button>
                  </div>
                  <button
                    onClick={() => handleStatusChange(item.id, QueueStatus.IN_PROGRESS)}
                    disabled={isPending(item.id)}
                    className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-slate-200 hover:bg-blue-600 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPending(item.id) ? (
                      <Loader2 className="animate-spin" size={14} />
                    ) : (
                      t('call_next')
                    )}
                  </button>
                </div>
              </div>
            ))}
            {filteredWaiting.length === 0 && (
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] py-20 text-center text-slate-400">
                <UserIcon className="mx-auto mb-2 opacity-20" size={48} aria-hidden="true" />
                <p className="font-bold uppercase tracking-widest text-sm">{isRTL ? 'قائمة الانتظار فارغة' : 'Waiting list is empty'}</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default QueueManager;
