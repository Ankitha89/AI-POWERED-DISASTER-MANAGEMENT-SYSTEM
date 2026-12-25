import { supabase } from './supabaseClient';

import type {
  VillageVerificationResponse,
} from '../types/villageVerification';

import type {
  DisasterMonitoringResponse,
} from '../types/monitoring';

import type {
  GroundReportInput,
  GroundReportStatus,
  GroundReportDecision,
  GroundReportListResponse,
  GroundReportSubmitResponse,
  GroundReportVerificationResponse,
} from '../types/groundReports';


import type {
  MLPredictionInput,
} from '../types/ml';

const API_BASE_URL = (
  import.meta.env.VITE_FLASK_API_URL ||
  'http://127.0.0.1:5001/api'
).replace(/\/+$/, '');

export class LiveApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'LiveApiError';
  }
}

export function isAuthorizationError(
  error: unknown
): boolean {
  return error instanceof LiveApiError &&
    (error.status === 401 || error.status === 403);
}

export async function requestLiveApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session) {
    throw new LiveApiError(
      'Authentication required. Please log in.',
      401
    );
  }

  const headers = new Headers(options.headers);

  headers.set(
    'Content-Type',
    'application/json'
  );

  headers.set(
    'Authorization',
    `Bearer ${session.access_token}`
  );

  const response = await fetch(
    `${API_BASE_URL}${endpoint}`,
    {
      ...options,
      headers,
    }
  ).catch((error) => {
    if (error instanceof TypeError) {
      throw new LiveApiError(
        'Cannot connect to Flask backend. Check that the server is running on port 5001 and the API configuration is correct.',
        0
      );
    }
    throw error;
  });

  const result = await response.json().catch(
    () => null
  );

  if (!response.ok) {

    if (response.status === 401) {
      throw new LiveApiError(
        'Session invalid or expired. Please log in again.',
        401
      );
    }

    if (response.status === 403) {
      throw new LiveApiError(
        'You do not have permission for this operation.',
        403
      );
    }

    throw new LiveApiError(
      result?.message ||
      result?.error ||
      `API request failed (${response.status})`,
      response.status
    );
  }

  return result as T;
}

export const liveApi = {

  government: {

    verify: () =>
      requestLiveApi<unknown>(
        '/government/verify'
      ),

  },

  disasters: {

    getAllData: () =>
      requestLiveApi<unknown>(
        '/disaster-data'
      ),

    getAIData: (disasterId: string) =>
      requestLiveApi<unknown>(
        `/disasters/${disasterId}/ai-data`
      ),

    getVillageVerification: (disasterId: string) =>
      requestLiveApi<VillageVerificationResponse>(
        `/disasters/${disasterId}/village-verification`
      ),

    monitor: (disasterId: string) =>
      requestLiveApi<DisasterMonitoringResponse>(
        `/disasters/${disasterId}/monitor`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        }
      ),

  },

  groundReports: {

    list: (
      disasterId: string,
      status?: GroundReportStatus,
      scope: 'all' | 'mine' = 'all'
    ) =>
      requestLiveApi<GroundReportListResponse>(
        `/disasters/${disasterId}/ground-reports` +
        `?scope=${scope}` +
        (status ? `&status=${status}` : '')
      ),

    submit: (
      disasterId: string,
      payload: GroundReportInput
    ) =>
      requestLiveApi<GroundReportSubmitResponse>(
        `/disasters/${disasterId}/ground-reports`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      ),

    verify: (
      reportId: string,
      decision: GroundReportDecision,
      notes?: string
    ) =>
      requestLiveApi<GroundReportVerificationResponse>(
        `/ground-reports/${reportId}/verify`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision,
            notes,
          }),
        }
      ),

  },


  ml: {

    getStatus: (signal?: AbortSignal) =>
      requestLiveApi<unknown>(
        '/ml/status',
        { signal }
      ),

    getMetadata: (signal?: AbortSignal) =>
      requestLiveApi<unknown>(
        '/ml/metadata',
        { signal }
      ),

    getPerformance: (signal?: AbortSignal) =>
      requestLiveApi<unknown>(
        '/ml/performance',
        { signal }
      ),

    getOptions: (signal?: AbortSignal) =>
      requestLiveApi<unknown>(
        '/ml/options',
        { signal }
      ),

    predict: (
      payload: MLPredictionInput,
      signal?: AbortSignal
    ) =>
      requestLiveApi<unknown>(
        '/ml/predict',
        {
          method: 'POST',
          body: JSON.stringify(payload),
          signal,
        }
      ),

  },

  resources: {

    calculate: (
      disasterId: string,
      days = 1
    ) =>
      requestLiveApi<unknown>(
        `/disasters/${disasterId}/requirements`,
        {
          method: 'POST',
          body: JSON.stringify({ days }),
        }
      ),

    allocate: (
      disasterId: string,
      days = 1,
      minimumCoverage = 0.5
    ) =>
      requestLiveApi<unknown>(
        `/disasters/${disasterId}/allocate`,
        {
          method: 'POST',
          body: JSON.stringify({
            days,
            minimum_coverage: minimumCoverage,
          }),
        }
      ),

    reallocate: (
      disasterId: string,
      previousPlanId: string,
      minimumCoverage?: number
    ) =>
      requestLiveApi<unknown>(
        `/disasters/${disasterId}/reallocate`,
        {
          method: 'POST',
          body: JSON.stringify({
            previous_plan_id: previousPlanId,
            minimum_coverage: minimumCoverage,
          }),
        }
      ),

    history: (disasterId: string) =>
      requestLiveApi<unknown>(
        `/disasters/${disasterId}/allocation-history`
      ),

    getPlan: (planId: string) =>
      requestLiveApi<unknown>(
        `/allocation-plans/${planId}`
      ),

  },

};