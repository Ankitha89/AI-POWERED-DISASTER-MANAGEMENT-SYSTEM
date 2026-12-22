import type {
    SupabaseVillage,
  } from '../types/supabase';
  
  
  
// Convert database errors into user-friendly messages

export function getVillageErrorMessage(
  error: { code?: string; message?: string },
  operation: 'create' | 'update'
): string {

  if (
    error.code === '23505' &&
    error.message?.includes('uq_affected_villages_identity')
  ) {

    return operation === 'create'
      ? 'This village is already registered under the selected disaster and district.'
      : 'Another village with this name already exists under the selected disaster and district.';

  }

  return error.message || (
    operation === 'create'
      ? 'Unable to register village.'
      : 'Unable to update village details.'
  );

}

export interface CreateVillageInput {
  
    disaster_id: string;
  
    village_name: string;
  
    district?: string | null;
  
    population?: number | null;
  
    latitude?: number | null;
  
    longitude?: number | null;
  
  }
  
  
  export function validateVillageInput(
    input: CreateVillageInput
  ) {
  
    // 1. Validate disaster ID
  
    if (
      typeof input.disaster_id !== 'string' ||
      !input.disaster_id.trim()
    ) {
      throw new Error(
        'Please select a disaster.'
      );
    }
  
    const disasterId = input.disaster_id.trim();
  
    const uuidPattern =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  
    if (!uuidPattern.test(disasterId)) {
  
      throw new Error(
        'Invalid disaster ID.'
      );
  
    }
  
  
    // 2. Validate village name
  
    if (
      typeof input.village_name !== 'string' ||
      !input.village_name.trim()
    ) {
      throw new Error(
        'Village name is required.'
      );
    }
  
    const villageName =
      input.village_name.trim();
  
    if (villageName.length > 150) {
  
      throw new Error(
        'Village name cannot exceed 150 characters.'
      );
  
    }
  
  
    // 3. Validate district
  
    if (
      input.district != null &&
      typeof input.district !== 'string'
    ) {
  
      throw new Error(
        'Invalid district name.'
      );
  
    }
  
    const district =
      input.district?.trim() || null;
  
    if (district && district.length > 150) {
  
      throw new Error(
        'District name cannot exceed 150 characters.'
      );
  
    }
  
  
    // 4. Validate total population
  
    const population =
      input.population ?? null;
  
    if (
      population !== null &&
      (
        !Number.isInteger(population) ||
        population < 0 ||
        population > 2147483647
      )
    ) {
  
      throw new Error(
        'Population must be a valid non-negative integer.'
      );
  
    }
  
  
    // 5. Validate geographical coordinates
  
    const latitude =
      input.latitude ?? null;
  
    const longitude =
      input.longitude ?? null;
  
  
    if (
      (latitude === null) !==
      (longitude === null)
    ) {
  
      throw new Error(
        'Enter both latitude and longitude or leave both empty.'
      );
  
    }
  
  
    if (
      latitude !== null &&
      (
        !Number.isFinite(latitude) ||
        latitude < -90 ||
        latitude > 90
      )
    ) {
  
      throw new Error(
        'Latitude must be between -90 and 90.'
      );
  
    }
  
  
    if (
      longitude !== null &&
      (
        !Number.isFinite(longitude) ||
        longitude < -180 ||
        longitude > 180
      )
    ) {
  
      throw new Error(
        'Longitude must be between -180 and 180.'
      );
  
    }
  
  
    // 6. Explicitly allow only registration fields
  
    return {
  
      disaster_id: disasterId,
  
      village_name: villageName,
  
      district,
  
      population,
  
      latitude,
  
      longitude,
  
    };
  
  }
  
  
  // Register village using authenticated Supabase client
  
  export async function createAffectedVillage(
    input: CreateVillageInput
  ): Promise<SupabaseVillage> {
  
    const payload =
      validateVillageInput(input);
  
  
    const { supabase } =
      await import('./supabaseClient');
  
  
    const { liveApi } =
      await import('./liveApi');
  
  
    // 1. Verify Government authorization
  
    await liveApi.government.verify();
  
  
    // 2. Verify associated disaster
  
    const {
      data: disaster,
      error: disasterError,
    } = await supabase
  
      .from('disasters')
  
      .select('id,status')
  
      .eq('id', payload.disaster_id)
  
      .single();
  
  
    if (disasterError || !disaster) {
  
      throw new Error(
        'The selected disaster could not be found.'
      );
  
    }
  
  
    if (disaster.status !== 'active') {
  
      throw new Error(
        'Villages can only be registered for active disasters.'
      );
  
    }
  
  
    // 3. Insert permitted fields only
  
    const { data, error } = await supabase
  
      .from('affected_villages')
  
      .insert(payload)
  
      .select('*')
  
      .single();
  
  
    if (error) {
  
      throw new Error(
        getVillageErrorMessage(error, 'create')
      );
  
    }
  
  
    if (!data || !data.id) {
  
      throw new Error(
        'Village registration could not be confirmed. Refresh records before retrying.'
      );
  
    }
  
  
    return data as SupabaseVillage;
  
  }


