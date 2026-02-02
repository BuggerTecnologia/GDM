
export type Status = 'GREEN' | 'YELLOW' | 'RED';

export interface HealthPillars {
  schedule: Status;
  budget: Status;
  scope: Status;
  resources: Status;
}

export interface Project {
  id: string;
  name: string;
  manager: string;
  progress: number;
  status: Status;
  delayed: boolean;
  startDate: string;
  endDate: string;
  epicId: string;
  pillars: HealthPillars;
  plannedBudget: number;
  actualBudget: number;
}

export interface Deliverable {
  id: string;
  description: string;
  date: string;
  critical: boolean;
}

export interface Epic {
  id: string;
  name: string;
  status: Status;
  delayedSubInitiatives: number;
  totalSubInitiatives: number;
}

export interface Risk {
  id: string;
  projectId?: string; // Link to project
  level: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  category: string;
}

export interface Financials {
  planned: number;
  actual: number;
  variation: number;
}

export interface ChangeRequest {
  id: string;
  projectId: string;
  type: 'COST' | 'TIME' | 'SCOPE';
  status: 'OPEN' | 'APPROVED';
  description: string;
}

export interface ProgramState {
  reportDate: string;
  cycle: string;
  overallStatus: Status;
  projects: Project[];
  epics: Epic[];
  risks: Risk[];
  financials: Financials;
  changeRequests: ChangeRequest[];
  lastDeliverables: Deliverable[];
  nextDeliverables: Deliverable[];
  executiveMemorandum: string;
}
