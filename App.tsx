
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

  // Added missing state variables for vacation modal and form management
  const [showVacationModal, setShowVacationModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [viewStart, setViewStart] = useState('2025-05-01');
  const [viewEnd, setViewEnd] = useState('2025-08-01');

  // Sincronizar automáticamente la vista con las fechas del primer empleado y ajustar a 3 meses
  useEffect(() => {
    if (team.length > 0) {
      const firstMember = team[0];
      if (firstMember.contractStart) {
        const start = new Date(firstMember.contractStart);
        // Ajustar a 3 meses después
        const end = new Date(start);
        end.setMonth(end.getMonth() + 3);
        
        setViewStart(firstMember.contractStart);
        setViewEnd(end.toISOString().split('T')[0]);
      }
    }
  }, [team]);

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

  const updateContractDates = (memberId: string, start: string, end: string) => {
    setTeam(team.map(m => m.id === memberId ? { ...m, contractStart: start, contractEnd: end } : m));
  };

  const handleAddVacation = () => {
    if (selectedMember && startDate && endDate) {
      const newVacation: Vacation = {
        id: Date.now().toString(),
        memberId: selectedMember,
        startDate,
        endDate,
        status: 'planned'
      };
      setVacations([...vacations, newVacation]);
      setShowVacationModal(false);
      resetForm();
    }
  };

  const resetForm = () => {
    setSelectedMember('');
    setStartDate('');
    setEndDate('');
  };

  const handleAnalyze = async () => {
    if (team.length === 0) return;
    setIsAnalyzing(true);
    const result = await analyzeCoverage({ team, vacations });
    setReport(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-600 p-2 rounded-lg text-white">
                <CalendarIcon />
              </div>
              <h1 className="text-xl font-bold text-slate-800">VacationHub</h1>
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

      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        {activeTab === 'timeline' ? (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-end gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Inicio de Vista</label>
                <input 
                  type="date" 
                  value={viewStart} 
                  onChange={(e) => setViewStart(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white text-slate-900 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Fin de Vista</label>
                <input 
                  type="date" 
                  value={viewEnd} 
                  onChange={(e) => setViewEnd(e.target.value)}
                  className="w-full p-2 border border-slate-200 rounded-lg text-sm bg-white text-slate-900 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all"
                />
              </div>
            </div>

            {report && (
              <div className="bg-white rounded-xl shadow-sm border-l-4 border-l-purple-500 border-y border-r border-slate-200 p-6 animate-in fade-in duration-300">
                <div className="flex items-center gap-2 mb-4">
                  <SparklesIcon />
                  <h2 className="font-bold text-slate-800 text-lg">Análisis de la IA</h2>
                </div>
                <p className="text-slate-600 mb-6 text-sm leading-relaxed">{report.summary}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-xs font-bold text-rose-600 uppercase tracking-wider flex items-center gap-2 mb-3">
                      <AlertIcon /> Riesgos
                    </h3>
                    <ul className="space-y-1">
                      {report.risks.map((risk, i) => <li key={i} className="text-xs text-slate-600">• {risk}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-wider mb-3">Sugerencias</h3>
                    <ul className="space-y-1">
                      {report.recommendations.map((rec, i) => <li key={i} className="text-xs text-slate-600">• {rec}</li>)}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            <GanttChart 
              team={team} 
              vacations={vacations} 
              viewStart={viewStart} 
              viewEnd={viewEnd} 
              onUpdateContractDates={updateContractDates}
            />
          </div>
        ) : (
          <div className="max-w-5xl mx-auto">
            <TeamPanel team={team} onAddMember={addMember} onUpdateBackup={updateBackup} />
          </div>
        )}
      </main>

      {showVacationModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-800">Programar Vacaciones</h2>
              <button onClick={() => setShowVacationModal(false)} className="text-slate-400 hover:text-slate-600 text-2xl">&times;</button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Miembro del Equipo</label>
                <select 
                  className="w-full p-2.5 bg-white text-slate-900 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={selectedMember}
                  onChange={e => setSelectedMember(e.target.value)}
                >
                  <option value="">Seleccionar miembro...</option>
                  {team.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Inicio de Vacaciones</label>
                  <input 
                    type="date" 
                    className="w-full p-2.5 bg-white text-slate-900 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Fin de Vacaciones</label>
                  <input 
                    type="date" 
                    className="w-full p-2.5 bg-white text-slate-900 rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                  />
                </div>
              </div>
              <button 
                onClick={handleAddVacation}
                disabled={!selectedMember || !startDate || !endDate}
                className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50 mt-4 shadow-lg shadow-emerald-100"
              >
                Confirmar Fechas
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="py-8 border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-400 text-xs font-medium">
          &copy; 2025 VacationHub. Gestión de equipo inteligente.
        </div>
      </footer>
    </div>
  );
};

export default App;