// Authorized village editing

export interface UpdateVillageInput {

  village_name: string;

  district?: string | null;

  population?: number | null;

  latitude?: number | null;

  longitude?: number | null;

}


export function validateVillageUpdate(
  input: UpdateVillageInput,
  existingVillage: SupabaseVillage
) {

  if (!existingVillage.disaster_id) {

    throw new Error(
      'Village has no associated disaster.'
    );

  }

  const validated = validateVillageInput({

    ...input,

    disaster_id: existingVillage.disaster_id,

  });


  // Population cannot contradict existing assessment

  if (
    validated.population !== null &&
    existingVillage.affected_population !== null &&
    validated.population < existingVillage.affected_population
  ) {

    throw new Error(
      'Total population cannot be lower than the affected population.'
    );

  }


  // Preserve names referenced by verified assessments
  // and historical allocation plans

  if (
    validated.village_name !== existingVillage.village_name
  ) {

    throw new Error(
      'Village renaming is temporarily restricted to preserve allocation history.'
    );

  }


  // Explicitly allow only basic editable fields

  return {

    village_name: validated.village_name,

    district: validated.district,

    population: validated.population,

    latitude: validated.latitude,

    longitude: validated.longitude,

  };

}


export async function updateAffectedVillage(
  villageId: string,
  input: UpdateVillageInput,
  expectedVersion: number
): Promise<SupabaseVillage> {

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof villageId !== 'string' ||
    !uuidPattern.test(villageId)
  ) {
    throw new Error('Invalid village ID.');
  }

  // Validate the original editing version

  const { validateRowVersion } =
    await import('./dataMapper');

  validateRowVersion(expectedVersion);

  const { supabase } =
    await import('./supabaseClient');

  const { liveApi } =
    await import('./liveApi');

  // Verify Government authorization

  await liveApi.government.verify();

  // Retrieve current database record

  const {
    data: existingVillage,
    error: villageError,
  } = await supabase
    .from('affected_villages')
    .select('*')
    .eq('id', villageId)
    .single();

  if (villageError || !existingVillage) {
    throw new Error(
      'The selected village could not be retrieved.'
    );
  }

  const currentVillage =
    existingVillage as SupabaseVillage;

  validateRowVersion(currentVillage.row_version);

  // Detect outdated editing forms

  if (currentVillage.row_version !== expectedVersion) {
    throw new Error(
      'VILLAGE_VERSION_CONFLICT'
    );
  }

  // Preserve existing validation rules

  const payload = validateVillageUpdate(
    input,
    currentVillage
  );

  // Execute atomic version-checked database update

  const { data, error } = await supabase.rpc(
    'update_affected_village',
    {
      p_village_id: villageId,
      p_expected_version: expectedVersion,
      p_district: payload.district,
      p_population: payload.population,
      p_latitude: payload.latitude,
      p_longitude: payload.longitude,
    }
  );

  if (error) {

    if (
      error.code === 'P0001' &&
      error.message === 'VILLAGE_VERSION_CONFLICT'
    ) {
      throw new Error(
        'VILLAGE_VERSION_CONFLICT'
      );
    }

    throw new Error(
      getVillageErrorMessage(error, 'update')
    );
  }

  // Confirm successful update

  if (!data || data.id !== villageId) {
    throw new Error(
      'Village update could not be confirmed. Refresh records before retrying.'
    );
  }

  const updatedVillage =
    data as SupabaseVillage;

  validateRowVersion(updatedVillage.row_version);

  if (
    updatedVillage.row_version !== expectedVersion + 1
  ) {
    throw new Error(
      'Unexpected village version. Refresh records before retrying.'
    );
  }

  return updatedVillage;
}

// Retrieve latest village data for concurrent editing review

export async function getLatestVillage(
  villageId: string
): Promise<SupabaseVillage> {

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (
    typeof villageId !== 'string' ||
    !uuidPattern.test(villageId)
  ) {
    throw new Error('Invalid village ID.');
  }

  const { supabase } =
    await import('./supabaseClient');

  const { liveApi } =
    await import('./liveApi');

  const { validateRowVersion } =
    await import('./dataMapper');

  // Verify Government authorization

  await liveApi.government.verify();

  // Retrieve latest database record

  const { data, error } = await supabase
    .from('affected_villages')
    .select('*')
    .eq('id', villageId)
    .single();

  if (error || !data || data.id !== villageId) {
    throw new Error(
      'Unable to retrieve the latest village data. Please try again.'
    );
  }

  const latestVillage = data as SupabaseVillage;

  validateRowVersion(latestVillage.row_version);

  return latestVillage;
}
