
import React, { useState, useMemo, useRef } from 'react';
import { initialProgramData } from './mockData';
import { ProgramState, Status, Project, Deliverable, Risk, ChangeRequest } from './types';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';
import * as XLSX from 'xlsx';

// --- Assets: GDM Logo SVG Component (Vertical Layout) ---

const GDMLogo: React.FC<{ className?: string; color?: string }> = ({ className = "h-12", color = "#002d41" }) => (
  <svg viewBox="0 0 100 120" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
    <g transform="translate(50, 40) scale(0.8)">
      <path d="M-2 25V35" stroke={color} strokeWidth="3" strokeLinecap="round"/>
      <path d="M-25 45C-10 40 10 40 25 45" stroke={color} strokeWidth="2" strokeLinecap="round"/>
      {[0, 72, 144, 216, 288].map((angle, i) => (
        <g key={i} transform={`rotate(${angle}) translate(0, -15)`}>
          <path 
            d="M0 0C-8 -8 -12 -18 0 -22C12 -18 8 -8 0 0Z" 
            stroke={color} 
            strokeWidth="2.5" 
            strokeLinejoin="round"
          />
          <circle cx="0" cy="-14" r="2" fill={color} />
        </g>
      ))}
    </g>
    <text x="50" y="105" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" fill={color} letterSpacing="-1">GDM</text>
    <text x="82" y="105" fontFamily="Arial, sans-serif" fontWeight="bold" fontSize="4" fill={color}>®</text>
  </svg>
);

// --- Helper Functions ---

const parseDate = (dateStr: string) => new Date(dateStr);

const getProgramTimeline = (projects: Project[]) => {
  if (!projects || projects.length === 0) return { minDate: new Date(), maxDate: new Date() };
  const dates = projects.flatMap(p => [parseDate(p.startDate), parseDate(p.endDate)]);
  const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
  const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));
  minDate.setMonth(minDate.getMonth() - 1);
  maxDate.setMonth(maxDate.getMonth() + 1);
  return { minDate, maxDate };
};

const getRelativePosition = (date: Date, min: Date, max: Date) => {
  const total = max.getTime() - min.getTime();
  const current = date.getTime() - min.getTime();
  return (current / total) * 100;
};

const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(val);
};

// --- UI Components ---

const JiraStatusLozenge: React.FC<{ status: Status | string }> = ({ status }) => {
  const config: Record<string, { dot: string; label: string }> = {
    GREEN: { dot: 'bg-[#22c55e]', label: 'ON TRACK' },
    YELLOW: { dot: 'bg-[#f59e0b]', label: 'ATTENTION' },
    RED: { dot: 'bg-[#ef4444]', label: 'CRITICAL' },
    IN_PROGRESS: { dot: 'bg-[#3b82f6]', label: 'IN PROGRESS' },
    DONE: { dot: 'bg-[#22c55e]', label: 'DONE' },
    TO_DO: { dot: 'bg-[#94a3b8]', label: 'TO DO' },
    HIGH: { dot: 'bg-[#ef4444]', label: 'HIGH' },
    MEDIUM: { dot: 'bg-[#f59e0b]', label: 'MEDIUM' },
    LOW: { dot: 'bg-[#22c55e]', label: 'LOW' },
    APPROVED: { dot: 'bg-[#22c55e]', label: 'APPROVED' },
    OPEN: { dot: 'bg-[#f59e0b]', label: 'OPEN' }
  };
  const current = config[status] || config.TO_DO;
  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#dfe1e6] rounded-full bg-white shadow-sm min-w-[105px]">
      <div className={`w-2 h-2 rounded-full ${current.dot}`} />
      <span className="text-[10px] font-bold text-[#42526e] uppercase tracking-wide">{current.label}</span>
    </div>
  );
};

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-white border border-[#dfe1e6] rounded-sm p-4 hover:bg-[#f4f5f7] transition-colors ${className}`}>
    {children}
  </div>
);

