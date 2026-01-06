
export interface Vacation {
  id: string;
  memberId: string;
  startDate: string; // ISO string
  endDate: string;   // ISO string
  status: 'planned' | 'approved';
}

export interface TeamMember {
  id: string;
  name: string;
  role?: string;
  avatar: string;
  backupId?: string; // ID of another member who is the backup
  contractStart?: string; // Working period start
  contractEnd?: string;   // Working period end
}

export interface AppState {
  team: TeamMember[];
  vacations: Vacation[];
}

export interface CoverageReport {
  summary: string;
  risks: string[];
  recommendations: string[];
}
