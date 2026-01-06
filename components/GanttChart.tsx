
import React, { useMemo, useState } from 'react';
import { TeamMember, Vacation } from '../types';
import { generateDateRange, isSameDay } from '../utils/dateUtils';

interface GanttChartProps {
  team: TeamMember[];
  vacations: Vacation[];
  viewStart: string;
  viewEnd: string;
  onEditMember: (member: TeamMember) => void;
}

const parseLocal = (dateStr: string) => new Date(dateStr + 'T00:00:00');

const MemberAvatar: React.FC<{ member: TeamMember }> = ({ member }) => {
  const [error, setError] = useState(false);
  const initials = member.name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);

  if (error || !member.avatar) {
    return (
      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-100 to-emerald-200 border-2 border-white flex items-center justify-center text-emerald-700 text-xs font-bold shadow-sm shrink-0">
        {initials}
      </div>
    );
  }

  return (
    <img 
      src={member.avatar} 
      alt={member.name}
      onError={() => setError(true)}
      className="w-10 h-10 rounded-full bg-slate-100 object-cover ring-2 ring-white shadow-sm shrink-0" 
    />
  );
};

const GanttChart: React.FC<GanttChartProps> = ({ team, vacations, viewStart, viewEnd, onEditMember }) => {
  const startDate = useMemo(() => parseLocal(viewStart), [viewStart]);
  const endDate = useMemo(() => parseLocal(viewEnd), [viewEnd]);
  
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

  const checkConflictOnDay = (date: Date, memberId: string, backup?: TeamMember) => {
    if (!backup) return false;
    const d = new Date(date);
    d.setHours(0,0,0,0);

    const backupOut = vacations.some(v => v.memberId === backup.id && d >= parseLocal(v.startDate) && d <= parseLocal(v.endDate)) ||
                     (backup.contractStart && backup.contractEnd && d >= parseLocal(backup.contractStart) && d <= parseLocal(backup.contractEnd));

    return backupOut;
  };

  const getPositionStyles = (startStr: string, endStr: string) => {
    const start = parseLocal(startStr);
    const end = parseLocal(endStr);
    
    const startIdx = timelineDates.findIndex(d => isSameDay(d, start));
    const endIdx = timelineDates.findIndex(d => isSameDay(d, end));

    if (startIdx === -1 && endIdx === -1) {
      if (start < timelineDates[0] && end > timelineDates[viewDays-1]) return { left: '0%', width: '100%' };
      return null;
    }

    const actualStartIdx = startIdx === -1 ? 0 : startIdx;
    const actualEndIdx = endIdx === -1 ? viewDays - 1 : endIdx;
    const left = (actualStartIdx / viewDays) * 100;
    const width = ((actualEndIdx - actualStartIdx + 1) / viewDays) * 100;

    return { left: `${left}%`, width: `${width}%` };
  };

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr) return '??';
    const d = parseLocal(dateStr);
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden relative">
      <div className="overflow-x-auto">
        <div className="grid min-w-[2000px]" style={{ gridTemplateColumns: `450px 1fr` }}>
          
          {/* Header Row 1: Months */}
          <div className="bg-slate-50/90 border-r border-b border-slate-200 sticky left-0 z-40 h-14 flex items-center px-6">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Miembros del equipo</span>
          </div>
          <div className="relative border-b border-slate-200 h-14 bg-slate-50/90 flex">
            {months.map((m, idx) => (
              <div key={idx} className="h-full border-r border-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500 uppercase tracking-widest" style={{ width: `${(m.days / viewDays) * 100}%` }}>
                {m.name}
              </div>
            ))}
          </div>

          {/* Header Row 2: Days */}
          <div className="bg-white border-r border-b border-slate-200 sticky left-0 z-30 h-10"></div>
          <div className="relative border-b border-slate-200 h-10 bg-white">
            <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${viewDays}, 1fr)` }}>
              {timelineDates.map((date, idx) => {
                const isWeekend = date.getDay() === 0 || date.getDay() === 6;
                const isToday = isSameDay(date, new Date());
                return (
                  <div key={idx} className={`border-r border-slate-100 flex items-center justify-center text-[11px] font-bold ${isWeekend ? 'bg-slate-50 text-slate-300' : 'text-slate-500'} ${isToday ? 'bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200' : ''}`}>
                    {date.getDate()}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Member Rows */}
          {team.map((member) => {
            const backup = team.find(m => m.id === member.backupId);
            const allPeriods = [...vacations.filter(v => v.memberId === member.id)];
            if (member.contractStart && member.contractEnd) {
              allPeriods.push({
                id: `contract-${member.id}`,
                memberId: member.id,
                startDate: member.contractStart,
                endDate: member.contractEnd,
                status: 'approved'
              });
            }

            return (
              <React.Fragment key={member.id}>
                <div className="bg-white px-6 border-r border-b border-slate-100 sticky left-0 z-20 flex items-center justify-between gap-4 h-20 group">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <MemberAvatar member={member} />
                    <p className="text-sm font-bold truncate text-slate-700">{member.name}</p>
                  </div>
                  <button 
                    onClick={() => onEditMember(member)}
                    className="text-[10px] font-bold text-slate-600 whitespace-nowrap bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-100 cursor-pointer hover:border-emerald-500 hover:bg-white hover:shadow-lg transition-all flex items-center gap-1.5 shrink-0 active:scale-95"
                  >
                    <span className="text-[14px]">📅</span>
                    {formatDisplayDate(member.contractStart)} - {formatDisplayDate(member.contractEnd)}
                  </button>
                </div>
                
                <div className="relative border-b border-slate-100 h-20 bg-white group">
                  <div className="absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${viewDays}, 1fr)` }}>
                    {timelineDates.map((date, idx) => (
                      <div key={idx} className={`h-full border-r border-slate-50/50 ${date.getDay() === 0 || date.getDay() === 6 ? 'bg-slate-50/30' : ''}`}></div>
                    ))}
                  </div>

                  {allPeriods.map((period) => {
                    const styles = getPositionStyles(period.startDate, period.endDate);
                    if (!styles) return null;

                    const pStart = parseLocal(period.startDate);
                    const pEnd = parseLocal(period.endDate);
                    let hasConflict = false;
                    let curr = new Date(pStart);
                    while(curr <= pEnd) {
                      if (checkConflictOnDay(curr, member.id, backup)) {
                        hasConflict = true;
                        break;
                      }
                      curr.setDate(curr.getDate() + 1);
                    }

                    return (
                      <div 
                        key={period.id}
                        className={`absolute top-6 bottom-6 shadow-sm flex items-center justify-center text-[10px] font-bold text-white transition-all z-10 px-3 truncate rounded-xl cursor-default border-2
                          ${hasConflict ? 'bg-rose-500 border-rose-200 shadow-rose-100' : 'bg-emerald-500 border-emerald-200 shadow-emerald-100'}
                          ${period.id.startsWith('contract-') ? 'ring-2 ring-emerald-400 ring-offset-2' : ''}
                        `}
                        style={styles}
                      >
                        {hasConflict ? '⚠️ CHOQUE' : 'Vacaciones'}
                      </div>
                    );
                  })}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default GanttChart;
