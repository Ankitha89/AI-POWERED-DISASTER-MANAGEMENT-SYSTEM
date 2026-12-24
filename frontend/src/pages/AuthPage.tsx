import React, { useState, useRef } from 'react';

import {
  ArrowRight,
  ShieldAlert,
  UserCheck,
  Info,
  CheckCircle2,
} from 'lucide-react';

import { ROLE_CONFIGS } from '../config/roles';
import { useApp } from '../context/AppContext';
import { authService } from '../services/authService';
import type { UserRole } from '../types/disaster';

export const AuthPage: React.FC = () => {
  const { loginGovernment, loginCitizen, authLoading } = useApp();

  const [busy, setBusy] = useState(false);

  const requestLock = useRef(false);

  const [mode, setMode] =
    useState<'login' | 'register'>('login');

  const [selectedRole, setSelectedRole] =
    useState<UserRole>('government');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const roleCfg = ROLE_CONFIGS[selectedRole];

  const isGovernment = selectedRole === 'government';

  const isRegister = mode === 'register';
  const isCitizen = selectedRole === 'citizen';
  const canAuthenticate =
    isGovernment || (isCitizen && !isRegister);

  const isDisabled = busy || authLoading;

  const changeMode = (
    nextMode: 'login' | 'register'
  ) => {
    if (requestLock.current || isDisabled) return;

    setMode(nextMode);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const changeRole = (role: UserRole) => {
    if (requestLock.current || isDisabled) return;

    setSelectedRole(role);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    if (
      requestLock.current ||
      isDisabled ||
      !canAuthenticate
    ) {
      return;
    }

    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError(
        'Please enter both email address and password.'
      );
      return;
    }

    requestLock.current = true;
    setBusy(true);

    try {
      if (isRegister) {
        await authService.registerGovernment({
          fullName,
          organization,
          mobile,
          email,
          password,
          confirmPassword,
        });

        setSuccess(
          'Registration request submitted. If a new account was created, complete email verification if required and wait for administrator approval before signing in.'
        );

        setFullName('');
        setOrganization('');
        setMobile('');
        setPassword('');
        setConfirmPassword('');

        setMode('login');

      } else {
        if (isCitizen) {
          await loginCitizen(email, password);
        } else {
          await loginGovernment(email, password);
        }
      }

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isRegister
            ? 'Registration failed.'
            : 'Login failed.'
      );

    } finally {
      requestLock.current = false;
      setBusy(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm border ' +
    'border-[#DCE6F2] rounded-lg ' +
    'focus:outline-2 focus:outline-[#2563EB] ' +
    'disabled:bg-slate-50 disabled:opacity-60';

  const labelClass =
    'block text-xs font-medium text-[#334E68] mb-1';

  return (
    <div className="min-h-screen bg-[#F4F8FC]
      flex items-center justify-center
      p-4 sm:p-6 lg:p-10">

      <div className="w-full max-w-5xl bg-white
        border border-[#DCE6F2] rounded-2xl
        overflow-hidden grid grid-cols-1
        lg:grid-cols-12">

        {/* LEFT COMMAND BRIEF */}

        <div className="lg:col-span-5 bg-[#0B1F3A]
          text-white p-8 flex flex-col
          justify-between">

          <div>

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-xl
                bg-[#2563EB] flex items-center
                justify-center shrink-0">

                <ShieldAlert
                  className="w-5 h-5 text-white"
                  aria-hidden="true"
                />

              </div>

              <span
                className="font-display font-bold
                  text-lg tracking-tight"
                style={{ color: '#FFFFFF' }}
              >
                Disaster Command
              </span>

            </div>

            <h1
              className="mt-8 text-2xl font-bold
                leading-snug font-display"
              style={{ color: '#FFFFFF' }}
            >
              AI-Powered Multi-Disaster Monitoring
              and Dynamic Resource Allocation System
            </h1>

            <p className="mt-3 text-sm text-[#CBD5E1]
              leading-relaxed">

              Unified coordination portal connecting
              emergency authorities, NGOs, citizens
              and volunteers, and funding bodies
              across active response sectors.

            </p>

          </div>

          <div className="mt-8 pt-6
            border-t border-[#163661] space-y-3">

            <p className="text-xs font-semibold
              text-[#93C5FD]">

              Selected Role Access Scope · {roleCfg.label}

            </p>

            <p className="text-xs text-[#E2E8F0]
              leading-relaxed">

              {roleCfg.description}

            </p>

            <p className="text-[11px] font-mono
              text-[#93C5FD]">

              {isGovernment
                ? '4 operational modules · 8 module previews'
                : isCitizen
                  ? 'Live ground reporting and verification tracking'
                  : 'Portal integration planned for the next phase'}

            </p>

          </div>

        </div>

        {/* RIGHT AUTHENTICATION FORM */}

        <div className="lg:col-span-7
          p-6 sm:p-8 lg:p-10">

          <div className="flex flex-wrap
            items-center justify-between gap-4
            pb-6 border-b border-[#E6EEF8]">

            <div>

              <h2 className="text-xl font-bold
                text-[#0B1F3A] font-display">

                {isRegister
                  ? 'Register New Account'
                  : 'Sign in to Operations'}

              </h2>

              <p className="mt-1 text-xs
                text-[#5B7290]">

                Select your operational role and
                enter credentials below.

              </p>

            </div>

            {/* SIGN IN / REGISTER TOGGLE */}

            <div className="flex items-center gap-1
              p-1 bg-[#F4F8FC] border
              border-[#DCE6F2] rounded-lg">

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => changeMode('login')}
                className={`px-3 py-1.5 text-xs
                  font-semibold rounded-md
                  transition-colors ${
                    !isRegister
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-[#4A6282] hover:text-[#0B1F3A]'
                  }`}
              >
                Sign In
              </button>

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => changeMode('register')}
                className={`px-3 py-1.5 text-xs
                  font-semibold rounded-md
                  transition-colors ${
                    isRegister
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-[#4A6282] hover:text-[#0B1F3A]'
                  }`}
              >
                Register
              </button>

            </div>

          </div>

          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-5"
          >

            {/* ROLE SELECTION */}

            <div>

              <label className="block text-xs
                font-semibold text-[#0B1F3A] mb-2">

                Select User Role

              </label>

              <div className="grid grid-cols-1
                sm:grid-cols-2 gap-2.5">

                {Object.values(ROLE_CONFIGS).map(
                  (role) => {
                    const active =
                      selectedRole === role.id;

                    return (
                      <button
                        key={role.id}
                        type="button"
                        disabled={isDisabled}
                        aria-pressed={active}
                        onClick={() =>
                          changeRole(role.id)
                        }
                        className={`p-3 text-left
                          rounded-lg border
                          transition-colors ${
                            active
                              ? 'bg-[#EBF3FB] border-[#2563EB] text-[#0B1F3A]'
                              : 'bg-white border-[#DCE6F2] text-[#334E68] hover:border-[#93C5FD]'
                          }`}
                      >

                        <div className="flex items-center
                          justify-between gap-2">

                          <span className="text-xs
                            font-semibold">

                            {role.label}

                          </span>

                          {active && (
                            <UserCheck
                              className="w-3.5 h-3.5
                                text-[#2563EB]"
                            />
                          )}

                        </div>

                        <p className="mt-1 text-[11px]
                          text-[#5B7290] truncate">

                          {role.defaultOrg}

                        </p>

                      </button>
                    );
                  }
                )}

              </div>

            </div>

            {/* UNAVAILABLE ROLE NOTICE */}

            {!canAuthenticate && (
              <div className="flex items-start gap-3
                p-4 rounded-lg border
                border-[#DCE6F2] bg-[#F4F8FC]">

                <Info className="w-5 h-5
                  text-[#4A6282] shrink-0" />

                <div>

                  <p className="text-sm font-semibold
                    text-[#0B1F3A]">

                    {isRegister
                      ? 'Registration Unavailable'
                      : 'Sign In Unavailable'}

                  </p>

                  <p className="mt-1 text-xs
                    text-[#5B7290] leading-relaxed">

                    {roleCfg.label} portal will be
                    integrated in the next development
                    phase.

                  </p>

                </div>

              </div>
            )}

            {/* GOVERNMENT FORM */}

            {canAuthenticate && (
              <>

                {/* REGISTRATION DETAILS */}

                {isRegister && (
                  <div className="grid grid-cols-1
                    sm:grid-cols-2 gap-4">

                    <div>

                      <label
                        htmlFor="auth-fullname"
                        className={labelClass}
                      >
                        Full Name
                      </label>

                      <input
                        id="auth-fullname"
                        type="text"
                        value={fullName}
                        onChange={(e) =>
                          setFullName(e.target.value)
                        }
                        placeholder="Enter full name"
                        autoComplete="name"
                        maxLength={150}
                        disabled={isDisabled}
                        required
                        className={inputClass}
                      />

                    </div>

                    <div>

                      <label
                        htmlFor="auth-org"
                        className={labelClass}
                      >
                        Organization / Agency
                      </label>

                      <input
                        id="auth-org"
                        type="text"
                        value={organization}
                        onChange={(e) =>
                          setOrganization(e.target.value)
                        }
                        placeholder={roleCfg.defaultOrg}
                        autoComplete="organization"
                        maxLength={200}
                        disabled={isDisabled}
                        required
                        className={inputClass}
                      />

                    </div>

                    <div>

                      <label
                        htmlFor="auth-mobile"
                        className={labelClass}
                      >
                        Mobile Number
                      </label>

                      <input
                        id="auth-mobile"
                        type="tel"
                        value={mobile}
                        onChange={(e) =>
                          setMobile(e.target.value)
                        }
                        placeholder="Enter mobile number"
                        autoComplete="tel"
                        maxLength={16}
                        disabled={isDisabled}
                        required
                        className={inputClass}
                      />

                    </div>

                  </div>
                )}

                {/* EMAIL AND PASSWORD */}

                <div className="grid grid-cols-1
                  sm:grid-cols-2 gap-4">

                  <div>

                    <label
                      htmlFor="auth-email"
                      className={labelClass}
                    >
                      {isCitizen ? 'Email Address' : 'Official Email'}
                    </label>

                    <input
                      id="auth-email"
                      type="email"
                      value={email}
                      onChange={(e) =>
                        setEmail(e.target.value)
                      }
                      placeholder={roleCfg.defaultEmail}
                      autoComplete="email"
                      disabled={isDisabled}
                      required
                      className={inputClass}
                    />

                  </div>

                  <div>

                    <label
                      htmlFor="auth-password"
                      className={labelClass}
                    >
                      Password
                    </label>

                    <input
                      id="auth-password"
                      type="password"
                      value={password}
                      onChange={(e) =>
                        setPassword(e.target.value)
                      }
                      placeholder={
                        isRegister
                          ? 'Minimum 8 characters'
                          : 'Enter password'
                      }
                      autoComplete={
                        isRegister
                          ? 'new-password'
                          : 'current-password'
                      }
                      minLength={
                        isRegister ? 8 : undefined
                      }
                      disabled={isDisabled}
                      required
                      className={inputClass}
                    />

                  </div>

                  {isRegister && (
                    <div>

                      <label
                        htmlFor="auth-confirm-password"
                        className={labelClass}
                      >
                        Confirm Password
                      </label>

                      <input
                        id="auth-confirm-password"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(
                            e.target.value
                          )
                        }
                        placeholder="Re-enter password"
                        autoComplete="new-password"
                        minLength={8}
                        disabled={isDisabled}
                        required
                        className={inputClass}
                      />

                    </div>
                  )}

                </div>

                {/* GOVERNMENT ACCESS NOTICE */}

                <div className="flex items-start gap-2
                  p-3 bg-[#F4F8FC] border
                  border-[#DCE6F2] rounded-lg">

                  <ShieldAlert className="w-4 h-4
                    text-[#4A6282] shrink-0 mt-0.5" />

                  <p className="text-xs
                    text-[#5B7290] leading-relaxed">

                    {isRegister
                      ? 'Government access requires administrator approval. Registration does not automatically grant government privileges.'
                      : isCitizen
                        ? 'Only approved Citizen accounts can submit and track reports.'
                        : 'Only approved Government accounts can access the operational dashboard.'}

                  </p>

                </div>

              </>
            )}

            {/* SUCCESS MESSAGE */}

            {success && (
              <div
                role="status"
                className="flex items-start gap-2
                  p-3 rounded-lg bg-emerald-50
                  border border-emerald-200"
              >

                <CheckCircle2 className="w-5 h-5
                  text-emerald-600 shrink-0" />

                <p className="text-xs
                  text-emerald-800 leading-relaxed">

                  {success}

                </p>

              </div>
            )}

            {/* ERROR MESSAGE */}

            {error && (
              <p
                className="text-xs font-medium
                  text-[#B91C1C] bg-red-50
                  border border-red-200
                  p-3 rounded-lg"
                role="alert"
              >
                {error}
              </p>
            )}

            {/* SUBMIT BUTTON */}

            <div className="flex flex-wrap
              items-center gap-3 pt-2">

              <button
                type="submit"
                disabled={
                  isDisabled || !canAuthenticate
                }
                className="inline-flex items-center
                  gap-2 px-5 py-2.5 text-sm
                  font-semibold text-white
                  bg-[#0B1F3A] hover:bg-[#163661]
                  rounded-lg transition-colors
                  disabled:bg-slate-300
                  disabled:text-slate-500
                  disabled:cursor-not-allowed"
              >

                <span>
                  {!canAuthenticate
                    ? isRegister
                      ? 'Registration Unavailable'
                      : 'Sign In Unavailable'
                    : busy
                      ? isRegister
                        ? 'Submitting Request...'
                        : 'Signing in...'
                      : authLoading
                        ? 'Please wait...'
                        : isRegister
                          ? 'Register Account'
                          : (isCitizen ? 'Sign In to Citizen Portal' : 'Sign In to Dashboard')}
                </span>

                {canAuthenticate && (
                  <ArrowRight className="w-4 h-4" />
                )}

              </button>

            </div>

          </form>

        </div>

      </div>

    </div>
  );
};