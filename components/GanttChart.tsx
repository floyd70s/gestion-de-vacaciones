
import React, { useMemo, useState } from 'react';
import { TeamMember, Vacation } from '../types';
import { generateDateRange, isSameDay } from '../utils/dateUtils';

interface GanttChartProps {
  team: TeamMember[];
  vacations: Vacation[];
  viewStart: string;
  viewEnd: string;
  onUpdateContractDates: (memberId: string, start: string, end: string) => void;
}

const EditableDateBadge: React.FC<{ 
  member: TeamMember; 
  onUpdate: (start: string, end: string) => void;
}> = ({ member, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr) return '??';
    const d = new Date(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  if (isEditing) {
    return (
      <div className="flex flex-col gap-1 p-1 bg-white border border-slate-200 rounded shadow-lg z-50 absolute right-0 top-0 min-w-[120px]">
        <input 
          type="date" 
          value={member.contractStart || ''} 
          autoFocus
          className="text-[11px] p-1 border border-slate-200 rounded outline-none focus:ring-1 focus:ring-emerald-500 bg-white text-slate-900"
          onChange={(e) => onUpdate(e.target.value, member.contractEnd || '')}
        />
        <input 
          type="date" 
          value={member.contractEnd || ''} 
          className="text-[11px] p-1 border border-slate-200 rounded outline-none focus:ring-1 focus:ring-emerald-500 bg-white text-slate-900"
          onChange={(e) => onUpdate(member.contractStart || '', e.target.value)}
        />
        <button 
          onClick={(e) => { e.stopPropagation(); setIsEditing(false); }}
          className="text-[10px] font-bold text-white bg-slate-900 rounded px-2 py-1 hover:bg-black transition-colors"
        >
          Listo
        </button>
      </div>
    );
  }

  return (
    <div 
      onClick={() => setIsEditing(true)}
      className="text-[9px] font-bold text-slate-900 whitespace-nowrap bg-white px-2 py-1 rounded border border-slate-200 cursor-pointer hover:border-emerald-500 hover:shadow-sm transition-all"
      title="Haga clic para editar periodo"
    >
      {formatDisplayDate(member.contractStart)} - {formatDisplayDate(member.contractEnd)}
    </div>
  );
};

const GanttChart: React.FC<GanttChartProps> = ({ team, vacations, viewStart, viewEnd, onUpdateContractDates }) => {
  const startDate = useMemo(() => new Date(viewStart), [viewStart]);
  const endDate = useMemo(() => new Date(viewEnd), [viewEnd]);
  
  const timelineDates = useMemo(() => {
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return generateDateRange(startDate, diffDays);
  }, [startDate, endDate]);

  const viewDays = timelineDates.length;

  const months = useMemo(() => {
    const groups: { name: string, days: number }[] = [];
    timelineDates.forEach(date => {
      const monthName = date.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
      if (groups.length > 0 && groups[groups.length - 1].name === monthName) {
        groups[groups.length - 1].days += 1;
      } else {
        groups.push({ name: monthName, days: 1 });
      }
    });
    return groups;
  }, [timelineDates]);

  const isBackupAtRisk = (vStart: string, vEnd: string, memberId: string) => {
    const member = team.find(m => m.id === memberId);
    if (!member?.backupId) return false;
    
    const backup = team.find(m => m.id === member.backupId);
    if (!backup?.contractStart || !backup?.contractEnd) return false;

    const vS = new Date(vStart);
    const vE = new Date(vEnd);
    const bS = new Date(backup.contractStart);
    const bE = new Date(backup.contractEnd);

    return vS <= bE && vE >= bS;
  };

  const getPositionStyles = (startStr: string, endStr: string) => {
    const start = new Date(startStr);
    const end = new Date(endStr);
    
    const startIdx = timelineDates.findIndex(d => isSameDay(d, start));
    const endIdx = timelineDates.findIndex(d => isSameDay(d, end));

    if (startIdx === -1 && endIdx === -1) {
      if (start < timelineDates[0] && end > timelineDates[viewDays-1]) {
        return { left: '0%', width: '100%' };
      }
      return null;
    }

    const actualStartIdx = startIdx === -1 ? 0 : startIdx;
    const actualEndIdx = endIdx === -1 ? viewDays - 1 : endIdx;
    
    const left = (actualStartIdx / viewDays) * 100;
    const width = ((actualEndIdx - actualStartIdx + 1) / viewDays) * 100;

    return {
      left: `${left}%`,
      width: `${width}%`
    };
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden">
      <div className="overflow-x-auto">
        <div 
          className="grid min-w-[2000px]" 
          style={{ 
            gridTemplateColumns: `320px 1fr`,
          }}
        >
          {/* Timeline Header Row 1: MONTHS */}
          <div className="bg-slate-50 border-r border-b border-slate-200 sticky left-0 z-40 h-12 flex items-center px-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Calendario</span>
          </div>
          <div className="relative border-b border-slate-200 h-12 bg-slate-50 flex">
            {months.map((m, idx) => (
              <div 
                key={idx} 
                className="h-full border-r border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50/80"
                style={{ width: `${(m.days / viewDays) * 100}%` }}
              >
                {m.name}
              </div>
            ))}
          </div>

          {/* Timeline Header Row 2: DAY NUMBERS */}
          <div className="bg-white border-r border-b border-slate-200 sticky left-0 z-30 h-10"></div>
          <div className="relative border-b border-slate-200 h-10 bg-white">
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${viewDays}, 1fr)` }}>
              {timelineDates.map((date, idx) => {
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const isToday = isSameDay(date, new Date());
                return (
                  <div 
                    key={idx} 
                    className={`border-r border-slate-100 flex items-center justify-center text-[11px] font-medium
                      ${isWeekend ? 'bg-slate-100 text-slate-400' : 'bg-white text-slate-500'}
                      ${isToday ? 'ring-1 ring-inset ring-emerald-400 bg-emerald-50/30' : ''}
                    `}
                  >
                    {date.getDate()}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Member Rows */}
          {team.map((member) => (
            <React.Fragment key={member.id}>
              {/* Profile info sidebar */}
              <div className="bg-white p-3 border-r border-b border-slate-100 sticky left-0 z-20 flex items-center gap-3 h-16">
                <img src={member.avatar} alt="" className="w-10 h-10 rounded-full bg-slate-100 object-cover ring-2 ring-slate-50 shadow-sm" />
                <div className="overflow-hidden flex-1 relative">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold truncate text-slate-800">{member.name}</p>
                    <EditableDateBadge 
                      member={member} 
                      onUpdate={(start, end) => onUpdateContractDates(member.id, start, end)} 
                    />
                  </div>
                </div>
              </div>
              
              {/* Timeline Track */}
              <div className="relative border-b border-slate-100 h-16 bg-white">
                {/* Background grid */}
                <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${viewDays}, 1fr)` }}>
                  {timelineDates.map((date, idx) => (
                    <div 
                      key={idx} 
                      className={`h-full border-r border-slate-50/50 ${date.getDay() === 0 || date.getDay() === 6 ? 'bg-slate-50/50' : ''}`}
                    ></div>
                  ))}
                </div>

                {/* Primary Vacation Period Bar (Strong Marker) */}
                {member.contractStart && member.contractEnd && (() => {
                  const styles = getPositionStyles(member.contractStart, member.contractEnd);
                  if (!styles) return null;
                  const hasRisk = isBackupAtRisk(member.contractStart, member.contractEnd, member.id);
                  
                  return (
                    <div 
                      className={`absolute top-4 bottom-4 rounded-lg shadow-sm flex items-center justify-center text-[10px] font-bold text-white transition-all z-10 px-3 truncate cursor-default
                        ${hasRisk ? 'bg-rose-500 ring-4 ring-rose-100' : 'bg-emerald-500 ring-4 ring-emerald-50'}
                      `}
                      style={styles}
                      title={`Periodo oficial: ${formatFullDate(member.contractStart)} - ${formatFullDate(member.contractEnd)}${hasRisk ? ' | ¡CONFLITO CON BACKUP!' : ''}`}
                    >
                      {hasRisk ? '⚠️ CHOQUE' : 'Vacaciones'}
                    </div>
                  );
                })()}

                {/* Individual/Planned Vacation Sub-Segments (Optionally show these if needed) */}
                {vacations
                  .filter(v => v.memberId === member.id)
                  .map(v => {
                    const styles = getPositionStyles(v.startDate, v.endDate);
                    if (!styles) return null;
                    return (
                      <div
                        key={v.id}
                        className="absolute top-1 bottom-1 border-x-2 border-emerald-700 bg-emerald-600/30 z-20 pointer-events-none rounded"
                        style={styles}
                      />
                    );
                  })}
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>
      
      <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-6 text-xs text-slate-500 font-medium">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-emerald-500 rounded shadow-sm"></div>
          <span>Vacaciones Programadas</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-rose-500 rounded shadow-sm"></div>
          <span>Conflicto con Backup</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 bg-slate-100 border border-slate-200 rounded"></div>
          <span>Fin de semana</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="px-2 py-0.5 bg-white border border-slate-200 rounded font-bold text-[9px]">DD/MM - DD/MM</div>
          <span>Resumen de Fechas</span>
        </div>
      </div>
    </div>
  );
};

const formatFullDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default GanttChart;
