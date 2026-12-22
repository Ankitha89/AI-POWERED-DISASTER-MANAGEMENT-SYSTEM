// Monitoring cycle status returned by Flask

export type MonitoringCycleStatus =
  | 'Monitoring Completed'
  | 'Monitoring Completed With Warnings'
  | 'Monitoring Failed'
  | 'No Valid Monitoring Locations';


// Verified severity classification

export type MonitoringSeverity =
  | 'Low'
  | 'Moderate'
  | 'High'
  | 'Critical';


// River discharge forecast

export interface RiverDischargeReading {
  date: string;
  discharge_m3s: number | null;
}


// Individual village monitoring result

export interface VillageMonitoringResult {
  village_id: string;

  disaster_type: string;
  location: string;
  monitoring_time: string;

  // Automatic monitoring

  rainfall_24h: number | null;
  rainfall_risk: string | null;
  river_discharge: RiverDischargeReading[];

  // Verified ground assessment

  population_affected: number | null;
  injured_people: number | null;
  infrastructure_damage: number | null;
  hazard_intensity: number | null;

  // Monitoring information

  monitoring_type: 'Automatic' | 'Hybrid';
  monitoring_errors: string[];
  report_status: string;

  // Ground report verification

  verification_status: string;
  ground_report_verified: boolean;
  pending_update: boolean;

  approved_report_id: string | null;
  verified_by: string | null;
  verified_at: string | null;

  // Verified severity

  severity: MonitoringSeverity | null;
  severity_score: number | null;

  verification_reason: string | null;

  // Allocation safety

  eligible_for_automatic_allocation: false;
}


// Failed monitoring location

export interface FailedMonitoringLocation {
  village_id: string;
  location: string;
  reason: string;
  verification_status: string;
}


// Complete Flask monitoring response

export interface DisasterMonitoringResponse {
  status: MonitoringCycleStatus;

  disaster_id: string;
  disaster_name: string;

  monitoring_mode: string;
  monitoring_time: string;

  monitored_locations: number;

  monitoring_results: VillageMonitoringResult[];

  skipped_locations: unknown[];

  failed_locations: FailedMonitoringLocation[];

  // Ground report summary

  complete_ground_reports: number;
  verified_ground_reports: number;

  pending_ground_reports: unknown[];
  pending_update_count: number;

  all_ground_reports_verified: boolean;

  village_verification_statuses: unknown[];

  // Resource inventory information

  inventory_data: unknown;
  inventory_error: string | null;

  // Monitoring must not initiate allocation

  automatic_allocation_enabled: false;
  allocation_result: null;
}