import { supabase } from './supabaseClient';
import { liveApi } from './liveApi';

import type {
  SupabaseDisaster,
  DatabaseSeverity,
} from '../types/supabase';


// Supported disaster registration types

export type RegistrationDisasterType =
  | 'Flood'
  | 'Cyclone'
  | 'Landslide'
  | 'Earthquake'
  | 'Heatwave';


// Disaster registration input

export interface CreateDisasterInput {
  name: string;
  disaster_type: RegistrationDisasterType;
  location: string;
  severity: DatabaseSeverity;
  description?: string;
}


// Allowed disaster types

const ALLOWED_TYPES: RegistrationDisasterType[] = [
  'Flood',
  'Cyclone',
  'Landslide',
  'Earthquake',
  'Heatwave',
];


// Allowed database severity values

const ALLOWED_SEVERITIES: DatabaseSeverity[] = [
  'low',
  'medium',
  'high',
  'critical',
];


// Validate disaster registration

export function validateDisasterInput(
  input: CreateDisasterInput
): void {

  if (!input.name?.trim()) {
    throw new Error('Disaster name is required.');
  }

  if (!input.location?.trim()) {
    throw new Error('Disaster location is required.');
  }

  if (input.name.trim().length > 150) {
    throw new Error(
      'Disaster name cannot exceed 150 characters.'
    );
  }

  if (input.location.trim().length > 200) {
    throw new Error(
      'Location cannot exceed 200 characters.'
    );
  }

  if (!ALLOWED_TYPES.includes(input.disaster_type)) {
    throw new Error('Invalid disaster type.');
  }

  if (!ALLOWED_SEVERITIES.includes(input.severity)) {
    throw new Error('Invalid disaster severity.');
  }

  if (
    input.description &&
    input.description.trim().length > 2000
  ) {
    throw new Error(
      'Description cannot exceed 2000 characters.'
    );
  }
}


// Create actual disaster record

export async function createDisaster(
  input: CreateDisasterInput
): Promise<SupabaseDisaster> {

  // 1. Validate input

  validateDisasterInput(input);


  // 2. Verify approved Government access

  await liveApi.government.verify();


  // 3. Retrieve authenticated user

  const {
    data: userData,
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    throw new Error(
      'Authentication required. Please log in again.'
    );
  }


  // 4. Prepare database record

  const record = {
    name: input.name.trim(),

    disaster_type: input.disaster_type.toLowerCase(),

    location: input.location.trim(),

    severity: input.severity,

    description:
      input.description?.trim() || null,

    status: 'active',

    created_by: userData.user.id,
  };


  // 5. Insert into Supabase

  const { data, error } = await supabase
    .from('disasters')
    .insert(record)
    .select()
    .single();


  // 6. Handle database errors

  if (error) {
    throw new Error(
      `Unable to register disaster: ${error.message}`
    );
  }

  if (!data) {
    throw new Error(
      'No disaster record returned by the database.'
    );
  }


  // 7. Return created record

  return data as SupabaseDisaster;
}


// Retrieve actual disaster records

export async function getDisasters():
  Promise<SupabaseDisaster[]> {

  const { data, error } = await supabase
    .from('disasters')
    .select('*')
    .order('created_at', {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Unable to retrieve disasters: ${error.message}`
    );
  }

  return data as SupabaseDisaster[];
}