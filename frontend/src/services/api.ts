import {
  AllocationOrder,
  CitizenReport,
  DisasterEvent,
  DonationRecord,
  FamilyRecord,
  NGOOrganization,
  ReliefCentre,
  ResourceItem,
  RoadRoute,
  UserAccount,
  Village,
  VolunteerProfile,
} from '../types/disaster';

/**
 * Flask REST API Integration Layer
 * --------------------------------
 * Set VITE_FLASK_API_URL in .env when connecting to your Python Flask + MySQL backend
 * (e.g. http://localhost:5000/api/v1). When VITE_USE_LIVE_API is not enabled, calls
 * resolve cleanly against the in-memory UI state so the frontend stays responsive and
 * ready for drop-in backend integration.
 */
const API_BASE_URL =
  import.meta.env.VITE_FLASK_API_URL || 'http://localhost:5000/api/v1';
const USE_LIVE_API = import.meta.env.VITE_USE_LIVE_API === 'true';

async function requestFlask<T>(
  endpoint: string,
  options: RequestInit = {},
  localFallback?: () => T
): Promise<T> {
  if (!USE_LIVE_API && localFallback) {
    return Promise.resolve(localFallback());
  }

  const token = window.sessionStorage.getItem('ndms_auth_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Flask API Error (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export const flaskApi = {
  config: {
    baseUrl: API_BASE_URL,
    liveMode: USE_LIVE_API,
  },

  auth: {
    login: (payload: { email: string; password: string }, fallback: () => UserAccount) =>
      requestFlask<UserAccount>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }, fallback),
    register: (payload: Partial<UserAccount> & { password: string }, fallback: () => UserAccount) =>
      requestFlask<UserAccount>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },

  disasters: {
    list: (fallback: () => DisasterEvent[]) =>
      requestFlask<DisasterEvent[]>('/disasters', { method: 'GET' }, fallback),
    create: (payload: DisasterEvent, fallback: () => DisasterEvent) =>
      requestFlask<DisasterEvent>('/disasters', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },

  villages: {
    list: (fallback: () => Village[]) =>
      requestFlask<Village[]>('/villages', { method: 'GET' }, fallback),
    updateAssessment: (id: string, payload: Partial<Village>, fallback: () => Village) =>
      requestFlask<Village>(`/villages/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, fallback),
  },

  reliefCentres: {
    list: (fallback: () => ReliefCentre[]) =>
      requestFlask<ReliefCentre[]>('/relief-centres', { method: 'GET' }, fallback),
    create: (payload: ReliefCentre, fallback: () => ReliefCentre) =>
      requestFlask<ReliefCentre>('/relief-centres', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },

  roads: {
    list: (fallback: () => RoadRoute[]) =>
      requestFlask<RoadRoute[]>('/roads', { method: 'GET' }, fallback),
    updateStatus: (id: string, payload: Partial<RoadRoute>, fallback: () => RoadRoute) =>
      requestFlask<RoadRoute>(`/roads/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, fallback),
  },

  resources: {
    inventory: (fallback: () => ResourceItem[]) =>
      requestFlask<ResourceItem[]>('/resources', { method: 'GET' }, fallback),
    allocate: (payload: AllocationOrder, fallback: () => AllocationOrder) =>
      requestFlask<AllocationOrder>('/allocations', { method: 'POST', body: JSON.stringify(payload) }, fallback),
    // Placeholder endpoint contract for future PuLP LP optimization solver in Flask
    requestOptimizationPlan: (fallback: () => { status: string; note: string }) =>
      requestFlask<{ status: string; note: string }>(
        '/allocations/optimize',
        { method: 'POST' },
        fallback
      ),
  },

  families: {
    register: (payload: FamilyRecord, fallback: () => FamilyRecord) =>
      requestFlask<FamilyRecord>('/families', { method: 'POST', body: JSON.stringify(payload) }, fallback),
    verifyQr: (qrCode: string, fallback: () => FamilyRecord | null) =>
      requestFlask<FamilyRecord | null>(`/families/verify/${encodeURIComponent(qrCode)}`, { method: 'GET' }, fallback),
  },

  ngos: {
    contribute: (payload: Partial<NGOOrganization>, fallback: () => NGOOrganization) =>
      requestFlask<NGOOrganization>('/ngos/contributions', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },

  volunteers: {
    createOrAssign: (payload: VolunteerProfile, fallback: () => VolunteerProfile) =>
      requestFlask<VolunteerProfile>('/volunteers', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },

  citizen: {
    submitReport: (payload: CitizenReport, fallback: () => CitizenReport) =>
      requestFlask<CitizenReport>('/citizen/reports', { method: 'POST', body: JSON.stringify(payload) }, fallback),
    submitDonation: (payload: DonationRecord, fallback: () => DonationRecord) =>
      requestFlask<DonationRecord>('/citizen/donations', { method: 'POST', body: JSON.stringify(payload) }, fallback),
  },
};
