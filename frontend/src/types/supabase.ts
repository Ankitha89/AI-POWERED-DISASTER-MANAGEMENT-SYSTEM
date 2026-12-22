export type DatabaseSeverity =
  | 'low'
  | 'medium'
  | 'high'
  | 'critical';

export interface SupabaseDisaster {
  id: string;
  name: string;
  disaster_type: string;
  description: string | null;
  severity: DatabaseSeverity;
  location: string;
  status: string | null;
  created_by: string | null;
  created_at: string | null;
}

export interface SupabaseVillage {
  id: string;
  disaster_id: string | null;
  village_name: string;
  district: string | null;
  population: number | null;
  affected_population: number | null;
  injured_people: number | null;
  infrastructure_damage: number | null;
  hazard_intensity: number | null;
  severity: DatabaseSeverity | null;
  approved_report_id: string | null;
  row_version: number;
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
}

export interface SupabaseReliefCentre {
  id: string;
  centre_name: string;
  location: string;
  capacity: number | null;
  current_occupancy: number | null;
  contact_number: string | null;
  status: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string | null;
}

export interface SupabaseRoad {
  id: string;
  road_name: string;
  village_id: string | null;
  relief_centre_id: string | null;
  accessibility: 'open' | 'restricted' | 'blocked' | null;
  distance_km: number | null;
  alternative_route: string | null;
  created_at: string | null;
}

export interface SupabaseInventory {
  id: string;
  relief_centre_id: string | null;
  resource_name: string;
  quantity: number | null;
  unit: string;
  updated_at: string | null;
}

export interface SupabaseDisasterData {
  disasters: SupabaseDisaster[];
  affected_villages: SupabaseVillage[];
  relief_centres: SupabaseReliefCentre[];
  roads: SupabaseRoad[];
  inventory: SupabaseInventory[];
}

export interface DisasterDataResponse {
  status: 'success';
  data: SupabaseDisasterData;
}