const SectionHeader: React.FC<{ title: string; subtitle?: string; status?: Status }> = ({ title, subtitle, status }) => (
  <div className="mb-4">
    <div className="flex items-center gap-3 mb-1">
      <h2 className="text-xl font-medium text-[#172b4d]">{title}</h2>
      {status && (
        <div className="flex items-center gap-2 px-2.5 py-1 bg-white border border-[#dfe1e6] rounded-full shadow-sm">
          <div className={`w-3 h-3 rounded-full animate-pulse ${
            status === 'GREEN' ? 'bg-[#00875a] shadow-[0_0_8px_#00875a]' : 
            status === 'YELLOW' ? 'bg-[#ff991f] shadow-[0_0_8px_#ff991f]' : 
            'bg-[#de350b] shadow-[0_0_8px_#de350b]'
          }`} />
          <span className="text-[10px] font-bold text-[#42526e] uppercase tracking-widest">
            {status === 'GREEN' ? 'On Track' : status === 'YELLOW' ? 'Attention' : 'Delayed'}
          </span>
        </div>
      )}
    </div>
    {subtitle && <p className="text-sm text-[#5e6c84]">{subtitle}</p>}
  </div>
);

// --- Component Blocks ---

const FinancialKPIs: React.FC<{ financials: ProgramState['financials']; delayedPerc: number; progressPerc: number }> = ({ financials, delayedPerc, progressPerc }) => {
  const isVariationCritical = financials.variation > 0;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
      <Card>
        <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-3 tracking-wide">% PROGRESSO DO PROGRAMA</h3>
        <div className="flex items-end justify-between">
          <span className="text-2xl font-semibold text-[#172b4d]">{Math.round(progressPerc)}%</span>
          <div className="w-full max-w-[60px] h-1.5 bg-[#f4f5f7] rounded-full overflow-hidden mb-1">
            <div className="h-full bg-[#0052cc]" style={{ width: `${progressPerc}%` }} />
          </div>
        </div>
      </Card>
      <Card>
        <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-3 tracking-wide">% PROJETOS ATRASADOS</h3>
        <div className="flex items-end justify-between">
          <span className="text-2xl font-semibold text-[#172b4d]">{Math.round(delayedPerc)}%</span>
          <div className={`w-3 h-3 rounded-full ${delayedPerc > 15 ? 'bg-red-500' : 'bg-green-500'}`} />
        </div>
      </Card>
      <Card>
        <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-3 tracking-wide">PLANEJADO</h3>
        <span className="text-lg font-semibold text-[#42526e]">{formatCurrency(financials.planned)}</span>
      </Card>
      <Card>
        <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-3 tracking-wide">REALIZADO</h3>
        <span className="text-lg font-semibold text-[#0747a6]">{formatCurrency(financials.actual)}</span>
      </Card>
      <Card>
        <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-3 tracking-wide">VARIAÇÃO (CV)</h3>
        <div className="flex items-center justify-between">
          <span className={`text-2xl font-bold ${isVariationCritical ? 'text-[#bf2600]' : 'text-[#006644]'}`}>
            {financials.variation > 0 ? '+' : ''}{financials.variation}%
          </span>
          <div className="flex items-center">
            <div className={`w-4 h-4 rounded-full ${isVariationCritical ? 'bg-[#de350b]' : 'bg-[#00875a]'} shadow-sm`} />
          </div>
        </div>
      </Card>
    </div>
  );
};

