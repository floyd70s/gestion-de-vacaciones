
import React, { useState, useMemo, useEffect } from 'react';
import { TeamMember, Vacation, AppState, CoverageReport } from './types';
import TeamPanel from './components/TeamPanel';
import GanttChart from './components/GanttChart';
import { CalendarIcon, SparklesIcon, AlertIcon, UserPlusIcon } from './components/Icons';
import { analyzeCoverage } from './services/geminiService';

type Tab = 'timeline' | 'team';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('timeline');
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [vacations, setVacations] = useState<Vacation[]>([]);
  const [report, setReport] = useState<CoverageReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Estados para Modales
  const [showVacationModal, setShowVacationModal] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMember | null>(null);
  
  // Estados para formularios
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');

  const [viewStart, setViewStart] = useState('2025-01-01');
  const [viewEnd, setViewEnd] = useState('2025-12-31');

  // Ajustar línea de tiempo al rango total de los empleados y sus vacaciones
  useEffect(() => {
    const allStarts = [
      ...team.map(m => m.contractStart),
      ...vacations.map(v => v.startDate)
    ].filter(Boolean) as string[];

    const allEnds = [
      ...team.map(m => m.contractEnd),
      ...vacations.map(v => v.endDate)
    ].filter(Boolean) as string[];
    
    if (allStarts.length > 0 && allEnds.length > 0) {
      const minStart = allStarts.reduce((a, b) => a < b ? a : b);
      const maxEnd = allEnds.reduce((a, b) => a > b ? a : b);
      
      const startD = new Date(minStart + 'T00:00:00');
      startD.setDate(startD.getDate() - 15);
      const endD = new Date(maxEnd + 'T00:00:00');
      endD.setDate(endD.getDate() + 15);

      setViewStart(startD.toISOString().split('T')[0]);
      setViewEnd(endD.toISOString().split('T')[0]);
    }
  }, [team, vacations]);

  // Prevenir scroll cuando hay modales abiertos
  useEffect(() => {
    if (showVacationModal || editingMember) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [showVacationModal, editingMember]);

  const addMember = (m: Omit<TeamMember, 'id' | 'avatar'>) => {
    const newMember: TeamMember = {
      ...m,
      id: Math.random().toString(36).substr(2, 9),
      avatar: `https://picsum.photos/seed/${m.name}/100`
    };
    setTeam([...team, newMember]);
  };

  const updateBackup = (memberId: string, backupId: string) => {
    setTeam(team.map(m => m.id === memberId ? { ...m, backupId } : m));
  };

  const openEditModal = (member: TeamMember) => {
    setEditingMember(member);
    setEditStart(member.contractStart || '');
    setEditEnd(member.contractEnd || '');
  };

  const handleSaveContractDates = () => {
    if (editingMember && editStart && editEnd) {
      if (editStart >= editEnd) {
        alert("La fecha de inicio debe ser anterior a la de fin.");
        return; 
      }
      setTeam(team.map(m => m.id === editingMember.id ? { ...m, contractStart: editStart, contractEnd: editEnd } : m));
      setEditingMember(null);
    }
  };

  const handleAddVacation = () => {
    if (selectedMemberId && startDate && endDate) {
      if (startDate >= endDate) {
        alert("La fecha de inicio debe ser anterior a la de fin.");
        return;
      }
      const newVacation: Vacation = {
        id: Date.now().toString(),
        memberId: selectedMemberId,
        startDate,
        endDate,
        status: 'planned'
      };
      setVacations([...vacations, newVacation]);
      setShowVacationModal(false);
      setSelectedMemberId('');
      setStartDate('');
      setEndDate('');
    }
  };

  const handleAnalyze = async () => {
    if (team.length === 0) return;
    setIsAnalyzing(true);
    const result = await analyzeCoverage({ team, vacations });
    setReport(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col relative">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="w-full px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 p-2 rounded-lg text-white">
                <CalendarIcon />
              </div>
              <h1 className="text-xl font-bold text-slate-800">Gestor de vacaciones</h1>
            </div>
            
            <nav className="flex items-center gap-1">
              <button 
                onClick={() => setActiveTab('timeline')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'timeline' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                Línea de Tiempo
              </button>
              <button 
                onClick={() => setActiveTab('team')}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${activeTab === 'team' ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                Equipo
              </button>
            </nav>
          </div>
          
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowVacationModal(true)}
              className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-medium text-sm hover:bg-emerald-700 transition-colors shadow-sm"
            >
              + Nueva Vacación
            </button>
            <button 
              onClick={handleAnalyze}
              disabled={isAnalyzing || team.length === 0}
              className="flex items-center gap-2 bg-purple-50 text-purple-700 px-4 py-2 rounded-lg font-medium text-sm hover:bg-purple-100 transition-colors border border-purple-200 disabled:opacity-50"
            >
              {isAnalyzing ? 'Analizando...' : (
                <>
                  <SparklesIcon />
                  IA Analysis
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full px-6 py-8">
        {activeTab === 'timeline' ? (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Inicio de Vista</label>
                <input 
                  type="date" 
                  value={viewStart} 
                  onChange={(e) => setViewStart(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white text-slate-900 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Fin de Vista</label>
                <input 
                  type="date" 
                  value={viewEnd} 
                  onChange={(e) => setViewEnd(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white text-slate-900 focus:ring-1 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <GanttChart 
              team={team} 
              vacations={vacations} 
              viewStart={viewStart} 
              viewEnd={viewEnd} 
              onEditMember={openEditModal}
            />
          </div>
        ) : (
          <div className="w-full">
            <TeamPanel team={team} onAddMember={addMember} onUpdateBackup={updateBackup} />
          </div>
        )}
      </main>

      <footer className="py-8 border-t border-slate-200 mt-auto">
        <div className="w-full px-6 text-center text-slate-400 text-xs font-medium">
          &copy; 2025 Gestor de vacaciones. Gestión de equipo inteligente.
        </div>
      </footer>

      {/* MODALES AL FINAL DEL DOM - Asegura que estén siempre encima */}
      
      {/* MODAL: NUEVA VACACIÓN */}
      {showVacationModal && (
        <div className="fixed inset-0 z-[99998] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowVacationModal(false)} />
          <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h2 className="text-xl font-bold text-slate-800">Programar Vacaciones</h2>
              <button onClick={() => setShowVacationModal(false)} className="text-slate-400 hover:text-slate-600 text-2xl">&times;</button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Miembro del Equipo</label>
                <select 
                  className="w-full p-3 bg-slate-50 text-slate-900 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  value={selectedMemberId}
                  onChange={e => setSelectedMemberId(e.target.value)}
                >
                  <option value="">Seleccionar miembro...</option>
                  {team.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Inicio</label>
                  <input 
                    type="date" 
                    className="w-full p-3 bg-slate-50 text-slate-900 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none font-medium"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Fin</label>
                  <input 
                    type="date" 
                    className="w-full p-3 bg-slate-50 text-slate-900 rounded-xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none font-medium"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                  />
                </div>
              </div>
              <button 
                onClick={handleAddVacation}
                disabled={!selectedMemberId || !startDate || !endDate}
                className="w-full bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 mt-4 shadow-xl shadow-emerald-100"
              >
                Confirmar Vacación
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR PERIODO (GLOBAL) */}
      {editingMember && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md" onClick={() => setEditingMember(null)} />
          <div className="relative bg-white rounded-[32px] shadow-[0_30px_70px_rgba(0,0,0,0.5)] w-full max-w-sm overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Editar Periodo</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">{editingMember.name}</p>
              </div>
              <button onClick={() => setEditingMember(null)} className="text-slate-300 hover:text-slate-500 text-3xl transition-colors">&times;</button>
            </div>
            <div className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Fecha de Inicio</label>
                <input 
                  type="date" 
                  className="w-full p-4 bg-slate-50 text-slate-900 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none font-bold transition-all"
                  value={editStart}
                  onChange={e => setEditStart(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Fecha de Fin</label>
                <input 
                  type="date" 
                  className="w-full p-4 bg-slate-50 text-slate-900 rounded-2xl border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none font-bold transition-all"
                  value={editEnd}
                  onChange={e => setEditEnd(e.target.value)}
                />
              </div>
              <div className="flex gap-4 pt-2">
                <button 
                  onClick={handleSaveContractDates}
                  className="flex-1 bg-emerald-600 text-white py-4 rounded-2xl font-bold hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 active:scale-95"
                >
                  Guardar
                </button>
                <button 
                  onClick={() => setEditingMember(null)}
                  className="px-6 bg-slate-100 text-slate-500 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
