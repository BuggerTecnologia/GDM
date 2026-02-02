
import { ProgramState } from './types';

const now = new Date();
const formatDate = (date: Date) => date.toISOString().split('T')[0];

const dateAt = (months: number, days: number = 0) => {
  const d = new Date(now);
  d.setMonth(now.getMonth() + months);
  d.setDate(now.getDate() + days);
  return formatDate(d);
};

export const initialProgramData: ProgramState = {
  reportDate: now.toLocaleDateString('pt-BR'),
  cycle: now.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
  overallStatus: 'YELLOW',
  projects: [
    { 
      id: 'P1', name: 'Migração ERP Cloud', manager: 'Ana Silveira', progress: 65, status: 'GREEN', delayed: false, 
      startDate: dateAt(-4), endDate: dateAt(1), epicId: 'E1',
      pillars: { schedule: 'GREEN', budget: 'GREEN', scope: 'GREEN', resources: 'YELLOW' },
      plannedBudget: 4500000, actualBudget: 4400000
    },
    { 
      id: 'P2', name: 'Módulo BI Global', manager: 'Carlos Mello', progress: 40, status: 'YELLOW', delayed: true, 
      startDate: dateAt(-2), endDate: dateAt(4), epicId: 'E1',
      pillars: { schedule: 'RED', budget: 'YELLOW', scope: 'GREEN', resources: 'RED' },
      plannedBudget: 2000000, actualBudget: 2150000
    },
    { 
      id: 'P3', name: 'App Vendas Field', manager: 'Juliana Costa', progress: 90, status: 'GREEN', delayed: false, 
      startDate: dateAt(-6), endDate: dateAt(0), epicId: 'E2',
      pillars: { schedule: 'GREEN', budget: 'GREEN', scope: 'GREEN', resources: 'GREEN' },
      plannedBudget: 1500000, actualBudget: 1450000
    },
    { 
      id: 'P4', name: 'Upgrade Infra Datacenter', manager: 'Ricardo Luz', progress: 25, status: 'RED', delayed: true, 
      startDate: dateAt(-1), endDate: dateAt(7), epicId: 'E3',
      pillars: { schedule: 'RED', budget: 'RED', scope: 'YELLOW', resources: 'YELLOW' },
      plannedBudget: 3500000, actualBudget: 4200000
    },
    { 
      id: 'P5', name: 'Gestão Genética V2', manager: 'Marcos Paulo', progress: 10, status: 'GREEN', delayed: false, 
      startDate: dateAt(0), endDate: dateAt(9), epicId: 'E2',
      pillars: { schedule: 'GREEN', budget: 'GREEN', scope: 'GREEN', resources: 'GREEN' },
      plannedBudget: 1000000, actualBudget: 1000000
    },
  ],
  epics: [
    { id: 'E1', name: 'Modernização de Sistemas', status: 'YELLOW', delayedSubInitiatives: 1, totalSubInitiatives: 2 },
    { id: 'E2', name: 'Digitalização Comercial', status: 'GREEN', delayedSubInitiatives: 0, totalSubInitiatives: 2 },
    { id: 'E3', name: 'Excelência em Infraestrutura', status: 'RED', delayedSubInitiatives: 1, totalSubInitiatives: 1 },
  ],
  risks: [
    { id: 'R1', projectId: 'P1', level: 'HIGH', description: 'Falta de mão de obra especializada ERP', category: 'Recursos' },
    { id: 'R2', projectId: 'P4', level: 'HIGH', description: 'Atraso na entrega de servidores físicos', category: 'Hardware' },
    { id: 'R3', projectId: 'P2', level: 'MEDIUM', description: 'Instabilidade na integração API Vendas', category: 'Técnico' },
    { id: 'R4', projectId: 'P3', level: 'LOW', description: 'Resistência cultural à nova plataforma', category: 'Pessoas' },
  ],
  financials: {
    planned: 12500000,
    actual: 13200000,
    variation: 5.6,
  },
  changeRequests: [
    { id: 'CR1', projectId: 'P1', type: 'SCOPE', status: 'APPROVED', description: 'Módulo fiscal adicional' },
    { id: 'CR2', projectId: 'P4', type: 'COST', status: 'OPEN', description: 'Servidores redundantes' },
    { id: 'CR3', projectId: 'P4', type: 'TIME', status: 'OPEN', description: 'Extensão prazo infra' },
  ],
  lastDeliverables: [
    { id: 'L1', description: 'Kickoff Módulo BI Concluído', date: '05/05/2024', critical: true },
    { id: 'L2', description: 'Protótipo App Vendas Aprovado', date: '02/05/2024', critical: false },
    { id: 'L3', description: 'Provisionamento Nuvem ERP', date: '28/04/2024', critical: true }
  ],
  nextDeliverables: [
    { id: 'N1', description: 'Go-live piloto App Vendas (Sul)', date: '20/05/2024', critical: true },
    { id: 'N2', description: 'Mapeamento Processos Genética', date: '25/05/2024', critical: false },
    { id: 'N3', description: 'Aprovação Orçamentária Revisada', date: '01/06/2024', critical: true }
  ],
  executiveMemorandum: `Prezados Membros do Comitê Executivo,

O portfólio atual da GDM, composto por cinco projetos estratégicos, apresenta uma execução financeira com desvio de +5,6% em relação ao orçamento planejado (BAC). Embora o cronograma global mantenha a estabilidade operacional, a variação orçamentária acima do limite de tolerância exige uma supervisão rigorosa sobre a alocação de recursos e o controle de custos diretos para evitar a erosão das margens projetadas.

No que tange à exposição a incertezas, monitoramos dois riscos de alta criticidade que permanecem sem planos de mitigação integralmente executados, elevando a vulnerabilidade das entregas prioritárias. Adicionalmente, existem duas Solicitações de Mudança (CRs) abertas que aguardam deliberação; a postergação dessas decisões impacta diretamente a previsibilidade do portfólio e contribui para a pressão inflacionária observada nos custos.

Para a próxima sessão deste Comitê, recomendamos a priorização da aprovação ou veto das CRs pendentes e a apresentação formal dos planos de contingência para os riscos críticos. É imperativo que as lideranças de projeto reavaliem o *forecast* financeiro para o próximo trimestre, visando reenquadrar o desvio orçamentário à meta de governança e assegurar a eficiência na execução do capital da companhia.`
};
