import type { SeverityLevel } from './disaster';


export interface VerifiedVillage {

  village_id: string;

  village_name: string;

  approved_report_id: string;

  verification_status: 'approved';

  verified_by: string;

  verified_at: string;

  pending_update: boolean;

  severity: SeverityLevel;

  severity_score: number;

}


export interface BlockedVillage {

  village_id: string;

  village_name: string;

  reason: string;

  mismatched_fields?: string[];

}


export interface VillageVerificationData {

  disaster_id: string;

  disaster_name: string;

  disaster_status: string | null;

  total_villages: number;

  verified_count: number;

  blocked_count: number;

  pending_update_count: number;

  all_ground_reports_verified: boolean;

  verified_villages: VerifiedVillage[];

  blocked_villages: BlockedVillage[];

  verification_only: true;

  allocation_readiness_checked: false;

}


export interface VillageVerificationResponse {

  status: 'success';

  data: VillageVerificationData;

}