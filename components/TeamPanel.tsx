
import React, { useState } from 'react';
import { TeamMember } from '../types';
import { UserPlusIcon } from './Icons';

interface TeamPanelProps {
  team: TeamMember[];
  onAddMember: (m: Omit<TeamMember, 'id' | 'avatar'>) => void;
  onUpdateBackup: (memberId: string, backupId: string) => void;
}

// Helper to safely parse YYYY-MM-DD as local date object for formatting
const formatLocal = (dateStr: string) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return `${d.toString().padStart(2, '0')}/${m.toString().padStart(2, '0')}/${y}`;
};

const TeamPanel: React.FC<TeamPanelProps> = ({ team, onAddMember, onUpdateBackup }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [contractStart, setContractStart] = useState('');
  const [contractEnd, setContractEnd] = useState('');

  const handleAdd = () => {
    if (newName) {
      if (contractStart && contractEnd && contractStart >= contractEnd) {
        alert("La fecha de inicio debe ser anterior a la de fin.");
        return;
      }
      onAddMember({ 
        name: newName, 
        role: '',
        contractStart: contractStart || undefined,
        contractEnd: contractEnd || undefined
      });
      setNewName('');
      setContractStart('');
      setContractEnd('');
      setIsAdding(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden w-full">
      <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Gestión de Equipo</h2>
          <p className="text-sm text-slate-500">Añada miembros y asigne sus respaldos.</p>
        </div>
        <button 
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-emerald-700 transition-colors shadow-sm"
        >
          <UserPlusIcon />
          <span>Nuevo Miembro</span>
        </button>
      </div>

      <div className="p-6">
        {isAdding && (
          <div className="mb-8 p-6 bg-emerald-50 rounded-2xl border border-emerald-100 animate-in slide-in-from-top duration-300">
            <h3 className="text-sm font-bold text-emerald-800 mb-6 uppercase tracking-widest">Información del Nuevo Miembro</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Nombre Completo</label>
                <input 
                  type="text" 
                  placeholder="Ej: Juan Pérez" 
                  className="w-full p-2.5 text-sm rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Inicio de Vacaciones</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 text-sm rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all"
                  value={contractStart}
                  onChange={e => setContractStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Fin de Vacaciones</label>
                <input 
                  type="date" 
                  className="w-full p-2.5 text-sm rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 bg-white transition-all"
                  value={contractEnd}
                  onChange={e => setContractEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={handleAdd}
                className="bg-emerald-600 text-white px-8 py-2.5 rounded-xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
              >
                Guardar Miembro
              </button>
              <button 
                onClick={() => setIsAdding(false)}
                className="px-6 py-2.5 text-slate-500 text-sm font-bold hover:text-slate-800 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
          {team.map(member => (
            <div key={member.id} className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:border-emerald-200 transition-all group">
              <div className="flex items-center gap-4 mb-4">
                <img src={member.avatar} alt="" className="w-16 h-16 rounded-2xl bg-slate-100 object-cover ring-4 ring-slate-50" />
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-slate-800 truncate leading-tight">{member.name}</p>
                </div>
              </div>

              {member.contractStart && (
                <div className="bg-slate-50 p-2 rounded-lg mb-4 flex justify-between text-[10px] font-bold text-slate-400">
                   <div>INICIO: {formatLocal(member.contractStart)}</div>
                   <div>FIN: {formatLocal(member.contractEnd || '')}</div>
                </div>
              )}
              
              <div className="pt-4 border-t border-slate-100">
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-2 tracking-widest">Backup Oficial</label>
                <div className="relative">
                  <select 
                    className="w-full text-xs p-3 bg-slate-50 rounded-xl border-none focus:ring-2 focus:ring-emerald-500 appearance-none cursor-pointer font-medium"
                    value={member.backupId || ''}
                    onChange={e => onUpdateBackup(member.id, e.target.value)}
                  >
                    <option value="">-- Sin backup asignado --</option>
                    {team.filter(m => m.id !== member.id).map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                {member.backupId && (
                  <p className="mt-3 text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                    COBERTURA ACTIVA
                  </p>
                )}
              </div>
            </div>
          ))}
          {team.length === 0 && !isAdding && (
            <div className="col-span-full py-20 text-center">
               <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 text-slate-300">
                 <UserPlusIcon />
               </div>
               <p className="text-slate-400 text-sm font-medium">Aún no hay miembros en el equipo. Comience agregando uno.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeamPanel;