const JiraTable: React.FC<{ state: ProgramState }> = ({ state }) => {
  const { projects, changeRequests, risks } = state;
  return (
    <div className="bg-white border border-[#dfe1e6] rounded-sm overflow-hidden shadow-sm">
      <table className="w-full text-left border-collapse table-fixed">
        <thead>
          <tr className="border-b border-[#dfe1e6] bg-[#f4f5f7]">
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-12 text-center">#</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-1/4">Iniciativa / Ticket</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-32">Status</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-40 text-center">% Plan x Real</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-36">Budget Aprovado</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-36">Custo Realizado</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-20 text-center">CV %</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-16 text-center">CRs</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-16 text-center">Riscos</th>
            <th className="px-4 py-3 text-[10px] font-bold text-[#6b778c] uppercase w-20 text-right">Prog.</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#dfe1e6]">
          {projects.map((p, idx) => {
            const approvedCRs = changeRequests.filter(cr => cr.projectId === p.id && cr.status === 'APPROVED').length;
            const projectRisks = risks.filter(r => r.projectId === p.id).length;
            const financialVariation = p.plannedBudget > 0 ? ((p.actualBudget - p.plannedBudget) / p.plannedBudget) * 100 : 0;
            const isProjectVariationCritical = financialVariation > 0;
            const reportDateTime = new Date().getTime();
            const startDate = new Date(p.startDate).getTime();
            const endDate = new Date(p.endDate).getTime();
            const totalDuration = endDate - startDate;
            const elapsed = reportDateTime - startDate;
            const plannedProgress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100));
            const scheduleVariance = p.progress - plannedProgress;
            const schedVarStatus: Status = scheduleVariance < -15 ? 'RED' : scheduleVariance < -5 ? 'YELLOW' : 'GREEN';
            return (
              <tr key={p.id} className="hover:bg-[#f4f5f7] transition-colors group">
                <td className="px-4 py-3 text-xs text-[#5e6c84] text-center">{idx + 1}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-col truncate">
                    <span className="text-[11px] font-medium text-[#0052cc] hover:underline cursor-pointer">IPB-{p.id.replace('P','')}</span>
                    <span className="text-sm font-medium text-[#172b4d] truncate" title={p.name}>{p.name}</span>
                  </div>
                </td>
                <td className="px-4 py-3"><JiraStatusLozenge status={p.status} /></td>
                <td className="px-4 py-3 text-center">
                  <div className="flex flex-col items-center justify-center">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold text-[#6b778c]">P: {Math.round(plannedProgress)}%</span>
                      <span className="text-[10px] font-bold text-[#172b4d]">R: {Math.round(p.progress)}%</span>
                      <div className={`w-2 h-2 rounded-full ${schedVarStatus === 'RED' ? 'bg-red-500' : schedVarStatus === 'YELLOW' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#42526e] font-medium truncate">{formatCurrency(p.plannedBudget)}</td>
                <td className="px-4 py-3 text-xs text-[#42526e] font-medium truncate">{formatCurrency(p.actualBudget)}</td>
                <td className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <span className={`text-xs font-bold ${isProjectVariationCritical ? 'text-[#bf2600]' : 'text-[#006644]'}`}>
                      {financialVariation > 0 ? '+' : ''}{financialVariation.toFixed(0)}%
                    </span>
                    <div className={`w-1.5 h-1.5 rounded-full ${isProjectVariationCritical ? 'bg-[#de350b]' : 'bg-[#00875a]'}`} />
                  </div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${approvedCRs > 0 ? 'bg-[#e3fcef] text-[#006644]' : 'bg-[#f4f5f7] text-[#42526e]'}`}>{approvedCRs}</span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${projectRisks > 0 ? 'bg-[#fff0b3] text-[#172b4d]' : 'bg-[#f4f5f7] text-[#42526e]'}`}>{projectRisks}</span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`text-xs font-bold ${p.progress === 100 ? 'text-green-600' : 'text-[#5e6c84]'}`}>{p.progress}%</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const JiraTimeline: React.FC<{ projects: Project[] }> = ({ projects }) => {
  const { minDate, maxDate } = useMemo(() => getProgramTimeline(projects), [projects]);
  const months = useMemo(() => {
    const m = [];
    let curr = new Date(minDate);
    while (curr <= maxDate) {
      m.push(new Date(curr));
      curr.setMonth(curr.getMonth() + 1);
    }
    return m;
  }, [minDate, maxDate]);
  const today = new Date();
  const todayPos = useMemo(() => getRelativePosition(today, minDate, maxDate), [today, minDate, maxDate]);
  const actualDates = projects.flatMap(p => [parseDate(p.startDate), parseDate(p.endDate)]);
  const programStart = new Date(Math.min(...actualDates.map(d => d.getTime())));
  const programEnd = new Date(Math.max(...actualDates.map(d => d.getTime())));
  const progStartPos = getRelativePosition(programStart, minDate, maxDate);
  const progEndPos = getRelativePosition(programEnd, minDate, maxDate);
  const avgProgress = projects.length > 0 ? projects.reduce((acc, p) => acc + p.progress, 0) / projects.length : 0;

  return (
    <div className="bg-white border border-[#dfe1e6] rounded-sm overflow-hidden flex flex-col h-[450px] relative">
      <div className="flex border-b border-[#dfe1e6] bg-[#f4f5f7] h-10 shrink-0">
        <div className="w-64 border-r border-[#dfe1e6] flex items-center px-4 text-[11px] font-bold text-[#6b778c] uppercase">Timeline de Execução</div>
        <div className="flex-1 relative flex overflow-hidden">
           {months.map((m, i) => (
            <div key={i} className="absolute h-full border-l border-[#dfe1e6] flex items-center pl-2 text-[9px] font-bold text-[#6b778c]" style={{ left: `${getRelativePosition(m, minDate, maxDate)}%` }}>
              {m.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' })}
            </div>
          ))}
          {todayPos >= 0 && todayPos <= 100 && (
            <div className="absolute top-0 z-50 pointer-events-none flex flex-col items-center h-full" style={{ left: `${todayPos}%`, transform: 'translateX(-50%)' }}>
              <div className="bg-[#0052cc] text-white text-[8px] font-black px-2 py-0.5 rounded-b-sm shadow-md uppercase tracking-tight flex items-center gap-1">
                <span className="text-[6px]">▼</span> TODAY
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto relative">
        {todayPos >= 0 && todayPos <= 100 && (
          <div className="absolute top-0 bottom-0 z-40 pointer-events-none border-l-2 border-dashed border-[#0052cc] shadow-[0_0_15px_rgba(0,82,204,0.15)]" style={{ left: `calc(16rem + ((100% - 16rem) * ${todayPos / 100}))` }} />
        )}
        <div className="flex border-b border-[#dfe1e6] bg-[#ebf2ff] h-14 items-center group relative z-10">
          <div className="w-64 border-r border-[#dfe1e6] px-4 truncate flex flex-col justify-center">
            <span className="text-[10px] font-black text-[#0052cc] uppercase tracking-widest">Execução Global</span>
            <span className="text-[11px] font-bold text-[#172b4d]">PROGRAMA GDM PORTFOLIO</span>
          </div>
          <div className="flex-1 relative h-full flex items-center">
            {months.map((m, i) => (<div key={`grid-prog-${i}`} className="absolute h-full border-l border-[#dfe1e6]/30" style={{ left: `${getRelativePosition(m, minDate, maxDate)}%` }} />))}
            <div className="absolute h-6 rounded-sm shadow-md bg-gradient-to-r from-[#0052cc] to-[#0747a6] flex items-center overflow-hidden border border-[#0052cc]" style={{ left: `${progStartPos}%`, width: `${progEndPos - progStartPos}%` }}>
              <div className="h-full bg-white/20" style={{ width: `${avgProgress}%` }} />
              <span className="absolute left-3 text-[9px] font-black text-white uppercase drop-shadow-md">Progresso Médio: {Math.round(avgProgress)}%</span>
            </div>
          </div>
        </div>
        {projects.map(p => {
          const start = getRelativePosition(parseDate(p.startDate), minDate, maxDate);
          const end = getRelativePosition(parseDate(p.endDate), minDate, maxDate);
          return (
            <div key={p.id} className="flex border-b border-[#f4f5f7] h-12 items-center group hover:bg-[#fafbfc] transition-colors">
              <div className="w-64 border-r border-[#dfe1e6] px-4 truncate text-[11px] font-medium text-[#42526e]">{p.name}</div>
              <div className="flex-1 relative h-full flex items-center">
                {months.map((m, i) => (<div key={`grid-${p.id}-${i}`} className="absolute h-full border-l border-[#dfe1e6]/20" style={{ left: `${getRelativePosition(m, minDate, maxDate)}%` }} />))}
                <div className={`absolute h-4 rounded-full shadow-sm ${p.status === 'GREEN' ? 'bg-[#00875a]' : p.status === 'YELLOW' ? 'bg-[#ff991f]' : 'bg-[#de350b]'}`} style={{ left: `${start}%`, width: `${end - start}%` }}>
                  <div className="absolute top-0 left-0 h-full bg-black/15 rounded-full" style={{ width: `${p.progress}%` }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DeliverablesGrid: React.FC<{ last: Deliverable[], next: Deliverable[] }> = ({ last, next }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
    <Card>
      <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-4 tracking-wide">Principais Entregas Realizadas</h3>
      <div className="space-y-2">
        {last.map(d => (
          <div key={d.id} className="flex items-center gap-3 p-2 bg-[#fafbfc] border border-[#ebecf0] rounded-sm group hover:border-[#dfe1e6]">
            <div className={`w-2 h-2 rounded-full shrink-0 ${d.critical ? 'bg-[#de350b]' : 'bg-[#00875a]'}`} />
            <div className="flex-1">
              <p className="text-sm font-medium text-[#172b4d]">{d.description}</p>
              <p className="text-[10px] text-[#6b778c] font-bold">{d.date}</p>
            </div>
            {d.critical && <span className="text-[9px] font-black text-[#de350b] uppercase tracking-tighter">Crítico</span>}
          </div>
        ))}
      </div>
    </Card>
    <Card>
      <h3 className="text-[11px] font-bold text-[#6b778c] uppercase mb-4 tracking-wide">Próximas Entregas Relevantes</h3>
      <div className="space-y-2">
        {next.map(d => (
          <div key={d.id} className="flex items-center gap-3 p-2 bg-[#fafbfc] border border-[#ebecf0] rounded-sm group hover:border-[#dfe1e6]">
            <div className={`w-2 h-2 rounded-full shrink-0 ${d.critical ? 'bg-[#de350b]' : 'bg-[#0052cc]'}`} />
            <div className="flex-1">
              <p className="text-sm font-medium text-[#172b4d]">{d.description}</p>
              <p className="text-[10px] text-[#6b778c] font-bold">{d.date}</p>
            </div>
            {d.critical && <span className="text-[9px] font-black text-[#de350b] uppercase tracking-tighter">Crítico</span>}
          </div>
        ))}
      </div>
    </Card>
  </div>
);

// --- Main Application ---

const AppElement: React.FC = () => {
  const [data, setData] = useState<ProgramState>(initialProgramData);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const delayedPerc = useMemo(() => (data.projects.filter(p => p.delayed).length / (data.projects.length || 1)) * 100, [data.projects]);
  const progressPerc = useMemo(() => {
    if (data.projects.length === 0) return 0;
    const total = data.projects.reduce((acc, p) => acc + p.progress, 0);
    return total / data.projects.length;
  }, [data.projects]);

  const handleExportPDF = () => {
    window.print();
  };

  const handleExportExcel = () => {
    const wb = XLSX.utils.book_new();

    // Sheet: Sumário
    const summaryData = [{
      "Data do Relatório": data.reportDate,
      "Ciclo": data.cycle,
      "Status Geral": data.overallStatus,
      "Budget Planejado": data.financials.planned,
      "Custo Real": data.financials.actual,
      "Variação %": data.financials.variation
    }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryData), "Resumo");

    // Sheet: Projetos
    const projectsData = data.projects.map(p => ({
      ID: p.id,
      Nome: p.name,
      Gerente: p.manager,
      Progresso: p.progress,
      Status: p.status,
      Atrasado: p.delayed ? "SIM" : "NÃO",
      Inicio: p.startDate,
      Termino: p.endDate,
      Budget_Planejado: p.plannedBudget,
      Budget_Real: p.actualBudget
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(projectsData), "Projetos");

    // Sheet: Riscos
    const risksData = data.risks.map(r => ({
      ID: r.id,
      ID_Projeto: r.projectId || "Geral",
      Nivel: r.level,
      Descricao: r.description,
      Categoria: r.category
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(risksData), "Riscos");

    // Sheet: Change Requests
    const crData = data.changeRequests.map(c => ({
      ID: c.id,
      ID_Projeto: c.projectId,
      Tipo: c.type,
      Status: c.status,
      Descricao: c.description
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(crData), "Change_Requests");

    // Sheet: Entregas Realizadas
    const lastDData = data.lastDeliverables.map(d => ({
      ID: d.id,
      Descricao: d.description,
      Data: d.date,
      Critico: d.critical ? "SIM" : "NÃO"
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(lastDData), "Entregas_Realizadas");

    // Sheet: Próximas Entregas
    const nextDData = data.nextDeliverables.map(d => ({
      ID: d.id,
      Descricao: d.description,
      Data: d.date,
      Critico: d.critical ? "SIM" : "NÃO"
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(nextDData), "Proximas_Entregas");

    // Sheet: Memorando
    const memoData = [{
      "Texto do Memorando": data.executiveMemorandum
    }];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(memoData), "Memorando");

    XLSX.writeFile(wb, `GDM_Status_Report_Template_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const handleImportExcel = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const ab = e.target?.result as ArrayBuffer;
          const wb = XLSX.read(ab, { type: 'array' });

          const summaryArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Resumo"]);
          const projectsArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Projetos"]);
          const risksArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Riscos"]);
          const crArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Change_Requests"]);
          const lastDArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Entregas_Realizadas"]);
          const nextDArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Proximas_Entregas"]);
          const memoArr: any[] = XLSX.utils.sheet_to_json(wb.Sheets["Memorando"]);

          if (summaryArr.length === 0) throw new Error("Aba Resumo está vazia.");

          const s = summaryArr[0];
          const newData: ProgramState = {
            ...initialProgramData,
            reportDate: s["Data do Relatório"] || data.reportDate,
            cycle: s["Ciclo"] || data.cycle,
            overallStatus: s["Status Geral"] as Status || data.overallStatus,
            financials: {
              planned: s["Budget Planejado"] || 0,
              actual: s["Custo Real"] || 0,
              variation: s["Variação %"] || 0
            },
            projects: projectsArr.map(p => ({
              id: p.ID,
              name: p.Nome,
              manager: p.Gerente,
              progress: p.Progresso,
              status: p.Status as Status,
              delayed: p.Atrasado === "SIM",
              startDate: p.Inicio,
              endDate: p.Termino,
              epicId: "E1",
              pillars: { schedule: 'GREEN', budget: 'GREEN', scope: 'GREEN', resources: 'GREEN' },
              plannedBudget: p.Budget_Planejado || 0,
              actualBudget: p.Budget_Real || 0
            })),
            risks: risksArr.map(r => ({
              id: r.ID,
              projectId: r.ID_Projeto === "Geral" ? undefined : r.ID_Projeto,
              level: r.Nivel as any,
              description: r.Descricao,
              category: r.Categoria
            })),
            changeRequests: crArr.map(c => ({
              id: c.ID,
              projectId: c.ID_Projeto,
              type: c.Tipo as any,
              status: c.Status as any,
              description: c.Descricao
            })),
            lastDeliverables: lastDArr.map(d => ({
              id: d.ID,
              description: d.Descricao,
              date: d.Data,
              critical: d.Critico === "SIM"
            })),
            nextDeliverables: nextDArr.map(d => ({
              id: d.ID,
              description: d.Descricao,
              date: d.Data,
              critical: d.Critico === "SIM"
            })),
            executiveMemorandum: memoArr[0]?.["Texto do Memorando"] || data.executiveMemorandum
          };

          setData(newData);
          alert('Dashboard atualizado via Excel com sucesso!');
        } catch (error) {
          console.error('Error importing Excel:', error);
          alert('Erro ao carregar o arquivo Excel. Verifique se as abas e nomes de colunas estão corretos conforme o template.');
        }
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex flex-col font-sans">
      <style>{`
        @media print {
          nav, .print-hidden, button {
            display: none !important;
          }
          body { background-color: white !important; }
          main { padding: 0 !important; margin: 0 !important; }
          * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        }
      `}</style>

      <nav className="bg-white border-b border-[#dfe1e6] h-20 flex items-center px-8 shrink-0 z-50 shadow-sm print-hidden">
        <div className="flex items-center gap-10 w-full max-w-[1400px] mx-auto">
          <div className="flex items-center gap-6">
            <GDMLogo className="h-14 w-auto" color="#002d41" />
            <div className="h-12 w-[1px] bg-[#dfe1e6]" />
            <div className="flex flex-col">
              <span className="text-[10px] font-black text-[#0052cc] uppercase tracking-widest leading-none">Global</span>
              <span className="text-sm font-bold text-[#172b4d] tracking-tight whitespace-nowrap">Governance Hub</span>
            </div>
          </div>
          <div className="flex gap-8 text-[13px] font-semibold text-[#42526e] h-full items-center">
            <span className="cursor-pointer border-b-2 border-[#0052cc] text-[#0052cc] h-full flex items-center pt-1 transition-colors">Executive Report</span>
            <span className="cursor-pointer hover:text-[#0052cc] transition-colors py-1">Iniciativas</span>
            <span className="cursor-pointer hover:text-[#0052cc] transition-colors py-1">Roadmap</span>
          </div>
        </div>
      </nav>

      <div className="bg-white border-b border-[#dfe1e6] px-8 py-6 flex justify-center items-center">
        <div className="w-full max-w-[1400px] flex justify-between items-center">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-bold text-[#5e6c84] uppercase tracking-[0.15em] mb-1">
              <span>Estratégia</span> <span className="text-[#dfe1e6]">/</span> <span>Portfolio TEX 2024</span>
            </div>
            <h1 className="text-2xl font-semibold text-[#172b4d]">Status Report do Programa</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right border-r border-[#dfe1e6] pr-6">
               <p className="text-[10px] font-black text-[#0052cc] uppercase tracking-[0.2em]">{data.cycle}</p>
               <p className="text-xs text-[#5e6c84] font-medium">Atualizado em: {data.reportDate}</p>
            </div>
            <div className="flex flex-col gap-2 print-hidden items-end">
              <div className="flex gap-2">
                <button 
                  onClick={triggerUpload}
                  className="bg-white border border-[#dfe1e6] hover:bg-[#f4f5f7] text-[#172b4d] px-4 py-2 rounded-sm text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center gap-2"
                  title="Carregar arquivo Excel para atualizar o report"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                  Upload Dados (Excel)
                </button>
                <button 
                  onClick={handleExportExcel}
                  className="bg-white border border-[#dfe1e6] hover:bg-[#f4f5f7] text-[#172b4d] px-4 py-2 rounded-sm text-xs font-bold transition-all shadow-sm active:scale-95 flex items-center gap-2"
                  title="Exportar template em Excel para preenchimento"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
                  Exportar Template (Excel)
                </button>
              </div>
              <button 
                onClick={handleExportPDF}
                className="bg-[#0052cc] hover:bg-[#0747a6] text-white px-5 py-2.5 rounded-sm text-sm font-bold transition-all shadow-sm active:scale-95 w-full"
              >
                Exportar PDF
              </button>
            </div>
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImportExcel} 
              accept=".xlsx, .xls" 
              className="hidden" 
            />
          </div>
        </div>
      </div>

      <main className="max-w-[1400px] w-full mx-auto px-8 py-10 flex-1">
        <div className="space-y-12">
          <section>
            <SectionHeader title="Portfolio KPIs & Financial Overview" subtitle="Consolidated Portfolio Health and Financial Performance" status={data.overallStatus} />
            <FinancialKPIs financials={data.financials} delayedPerc={delayedPerc} progressPerc={progressPerc} />
          </section>
          <section>
            <SectionHeader title="Plano de Portfólio" subtitle="Lista detalhada de iniciativas e status operacional" />
            <JiraTable state={data} />
          </section>
          <section>
            <SectionHeader title="Timeline Executiva" subtitle="Visão Gantt do cronograma de iniciativas" />
            <JiraTimeline projects={data.projects} />
          </section>
          <section>
            <SectionHeader title="Cronograma de Entregas" subtitle="Tracking critical milestones and expected deliverables" />
            <DeliverablesGrid last={data.lastDeliverables} next={data.nextDeliverables} />
          </section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <section>
              <SectionHeader title="Riscos" />
              <div className="space-y-3">
                {data.risks.map(r => (
                  <div key={r.id} className="bg-white border border-[#dfe1e6] p-3 rounded-sm flex items-start gap-4">
                    <div className={`w-1 h-full min-h-[40px] shrink-0 ${r.level === 'HIGH' ? 'bg-[#de350b]' : r.level === 'MEDIUM' ? 'bg-[#ff991f]' : 'bg-[#00875a]'}`} />
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-black text-[#6b778c] uppercase tracking-widest">{r.category}</span>
                        <JiraStatusLozenge status={r.level} />
                      </div>
                      <p className="text-sm font-medium text-[#172b4d]">{r.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <SectionHeader title="Change Requests" />
              <div className="bg-white border border-[#dfe1e6] rounded-sm overflow-hidden">
                {data.changeRequests.map(c => {
                  const project = data.projects.find(p => p.id === c.projectId);
                  return (
                    <div key={c.id} className="p-3 border-b border-[#f4f5f7] flex justify-between items-center last:border-0 hover:bg-[#fafbfc]">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[#172b4d]">{c.description}</span>
                          <span className="text-[10px] bg-[#deebff] text-[#0747a6] px-1.5 py-0.5 rounded-sm font-bold uppercase truncate max-w-[120px]" title={project?.name || 'Iniciativa não encontrada'}>{project?.name || 'N/A'}</span>
                        </div>
                        <span className="text-[10px] text-[#5e6c84] uppercase font-bold">{c.type}</span>
                      </div>
                      <JiraStatusLozenge status={c.status} />
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
          <section className="pt-6">
            <div className="bg-[#172b4d] text-[#ebecf0] p-10 rounded-sm shadow-xl border-l-8 border-[#0052cc]">
              <div className="flex justify-between items-start mb-8 border-b border-white/10 pb-6">
                <div className="flex items-center gap-6">
                   <GDMLogo className="h-12 w-auto" color="#ffffff" />
                   <h3 className="text-xs font-black uppercase tracking-[0.4em] text-white">Memorando Board Executivo</h3>
                </div>
                <span className="text-[10px] font-bold text-white/40 tracking-widest">GDM-STRAT-V1-2024</span>
              </div>
              <p className="text-base leading-relaxed text-[#dfe1e6] font-normal max-w-5xl whitespace-pre-wrap">
                {data.executiveMemorandum}
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-white border-t border-[#dfe1e6] px-8 py-12 text-center text-[#5e6c84] print-hidden">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="flex items-center gap-8 grayscale opacity-50">
            <GDMLogo className="h-10 w-auto" color="#172b4d" />
            <div className="w-[1px] h-8 bg-[#dfe1e6]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#172b4d]">Global Seeds Governance</span>
          </div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[#6b778c] border-b border-[#f4f5f7] pb-1">© GDM SEEDS GLOBAL PORTFOLIO • POWERED BY TEX PMO GOVERNANCE FRAMEWORK</p>
        </div>
      </footer>
    </div>
  );
};

export default AppElement;
