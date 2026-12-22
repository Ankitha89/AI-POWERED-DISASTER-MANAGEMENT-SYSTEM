

import type {
  DisasterMonitoringResponse,
  VillageMonitoringResult,
} from '../types/monitoring';


const VALID_STATUSES = [
  'Monitoring Completed',
  'Monitoring Completed With Warnings',
  'Monitoring Failed',
  'No Valid Monitoring Locations',
];


const VALID_SEVERITIES = [
  'Low',
  'Moderate',
  'High',
  'Critical',
];


function isRecord(
  value: unknown
): value is Record<string, unknown> {

  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  );

}


function isCount(value: unknown): boolean {

  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0
  );

}


function isNullableNumber(
  value: unknown,
  maximum = Infinity
): boolean {

  return (
    value === null ||
    (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= maximum
    )
  );

}


function isNullableString(
  value: unknown
): boolean {

  return value === null ||
    typeof value === 'string';

}


function isTimestamp(
  value: unknown
): boolean {

  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value))
  );

}


// Validate individual village monitoring result

function validateVillageResult(
  value: unknown
): value is VillageMonitoringResult {

  if (!isRecord(value)) return false;

  if (
    typeof value.village_id !== 'string' ||
    typeof value.location !== 'string' ||
    typeof value.disaster_type !== 'string' ||
    !isTimestamp(value.monitoring_time)
  ) {
    return false;
  }


  // Validate automatic monitoring data

  if (
    !isNullableNumber(value.rainfall_24h) ||
    !isNullableString(value.rainfall_risk) ||
    !Array.isArray(value.river_discharge)
  ) {
    return false;
  }


  for (const reading of value.river_discharge) {

    if (
      !isRecord(reading) ||
      typeof reading.date !== 'string' ||
      !isNullableNumber(reading.discharge_m3s)
    ) {
      return false;
    }

  }


  // Validate ground assessment

  if (
    !isNullableNumber(value.population_affected) ||
    !isNullableNumber(value.injured_people) ||
    !isNullableNumber(value.infrastructure_damage, 10) ||
    !isNullableNumber(value.hazard_intensity, 10) ||
    !isNullableNumber(value.severity_score, 10)
  ) {
    return false;
  }


  if (
    value.severity !== null &&
    (
      typeof value.severity !== 'string' ||
      !VALID_SEVERITIES.includes(value.severity)
    )
  ) {
    return false;
  }


  // Validate monitoring and verification status

  if (
    !['Automatic', 'Hybrid'].includes(
      String(value.monitoring_type)
    ) ||
    typeof value.ground_report_verified !== 'boolean' ||
    typeof value.pending_update !== 'boolean' ||
    typeof value.verification_status !== 'string' ||
    typeof value.report_status !== 'string' ||
    !isNullableString(value.verification_reason) ||
    !isNullableString(value.approved_report_id) ||
    !isNullableString(value.verified_by) ||
    !isNullableString(value.verified_at) ||
    !Array.isArray(value.monitoring_errors) ||
    !value.monitoring_errors.every(
      error => typeof error === 'string'
    )
  ) {
    return false;
  }


  // Verified reports must contain assessment data

  if (value.ground_report_verified) {

    if (
      value.monitoring_type !== 'Hybrid' ||
      !value.approved_report_id ||
      !value.verified_by ||
      !isTimestamp(value.verified_at) ||
      value.severity === null ||
      value.severity_score === null ||
      !isCount(value.population_affected) ||
      !isCount(value.injured_people) ||
      Number(value.injured_people) >
        Number(value.population_affected) ||
      value.infrastructure_damage === null ||
      value.hazard_intensity === null
    ) {
      return false;
    }

  } else {

    // Unverified assessments must not be presented
    // as verified ground information

    if (
      value.monitoring_type !== 'Automatic' ||
      value.severity !== null ||
      value.severity_score !== null ||
      value.population_affected !== null ||
      value.injured_people !== null ||
      value.infrastructure_damage !== null ||
      value.hazard_intensity !== null ||
      value.approved_report_id !== null ||
      value.verified_by !== null ||
      value.verified_at !== null
    ) {
      return false;
    }

  }


  // Automatic allocation must remain disabled

  return (
    value.eligible_for_automatic_allocation === false
  );

}


// Validate complete monitoring API response

export function validateMonitoringResponse(
  value: unknown,
  expectedDisasterId: string
): DisasterMonitoringResponse {

  if (!isRecord(value)) {

    throw new Error(
      'Invalid monitoring response received.'
    );

  }


  if (
    typeof value.status !== 'string' ||
    !VALID_STATUSES.includes(value.status) ||
    value.disaster_id !== expectedDisasterId ||
    typeof value.disaster_name !== 'string' ||
    value.monitoring_mode !== 'Database-driven Hybrid' ||
    !isTimestamp(value.monitoring_time)
  ) {

    throw new Error(
      'Invalid monitoring cycle information.'
    );

  }


  if (
    !isCount(value.monitored_locations) ||
    !isCount(value.complete_ground_reports) ||
    !isCount(value.verified_ground_reports) ||
    !isCount(value.pending_update_count) ||
    typeof value.all_ground_reports_verified !== 'boolean'
  ) {

    throw new Error(
      'Invalid monitoring summary.'
    );

  }


  if (
    !Array.isArray(value.monitoring_results) ||
    !Array.isArray(value.skipped_locations) ||
    !Array.isArray(value.failed_locations) ||
    !Array.isArray(value.pending_ground_reports) ||
    !Array.isArray(value.village_verification_statuses) ||
    !('inventory_data' in value) ||
    !isNullableString(value.inventory_error)
  ) {

    throw new Error(
      'Incomplete monitoring response.'
    );

  }


  if (
    value.monitored_locations !==
    value.monitoring_results.length
  ) {

    throw new Error(
      'Monitoring location count mismatch.'
    );

  }


  if (
    !value.monitoring_results.every(
      validateVillageResult
    )
  ) {

    throw new Error(
      'Invalid village monitoring information.'
    );

  }


  for (const failed of value.failed_locations) {

    if (
      !isRecord(failed) ||
      typeof failed.village_id !== 'string' ||
      typeof failed.location !== 'string' ||
      typeof failed.reason !== 'string' ||
      typeof failed.verification_status !== 'string'
    ) {

      throw new Error(
        'Invalid failed-location information.'
      );

    }

  }


  // Verify allocation safety

  if (
    value.automatic_allocation_enabled !== false ||
    value.allocation_result !== null
  ) {

    throw new Error(
      'Unexpected automatic allocation response.'
    );

  }


  return value as unknown as DisasterMonitoringResponse;

}


// Execute authenticated monitoring API

export async function runDisasterMonitoring(
  disasterId: string
): Promise<DisasterMonitoringResponse> {

  if (!disasterId.trim()) {

    throw new Error(
      'Please select a disaster event.'
    );

  }


  const { liveApi } = await import('./liveApi');

  const response =
    await liveApi.disasters.monitor(disasterId);


  return validateMonitoringResponse(
    response,
    disasterId
  );

}