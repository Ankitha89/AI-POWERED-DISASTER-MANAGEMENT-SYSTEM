import type {
    GroundReport,
    GroundReportInput,
    GroundReportStatus,
    GroundReportDecision,
    GroundReportListResponse,
    GroundReportSubmitResponse,
    GroundReportVerificationResponse,
  } from '../types/groundReports';
  
  const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  
  function validateId(id: string, label: string) {
    if (!UUID_PATTERN.test(id)) {
      throw new Error(`Invalid ${label}.`);
    }
  }
  
  function isValidCount(value: number): boolean {
    return (
      Number.isInteger(value) &&
      value >= 0 &&
      value <= 2147483647
    );
  }
  
  function isValidScore(value: number): boolean {
    return (
      Number.isFinite(value) &&
      value >= 0 &&
      value <= 10
    );
  }
  
  // Validate report submission
  
  export function validateGroundReportInput(
    input: GroundReportInput,
    villagePopulation: number | null
  ): GroundReportInput {
  
    validateId(input.village_id, 'village ID');
  
    if (!isValidCount(input.affected_population)) {
      throw new Error(
        'Affected population must be a non-negative integer.'
      );
    }
  
    if (
      villagePopulation !== null &&
      input.affected_population > villagePopulation
    ) {
      throw new Error(
        'Affected population cannot exceed village population.'
      );
    }
  
    if (
      !isValidCount(input.injured_people) ||
      input.injured_people > input.affected_population
    ) {
      throw new Error(
        'Injured people cannot exceed affected population.'
      );
    }
  
    if (!isValidScore(input.infrastructure_damage)) {
      throw new Error(
        'Infrastructure damage must be between 0 and 10.'
      );
    }
  
    if (!isValidScore(input.hazard_intensity)) {
      throw new Error(
        'Hazard intensity must be between 0 and 10.'
      );
    }
  
    const description = input.description?.trim();
  
    if (description && description.length > 2000) {
      throw new Error(
        'Description cannot exceed 2000 characters.'
      );
    }
  
    return {
      village_id: input.village_id,
      affected_population: input.affected_population,
      injured_people: input.injured_people,
      infrastructure_damage: input.infrastructure_damage,
      hazard_intensity: input.hazard_intensity,
      description: description || undefined,
    };
  }
  
  // Validate government decision
  
  export function validateVerificationInput(
    decision: GroundReportDecision,
    notes?: string
  ) {
  
    if (
      decision !== 'approved' &&
      decision !== 'rejected'
    ) {
      throw new Error('Invalid verification decision.');
    }
  
    const cleanedNotes = notes?.trim();
  
    if (decision === 'rejected' && !cleanedNotes) {
      throw new Error('Rejection reason is required.');
    }
  
    if (cleanedNotes && cleanedNotes.length > 2000) {
      throw new Error(
        'Verification notes cannot exceed 2000 characters.'
      );
    }
  
    return {
      decision,
      notes: cleanedNotes || undefined,
    };
  }
  
  // Validate backend report records
  
  export function validateGroundReport(
    report: GroundReport
  ): GroundReport {
  
    if (!report || typeof report !== 'object') {
      throw new Error('Invalid ground report response.');
    }
  
    validateId(report.id, 'report ID');
    validateId(report.disaster_id, 'disaster ID');
    validateId(report.village_id, 'village ID');
    validateId(report.submitted_by, 'submitter ID');
  
    validateGroundReportInput(
      {
        village_id: report.village_id,
        affected_population: report.affected_population,
        injured_people: report.injured_people,
        infrastructure_damage: report.infrastructure_damage,
        hazard_intensity: report.hazard_intensity,
        description: report.description ?? undefined,
      },
      null
    );
  
    if (
      !['pending', 'approved', 'rejected'].includes(
        report.status
      )
    ) {
      throw new Error('Invalid ground report status.');
    }
  
    if (
      typeof report.submitted_at !== 'string' ||
      !Number.isFinite(Date.parse(report.submitted_at))
    ) {
      throw new Error('Invalid submission timestamp.');
    }
  
    if (report.status === 'pending') {
  
      if (
        report.verified_by !== null ||
        report.verified_at !== null
      ) {
        throw new Error(
          'Pending report contains verification metadata.'
        );
      }
  
    } else {
  
      if (!report.verified_by || !report.verified_at) {
        throw new Error(
          'Verified report is missing verification metadata.'
        );
      }
  
      validateId(report.verified_by, 'verifier ID');
  
      if (
        !Number.isFinite(Date.parse(report.verified_at))
      ) {
        throw new Error('Invalid verification timestamp.');
      }
    }
  
    if (
      report.status === 'rejected' &&
      !report.verification_notes?.trim()
    ) {
      throw new Error('Rejected report has no reason.');
    }
  
    return report;
  }
  
  // Retrieve ground reports
  
  export async function getGroundReports(
    disasterId: string,
    status?: GroundReportStatus,
    scope: 'all' | 'mine' = 'all'
  ): Promise<GroundReport[]> {
  
    validateId(disasterId, 'disaster ID');
  
    if (
      status !== undefined &&
      !['pending', 'approved', 'rejected'].includes(status)
    ) {
      throw new Error('Invalid report status filter.');
    }
  
    const { liveApi } = await import('./liveApi');
  
    const response = (
      await liveApi.groundReports.list(
        disasterId,
        status,
        scope
      )
    ) as GroundReportListResponse;
  
    if (
      response?.status !== 'success' ||
      response.disaster_id !== disasterId ||
      !Array.isArray(response.ground_reports) ||
      response.total_reports !== response.ground_reports.length
    ) {
      throw new Error('Invalid ground report list response.');
    }
  
    const seenIds = new Set<string>();
  
    return response.ground_reports.map((report) => {
  
      const validated = validateGroundReport(report);
  
      if (validated.disaster_id !== disasterId) {
        throw new Error(
          'Report belongs to a different disaster.'
        );
      }
  
      if (status && validated.status !== status) {
        throw new Error('Unexpected report status.');
      }
  
      if (seenIds.has(validated.id)) {
        throw new Error('Duplicate report received.');
      }
  
      seenIds.add(validated.id);
  
      return validated;
    });
  }
  
  // Submit a new ground report
  
  export async function submitGroundReport(
    disasterId: string,
    input: GroundReportInput,
    villagePopulation: number | null
  ): Promise<GroundReport> {
  
    validateId(disasterId, 'disaster ID');
  
    const payload = validateGroundReportInput(
      input,
      villagePopulation
    );
  
    const { liveApi } = await import('./liveApi');
  
    const response = (
      await liveApi.groundReports.submit(
        disasterId,
        payload
      )
    ) as GroundReportSubmitResponse;
  
    if (
      response?.status !== 'success' ||
      response.verification_status !== 'pending'
    ) {
      throw new Error(
        'Unexpected ground report submission response.'
      );
    }
  
    const report = validateGroundReport(response.data);
  
    if (
      report.disaster_id !== disasterId ||
      report.village_id !== payload.village_id ||
      report.status !== 'pending'
    ) {
      throw new Error('Submitted report details do not match.');
    }
  
    return report;
  }
  
  // Approve or reject a ground report
  
  export async function verifyGroundReport(
    reportId: string,
    decision: GroundReportDecision,
    notes?: string
  ): Promise<GroundReportVerificationResponse> {
  
    validateId(reportId, 'report ID');
  
    const payload = validateVerificationInput(
      decision,
      notes
    );
  
    const { liveApi } = await import('./liveApi');
  
    const response = (
      await liveApi.groundReports.verify(
        reportId,
        payload.decision,
        payload.notes
      )
    ) as GroundReportVerificationResponse;
  
    if (
      response?.status !== 'success' ||
      response.decision !== decision
    ) {
      throw new Error('Unexpected verification response.');
    }
  
    const report = validateGroundReport(response.report);
  
    if (
      report.id !== reportId ||
      report.status !== decision
    ) {
      throw new Error('Verified report details do not match.');
    }
  
    if (
      response.village_updated !==
      (decision === 'approved')
    ) {
      throw new Error('Unexpected village update result.');
    }
  
    if (decision === 'approved') {
  
      if (
        typeof response.severity_score !== 'number' ||
        !isValidScore(response.severity_score)
      ) {
        throw new Error('Invalid calculated severity score.');
      }
  
      if (
        !['low', 'medium', 'high', 'critical'].includes(
          String(response.severity).toLowerCase()
        )
      ) {
        throw new Error('Invalid calculated severity.');
      }
    }
  
    return response;
  }