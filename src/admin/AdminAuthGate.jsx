import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  LogOut,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import BrandMark from '../components/BrandMark/BrandMark';
import {
  logUnauthorizedAccessAttempt,
  signInWithGoogle,
  signOutAdmin,
} from './api';

function GoogleEmblem() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export default function AdminAuthGate({
  checking,
  configured,
  user,
  profile,
  authError,
  onRefreshSession,
  onExitAdmin,
}) {
  const [redirecting, setRedirecting] = useState(false);
  const [serverError, setServerError] = useState('');
  const loggedUnauthorizedRef = useRef('');

  useEffect(() => {
    if (!checking && user && !profile && loggedUnauthorizedRef.current !== user.id) {
      loggedUnauthorizedRef.current = user.id;
      logUnauthorizedAccessAttempt();
    }
  }, [checking, user, profile]);

  const handleGoogleLogin = async () => {
    setServerError('');
    setRedirecting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setServerError(err?.message || 'Unable to start Google Sign-In.');
      setRedirecting(false);
    }
  };

  if (checking) {
    return (
      <div className="adm-auth">
        <div className="adm-auth__card">
          <div className="adm-auth__head">
            <BrandMark variant="light" compact />
            <span className="adm-auth__eyebrow">EXECUTIVE ADMIN CONSOLE</span>
          </div>
          <div className="adm-auth__body">
            <p className="adm-auth__sub">Verifying Supabase Google session...</p>
          </div>
        </div>
      </div>
    );
  }

  // Signed in with Google, but not an authorized admin — show clean Unauthorized screen (no internal SQL/table disclosure)
  if (user && !profile) {
    return (
      <div className="adm-auth">
        <div className="adm-auth__card">
          <div className="adm-auth__head">
            <BrandMark variant="light" compact />
            <span className="adm-auth__eyebrow">ACCESS DENIED</span>
          </div>
          <div className="adm-auth__body">
            <div className="adm-restricted__head">
              <ShieldAlert size={22} className="adm-gold-icon" />
              <h1 className="adm-auth__title">Unauthorized</h1>
            </div>
            <p className="adm-auth__sub">
              <strong>{user.email}</strong> is not authorized to access this admin console. Please
              sign in with an authorized administrator account or contact the Super Admin.
            </p>

            <button
              type="button"
              className="adm-btn adm-btn--dark adm-btn--full"
              onClick={async () => {
                await signOutAdmin();
                await onRefreshSession?.();
              }}
            >
              <LogOut size={15} />
              <span>Sign Out &amp; Switch Account</span>
            </button>

            <button type="button" className="adm-auth__back" onClick={onExitAdmin}>
              <ArrowLeft size={14} />
              <span>Return to Public Website</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Google Sign-In Gate
  return (
    <div className="adm-auth">
      <div className="adm-auth__card">
        <div className="adm-auth__head">
          <BrandMark variant="light" compact />
          <span className="adm-auth__eyebrow">EXECUTIVE ADMIN CONSOLE</span>
        </div>

        <div className="adm-auth__body">
          <h1 className="adm-auth__title">Admin Sign In</h1>
          <p className="adm-auth__sub">
            Sign in with your authorized Google account. Protected by Supabase Auth and
            database-level role permissions.
          </p>

          {!configured && (
            <div className="adm-notice">
              Admin authentication service is currently unavailable. Please contact the system
              administrator.
            </div>
          )}

          {serverError && (
            <p className="adm-err" style={{ marginBottom: 14 }}>
              {serverError}
            </p>
          )}

          <button
            type="button"
            className="adm-google-btn"
            disabled={!configured || redirecting}
            onClick={handleGoogleLogin}
          >
            <GoogleEmblem />
            <span>{redirecting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
          </button>

          <p className="adm-auth__footnote">
            <ShieldCheck size={14} />
            <span>Only allowlisted admin Google accounts can access this dashboard</span>
          </p>

          <button type="button" className="adm-auth__back" onClick={onExitAdmin}>
            <ArrowLeft size={14} />
            <span>Return to Live Website</span>
          </button>
        </div>
      </div>
    </div>
  );
}
