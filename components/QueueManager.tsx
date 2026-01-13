
import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Clock, 
  Stethoscope, 
  MoreVertical, 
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
  X,
  Activity,
  GripVertical
} from 'lucide-react';
import { ClinicState, QueueItem, QueueStatus, PriorityLevel, Doctor } from '../types';

interface QueueManagerProps {
  state: ClinicState;
  setState: React.Dispatch<React.SetStateAction<ClinicState>>;
  user: any;
  t: (key: any) => string;
}

const QueueManager: React.FC<QueueManagerProps> = ({ state, setState, user, t }) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('all');
  const [now, setNow] = useState(Date.now());
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [newItem, setNewItem] = useState<Partial<QueueItem>>({
    patientName: '',
    patientPhone: '',
    doctorId: '',
    priority: PriorityLevel.NORMAL
  });

  const isRTL = state.settings.language === 'ar';

  // Live timer update
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);

  const handleAddPatient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.patientName || !newItem.doctorId) return;

    const doctor = state.doctors.find(d => d.id === newItem.doctorId);
    const item: QueueItem = {
      id: `Q-${Date.now().toString().slice(-6)}`,
      patientName: newItem.patientName!,
      patientPhone: newItem.patientPhone || '',
      doctorId: newItem.doctorId!,
      doctorName: doctor?.name || '',
      status: QueueStatus.WAITING,
      priority: newItem.priority || PriorityLevel.NORMAL,
      checkInTime: Date.now()
    };

    setState(prev => ({ ...prev, queue: [...prev.queue, item] }));
    setShowAddModal(false);
    setNewItem({ patientName: '', patientPhone: '', doctorId: '', priority: PriorityLevel.NORMAL });
  };

  const updateStatus = (id: string, status: QueueStatus) => {
    setState(prev => ({
      ...prev,
      queue: prev.queue.map(q => {
        if (q.id === id) {
          const updates: Partial<QueueItem> = { status };
          if (status === QueueStatus.IN_PROGRESS) updates.startTime = Date.now();
          if (status === QueueStatus.COMPLETED) updates.endTime = Date.now();
          return { ...q, ...updates };
        }
        return q;
      })
    }));
  };

  const moveQueue = (index: number, direction: 'up' | 'down' | 'top') => {
    setState(prev => {
      const activeQueue = prev.queue.filter(q => q.status === QueueStatus.WAITING);
      const otherQueue = prev.queue.filter(q => q.status !== QueueStatus.WAITING);
      
      const newActive = [...activeQueue];
      if (direction === 'top') {
        const [item] = newActive.splice(index, 1);
        newActive.unshift(item);
      } else if (direction === 'up' && index > 0) {
        [newActive[index - 1], newActive[index]] = [newActive[index], newActive[index - 1]];
      } else if (direction === 'down' && index < newActive.length - 1) {
        [newActive[index + 1], newActive[index]] = [newActive[index], newActive[index + 1]];
      }

      return { ...prev, queue: [...newActive, ...otherQueue] };
    });
  };

  const handleReorder = (sourceIdx: number, targetIdx: number) => {
    if (sourceIdx === targetIdx) return;
    setState(prev => {
      const waiting = prev.queue.filter(q => q.status === QueueStatus.WAITING);
      const others = prev.queue.filter(q => q.status !== QueueStatus.WAITING);
      
      const newWaiting = [...waiting];
      const [movedItem] = newWaiting.splice(sourceIdx, 1);
      newWaiting.splice(targetIdx, 0, movedItem);

      return { ...prev, queue: [...newWaiting, ...others] };
    });
  };

  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    // Required for Firefox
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

  const filteredQueue = state.queue.filter(q => 
    (selectedDoctor === 'all' || q.doctorId === selectedDoctor) &&
    (q.status === QueueStatus.WAITING || q.status === QueueStatus.IN_PROGRESS)
  );

  const waitingList = filteredQueue.filter(q => q.status === QueueStatus.WAITING);
  const activeList = filteredQueue.filter(q => q.status === QueueStatus.IN_PROGRESS);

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
              {state.doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <Stethoscope size={16} className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'left-4' : 'right-4'} text-slate-400`} aria-hidden="true" />
          </div>
        </div>
        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 w-full md:w-auto"
        >
          <Plus size={20} aria-hidden="true" />
          {t('add_to_queue')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Currently Being Seen */}
        <div className="lg:col-span-1 space-y-6">
          <div className="flex items-center gap-2 px-1">
            <Play size={18} className="text-emerald-500 fill-emerald-500" aria-hidden="true" />
            <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">{t('in_progress')}</h3>
          </div>
          <div className="space-y-4">
            {activeList.map(item => (
              <div key={item.id} className="bg-slate-900 text-white p-6 rounded-[2rem] shadow-xl border border-slate-800 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Activity size={80} aria-hidden="true" />
                </div>
                <div className="relative z-10 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-xl font-black">{item.patientName}</h4>
                      <p className="text-blue-400 text-xs font-bold uppercase tracking-widest">{item.doctorName}</p>
                    </div>
                    <span className="bg-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Live</span>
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
                    onClick={() => updateStatus(item.id, QueueStatus.COMPLETED)}
                    className="w-full py-3 bg-white text-slate-900 rounded-2xl font-black text-sm hover:bg-emerald-500 hover:text-white transition-all flex items-center justify-center gap-2"
                  >
                    <Check size={18} aria-hidden="true" />
                    {t('finish')}
                  </button>
                </div>
              </div>
            ))}
            {activeList.length === 0 && (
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
              <h3 className="font-black text-slate-800 uppercase tracking-wider text-sm">{t('waiting')} ({waitingList.length})</h3>
            </div>
          </div>
          <div className="space-y-3">
            {waitingList.map((item, index) => (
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
                  hover:shadow-md
                `}
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing px-1">
                    <GripVertical size={20} aria-hidden="true" />
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg ${getPriorityColor(item.priority)}`}>
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-slate-800 truncate">{item.patientName}</h4>
                      {item.priority !== PriorityLevel.NORMAL && (
                        <AlertTriangle size={14} className={item.priority === PriorityLevel.EMERGENCY ? 'text-red-500' : 'text-amber-500'} aria-hidden="true" />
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
                    <button onClick={() => updateStatus(item.id, QueueStatus.CANCELLED)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title={isRTL ? 'إلغاء' : 'Cancel'} aria-label={isRTL ? 'إلغاء' : 'Cancel'}><XCircle size={16} aria-hidden="true" /></button>
                  </div>
                  <button 
                    onClick={() => updateStatus(item.id, QueueStatus.IN_PROGRESS)}
                    className="bg-slate-900 text-white px-4 py-2 rounded-xl text-xs font-black shadow-lg shadow-slate-200 hover:bg-blue-600 transition-all active:scale-95"
                  >
                    {t('call_next')}
                  </button>
                </div>
              </div>
            ))}
            {waitingList.length === 0 && (
              <div className="bg-slate-50 border border-slate-100 rounded-[2rem] py-20 text-center text-slate-400">
                <UserIcon className="mx-auto mb-2 opacity-20" size={48} aria-hidden="true" />
                <p className="font-bold uppercase tracking-widest text-sm">{isRTL ? 'قائمة الانتظار فارغة' : 'Waiting list is empty'}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
          <form onSubmit={handleAddPatient} className="bg-white w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl space-y-6 scale-in-center" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-black text-slate-800 tracking-tight">{t('add_to_queue')}</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600 p-2" aria-label={isRTL ? 'إغلاق' : 'Close'}><X size={28} aria-hidden="true" /></button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="queue-patient-name" className="block text-sm font-black text-slate-700 mb-1.5 uppercase tracking-wide">{t('patient')}</label>
                <div className="relative">
                  <UserIcon className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                  <input
                    id="queue-patient-name"
                    type="text" required autoFocus
                    className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 transition-all font-bold`}
                    value={newItem.patientName}
                    onChange={e => setNewItem({...newItem, patientName: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="queue-doctor" className="block text-sm font-black text-slate-700 mb-1.5 uppercase tracking-wide">{t('doctor')}</label>
                  <select
                    id="queue-doctor"
                    required
                    className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 transition-all font-bold text-sm"
                    value={newItem.doctorId}
                    onChange={e => setNewItem({...newItem, doctorId: e.target.value})}
                  >
                    <option value="">{t('select_doctor')}</option>
                    {state.doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="queue-priority" className="block text-sm font-black text-slate-700 mb-1.5 uppercase tracking-wide">{t('priority')}</label>
                  <select
                    id="queue-priority"
                    className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 transition-all font-bold text-sm"
                    value={newItem.priority}
                    onChange={e => setNewItem({...newItem, priority: e.target.value as PriorityLevel})}
                  >
                    <option value={PriorityLevel.NORMAL}>{t('normal')}</option>
                    <option value={PriorityLevel.URGENT}>{t('urgent')}</option>
                    <option value={PriorityLevel.EMERGENCY}>{t('emergency')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="queue-patient-phone" className="block text-sm font-black text-slate-700 mb-1.5 uppercase tracking-wide">{t('patient_phone')}</label>
                <div className="relative">
                  <Phone className={`absolute top-1/2 -translate-y-1/2 ${isRTL ? 'right-4' : 'left-4'} text-slate-400`} size={18} aria-hidden="true" />
                  <input
                    id="queue-patient-phone"
                    type="tel"
                    className={`w-full ${isRTL ? 'pr-12' : 'pl-12'} pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-4 focus:ring-blue-100 transition-all font-bold`}
                    value={newItem.patientPhone}
                    onChange={e => setNewItem({...newItem, patientPhone: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 pt-6">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-4 font-black text-slate-500 hover:bg-slate-50 rounded-2xl transition-all focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl shadow-blue-100 hover:bg-blue-700 transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                {t('confirm')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default QueueManager;
