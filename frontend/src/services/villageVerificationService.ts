import type {
    VillageVerificationData,
  } from '../types/villageVerification';
  
  
  function isRecord(
    value: unknown
  ): value is Record<string, unknown> {
  
    return (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    );
  
  }
  
  
  function isNonEmptyString(
    value: unknown
  ): value is string {
  
    return (
      typeof value === 'string' &&
      value.trim().length > 0
    );
  
  }
  
  
  function isCount(
    value: unknown
  ): value is number {
  
    return (
      typeof value === 'number' &&
      Number.isInteger(value) &&
      value >= 0
    );
  
  }
  
  
  export function validateVillageVerificationResponse(
    response: unknown,
    expectedDisasterId: string
  ): VillageVerificationData {
  
    if (
      !isRecord(response) ||
      response.status !== 'success' ||
      !isRecord(response.data)
    ) {
      throw new Error(
        'Invalid village verification response.'
      );
    }
  
    const data = response.data;
  
  
    // 1. Validate disaster identity
  
    if (
      data.disaster_id !== expectedDisasterId ||
      !isNonEmptyString(data.disaster_name) ||
      (
        data.disaster_status !== null &&
        !isNonEmptyString(data.disaster_status)
      )
    ) {
      throw new Error(
        'Invalid disaster information.'
      );
    }
  
  
    // 2. Validate verification-only safety flags
  
    if (
      data.verification_only !== true ||
      data.allocation_readiness_checked !== false
    ) {
      throw new Error(
        'Invalid verification safety flags.'
      );
    }
  
  
    // 3. Validate summary counts
  
    if (
      !isCount(data.total_villages) ||
      !isCount(data.verified_count) ||
      !isCount(data.blocked_count) ||
      !isCount(data.pending_update_count)
    ) {
      throw new Error(
        'Invalid village verification counts.'
      );
    }
  
    if (
      data.verified_count + data.blocked_count
        !== data.total_villages ||
      data.pending_update_count > data.verified_count
    ) {
      throw new Error(
        'Inconsistent village verification counts.'
      );
    }
  
  
    // 4. Validate village arrays
  
    if (
      !Array.isArray(data.verified_villages) ||
      !Array.isArray(data.blocked_villages)
    ) {
      throw new Error(
        'Invalid village verification records.'
      );
    }
  
    if (
      data.verified_villages.length
        !== data.verified_count ||
      data.blocked_villages.length
        !== data.blocked_count
    ) {
      throw new Error(
        'Village record count mismatch.'
      );
    }
  
  
    // 5. Validate individual verified villages
  
    const villageIds = new Set<string>();
  
    const validSeverities = [
      'Low',
      'Moderate',
      'High',
      'Critical',
    ];
  
    let pendingUpdates = 0;
  
    for (const village of data.verified_villages) {
  
      if (
        !isRecord(village) ||
        !isNonEmptyString(village.village_id) ||
        !isNonEmptyString(village.village_name) ||
        !isNonEmptyString(village.approved_report_id) ||
        !isNonEmptyString(village.verified_by) ||
        !isNonEmptyString(village.verified_at) ||
        !Number.isFinite(Date.parse(village.verified_at)) ||
        village.verification_status !== 'approved' ||
        typeof village.pending_update !== 'boolean'
      ) {
        throw new Error(
          'Invalid verified village information.'
        );
      }
  
      if (
        typeof village.severity !== 'string' ||
        !validSeverities.includes(village.severity)
      ) {
        throw new Error(
          'Invalid severity classification.'
        );
      }
  
      if (
        typeof village.severity_score !== 'number' ||
        !Number.isFinite(village.severity_score) ||
        village.severity_score < 0 ||
        village.severity_score > 10
      ) {
        throw new Error(
          'Invalid backend severity score.'
        );
      }
  
      if (villageIds.has(village.village_id)) {
        throw new Error(
          'Duplicate village verification record.'
        );
      }
  
      villageIds.add(village.village_id);
  
      if (village.pending_update) {
        pendingUpdates += 1;
      }
  
    }
  
  
    // 6. Validate blocked villages
  
    for (const village of data.blocked_villages) {
  
      if (
        !isRecord(village) ||
        !isNonEmptyString(village.village_id) ||
        !isNonEmptyString(village.village_name) ||
        !isNonEmptyString(village.reason)
      ) {
        throw new Error(
          'Invalid blocked village information.'
        );
      }
  
      if (
        village.mismatched_fields !== undefined &&
        (
          !Array.isArray(village.mismatched_fields) ||
          !village.mismatched_fields.every(
            field => isNonEmptyString(field)
          )
        )
      ) {
        throw new Error(
          'Invalid mismatched assessment fields.'
        );
      }
  
      if (villageIds.has(village.village_id)) {
        throw new Error(
          'Duplicate or conflicting village record.'
        );
      }
  
      villageIds.add(village.village_id);
  
    }
  
  
    // 7. Validate pending update count
  
    if (pendingUpdates !== data.pending_update_count) {
  
      throw new Error(
        'Pending ground report count mismatch.'
      );
  
    }
  
  
    // 8. Validate overall verification status
  
    const expectedVerificationStatus =
      data.total_villages > 0 &&
      data.blocked_count === 0;
  
    if (
      data.all_ground_reports_verified
        !== expectedVerificationStatus
    ) {
      throw new Error(
        'Inconsistent ground report verification status.'
      );
    }
  
  
    // 9. Return validated backend response
  
    return data as unknown as VillageVerificationData;
  
  }
  
  
  // Share requests only within the same dashboard snapshot.

const verificationRequests = new WeakMap<
  object,
  Map<string, Promise<VillageVerificationData>>
>();

export function getSharedVillageVerification(
  disasterId: string,
  snapshot: object
): Promise<VillageVerificationData> {

  let requests = verificationRequests.get(snapshot);

  if (!requests) {
    requests = new Map();
    verificationRequests.set(snapshot, requests);
  }

  const existing = requests.get(disasterId);

  if (existing) {
    return existing;
  }

  const activeRequests = requests;

  const request = getVillageVerification(disasterId)
    .finally(() => {
      activeRequests.delete(disasterId);
    });

  activeRequests.set(disasterId, request);

  return request;
}


// Retrieve actual verification results
  
  export async function getVillageVerification(
    disasterId: string
  ): Promise<VillageVerificationData> {
  
    if (!isNonEmptyString(disasterId)) {
      throw new Error(
        'A disaster must be selected.'
      );
    }
  
    const { liveApi } = await import('./liveApi');
  
    const response =
      await liveApi.disasters.getVillageVerification(
        disasterId
      );
  
    return validateVillageVerificationResponse(
      response,
      disasterId
    );
  
  }