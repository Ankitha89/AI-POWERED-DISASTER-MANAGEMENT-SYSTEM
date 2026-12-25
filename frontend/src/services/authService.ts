import { supabase } from './supabaseClient';
import { liveApi, requestLiveApi } from './liveApi';
import type { UserAccount } from '../types/disaster';

// Demo account permitted to select either portal.
const DUAL_PORTAL_USER_ID =
  'bf68c120-27af-4579-9a3e-762579d0cd31';

const PORTAL_SESSION_KEY = 'disasterlink.selectedPortal';

function rememberPortal(
  userId: string,
  portal: 'government' | 'citizen'
) {
  sessionStorage.setItem(
    PORTAL_SESSION_KEY,
    `${userId}:${portal}`
  );
}

export interface GovernmentRegistrationInput {
  fullName: string;
  organization: string;
  mobile: string;
  email: string;
  password: string;
  confirmPassword: string;
}

// Retrieve and verify approved Government user

async function getGovernmentUser(): Promise<UserAccount> {

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error(
      'No valid authenticated user found.'
    );
  }

  const {
    data: profile,
    error: profileError,
  } = await supabase
    .from('profiles')
    .select('id, full_name, email, role, status')
    .eq('id', user.id)
    .single();

  if (profileError || !profile) {
    throw new Error(
      'Unable to retrieve your account profile.'
    );
  }

  if (
    profile.status === 'pending'
  ) {
    throw new Error(
      'Your account is pending administrator approval.'
    );
  }

  if (profile.role !== 'government') {
    throw new Error(
      'This account is not authorized for Government access.'
    );
  }

  if (profile.status !== 'approved') {
    throw new Error(
      'Your Government account is not approved.'
    );
  }

  // Verify Government authorization through Flask

  await liveApi.government.verify();

  return {
    id: user.id,
    fullName: profile.full_name,
    email: user.email || profile.email || '',
    role: 'government',
    organization: 'Government Authority',
    jurisdiction: 'Not assigned',
    volunteerActive: false,
  };
}


async function getCitizenUser(): Promise<UserAccount> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error('No valid authenticated user found.');
  }

  const { data: profile, error: profileError } =
    await supabase
      .from('profiles')
      .select('id, full_name, email, role, status')
      .eq('id', user.id)
      .single();

  if (profileError || !profile) {
    throw new Error('Unable to retrieve your account profile.');
  }

  if (profile.status !== 'approved') {
    throw new Error('Your account is not approved.');
  }

  if (
    profile.role !== 'citizen' &&
    !(
      profile.role === 'government' &&
      user.id === DUAL_PORTAL_USER_ID
    )
  ) {
    throw new Error('This account is not authorized for Citizen access.');
  }

  await requestLiveApi<unknown>('/citizen/report-options');

  return {
    id: user.id,
    fullName: profile.full_name,
    email: user.email || profile.email || '',
    role: 'citizen',
    organization: 'Community Reporting Portal',
    jurisdiction: 'Not assigned',
    volunteerActive: false,
  };
}

export const authService = {

  // GOVERNMENT REGISTRATION

  async registerGovernment(
    input: GovernmentRegistrationInput
  ): Promise<void> {

    const fullName = input.fullName.trim();

    const organization =
      input.organization.trim();

    const mobile = input.mobile.trim();

    const email =
      input.email.trim().toLowerCase();

    // Validate full name

    if (!fullName || fullName.length > 150) {
      throw new Error(
        'Please enter a valid full name.'
      );
    }

    // Validate organization

    if (
      !organization ||
      organization.length > 200
    ) {
      throw new Error(
        'Please enter a valid organization or agency.'
      );
    }

    // Corrected mobile number validation

    if (!/^[+]?[0-9]{10,15}$/.test(mobile)) {
      throw new Error(
        'Please enter a valid mobile number.'
      );
    }

    // Corrected email validation

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error(
        'Please enter a valid email address.'
      );
    }

    // Validate password

    if (input.password.length < 8) {
      throw new Error(
        'Password must contain at least 8 characters.'
      );
    }

    // Validate password confirmation

    if (
      input.password !== input.confirmPassword
    ) {
      throw new Error(
        'Passwords do not match.'
      );
    }

    // Ensure no existing authenticated session

    const {
      data: { session: existingSession },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      throw new Error(
        'Unable to verify the current session. Please try again.'
      );
    }

    if (existingSession) {
      throw new Error(
        'Please sign out before registering a new account.'
      );
    }

    // Create Supabase authentication account

    const { data, error } =
      await supabase.auth.signUp({
        email,
        password: input.password,

        options: {
          data: {
            full_name: fullName,
            organization: organization,
            mobile_number: mobile,
            requested_role: 'government',
          },
        },
      });

    if (error) {
      throw new Error(error.message);
    }

    // Prevent registration from creating
    // an operational login session

    if (data.session) {

      const { error: signOutError } =
        await supabase.auth.signOut({
          scope: 'local',
        });

      if (signOutError) {
        throw new Error(
          'Registration submitted, but session cleanup failed. Please sign out before continuing.'
        );
      }
    }
  },

  // GOVERNMENT LOGIN

  async loginGovernment(
    email: string,
    password: string
  ): Promise<UserAccount> {

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

    if (error || !data.session) {
      throw new Error(
        error?.message ||
        'Government authentication failed.'
      );
    }

    try {

      const verified = await getGovernmentUser();
      rememberPortal(verified.id, 'government');
      return verified;

    } catch (error) {

      await supabase.auth.signOut({
        scope: 'local',
      });

      throw error;
    }
  },


  async loginCitizen(
    email: string,
    password: string
  ): Promise<UserAccount> {
    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

    if (error || !data.session) {
      throw new Error(
        error?.message || 'Citizen authentication failed.'
      );
    }

    try {
      const verified = await getCitizenUser();
      rememberPortal(verified.id, 'citizen');
      return verified;
    } catch (error) {
      await supabase.auth.signOut({ scope: 'local' });
      throw error;
    }
  },

  // RESTORE EXISTING SESSION

  async restoreSession(): Promise<UserAccount | null> {

    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      return null;
    }

    try {

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role, status')
          .eq('id', session.user.id)
          .single();

      if (profileError || profile?.status !== 'approved') {
        throw new Error('Account access denied.');
      }

      if (profile.role === 'government') {
        const selectedPortal =
          sessionStorage.getItem(PORTAL_SESSION_KEY);

        if (
          session.user.id === DUAL_PORTAL_USER_ID &&
          selectedPortal === `${session.user.id}:citizen`
        ) {
          return await getCitizenUser();
        }

        return await getGovernmentUser();
      }

      if (profile.role === 'citizen') {
        return await getCitizenUser();
      }

      throw new Error('Account role is not enabled.');

    } catch {

      await supabase.auth.signOut({
        scope: 'local',
      });

      return null;
    }
  },

  // LOGOUT

  async logout(): Promise<void> {

    sessionStorage.removeItem(PORTAL_SESSION_KEY);

    const { error } =
      await supabase.auth.signOut({
        scope: 'local',
      });

    if (error) {
      throw new Error(
        'Unable to sign out successfully.'
      );
    }
  },
};