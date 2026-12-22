export type GroundReportStatus =
  | 'pending'
  | 'approved'
  | 'rejected';

export type GroundReportDecision =
  | 'approved'
  | 'rejected';

export interface GroundReport {
  id: string;
  disaster_id: string;
  village_id: string;

  affected_population: number;
  injured_people: number;
  infrastructure_damage: number;
  hazard_intensity: number;

  description: string | null;

  submitted_by: string;
  submitted_at: string;

  status: GroundReportStatus;

  verified_by: string | null;
  verified_at: string | null;
  verification_notes: string | null;
}

export interface GroundReportInput {
  village_id: string;

  affected_population: number;
  injured_people: number;
  infrastructure_damage: number;
  hazard_intensity: number;

  description?: string;
}

export interface GroundReportListResponse {
  status: 'success';
  disaster_id: string;
  total_reports: number;
  ground_reports: GroundReport[];
}

export interface GroundReportSubmitResponse {
  status: 'success';
  message: string;
  verification_status: GroundReportStatus;
  data: GroundReport;
}

export interface GroundReportVerificationInput {
  decision: GroundReportDecision;
  notes?: string;
}

export interface GroundReportVerificationResponse {
  status: 'success';
  decision: GroundReportDecision;
  village_updated: boolean;
  severity_score?: number | null;
  severity?: string | null;
  report: GroundReport;
  village?: unknown;
}