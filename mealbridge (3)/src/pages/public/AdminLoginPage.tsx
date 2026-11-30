import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { Footer } from '../../components/layout/Footer';
import { getDashboardHomePath, PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmailFormat } from '../../firebase/authErrors';
import { api } from '../../services/api';

const AUTHORIZED_ADMIN_EMAIL = 'banu20986@gmail.com';

export function AdminLoginPage() {
  const { user, loading, setUser, logout, firebaseReady, authError, clearAuthError } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [activatingSession, setActivatingSession] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loading && user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const displayedError = errorMsg || authError || '';
  const canActivateExistingSession =
    !loading &&
    Boolean(user) &&
    user?.role !== 'admin' &&
    user?.email.trim().toLowerCase() === AUTHORIZED_ADMIN_EMAIL;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    clearAuthError();

    const emailErr = validateEmailFormat(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your administrator password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.adminLogin({ email, password });
      setUser(res.user);
      showToast({ type: 'success', title: 'Administrator signed in' });
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Admin authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setErrorMsg('');
    clearAuthError();
    setGoogleSubmitting(true);
    try {
      const res = await api.adminLoginWithGoogle();
      if (res.redirected) {
        return;
      }
      if (res.user) {
        setUser(res.user);
        showToast({
          type: 'success',
          title: `Welcome, ${res.user.name}`,
          message: 'Administrator workspace activated.',
        });
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google administrator sign-in failed.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleActivateCurrentAdminSession = async () => {
    setErrorMsg('');
    clearAuthError();
    setActivatingSession(true);
    try {
      const res = await api.bootstrapAdminFromSession();
      setUser(res.user);
      showToast({
        type: 'success',
        title: 'Administrator access activated',
      });
      navigate('/admin', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not activate administrator access.');
    } finally {
      setActivatingSession(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md border border-[#173D30]/25 bg-[#FAF6EA] rounded-2xl p-8">
          <div className="flex items-center gap-2 text-[#173D30] text-xs font-semibold tracking-wider uppercase">
            <LockKeyhole className="w-4 h-4" />
            <span>Protected Governance Portal</span>
          </div>
          <h1 className="font-serif text-3xl font-bold text-[#173D30] mt-2">
            Administrator Sign In
          </h1>
          <p className="text-xs text-[#252820]/70 mt-1.5 leading-relaxed">
            Sign in or set up your MEALBRIDGE Administrator workspace with Google or verified
            administrator credentials.
          </p>

          {!loading && user && user.role !== 'admin' && (
            <div className="mt-4 p-3.5 rounded-xl border border-[#173D30]/20 bg-white text-xs text-[#252820]/85 space-y-2.5">
              <p>
                Signed in as <strong className="font-semibold">{user.email}</strong> ({user.role}).
                {canActivateExistingSession
                  ? ' This account is authorized for platform administration.'
                  : ' Sign out to switch to an administrator account, or return to your workspace.'}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {canActivateExistingSession && (
                  <button
                    type="button"
                    disabled={activatingSession}
                    onClick={() => void handleActivateCurrentAdminSession()}
                    className="px-3 py-1.5 rounded-lg bg-[#173D30] text-[#F5EEDB] font-semibold hover:bg-[#173D30]/90 disabled:opacity-50"
                  >
                    {activatingSession ? 'Activating...' : 'Open Admin Portal'}
                  </button>
                )}
                <Link
                  to={getDashboardHomePath(user.role)}
                  className="font-semibold text-[#173D30] hover:underline"
                >
                  Open {user.role} Workspace
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="font-semibold text-[#991B1B] hover:underline"
                >
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {!firebaseReady && (
            <div className="mt-4 p-3.5 rounded-xl border border-[#E98A51]/40 bg-white text-xs text-[#252820]/85">
              Firebase configuration is missing. Verify{' '}
              <code className="font-mono">firebase-applet-config.json</code> or{' '}
              <code className="font-mono">VITE_FIREBASE_*</code> variables to authenticate.
            </div>
          )}

          {displayedError && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B] leading-relaxed"
            >
              {displayedError}
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton
              onClick={() => void handleGoogleAdminSignIn()}
              disabled={!firebaseReady || submitting || activatingSession}
              loading={googleSubmitting}
              label="Continue with Google as Administrator"
            />
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-[#252820]/50">
            <span className="h-px flex-1 bg-[#252820]/12" />
            <span>or sign in with email</span>
            <span className="h-px flex-1 bg-[#252820]/12" />
          </div>

          <form onSubmit={handleLogin} noValidate className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium mb-1">
                Administrator Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@organization.org"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="admin-password" className="block text-sm font-medium">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#173D30] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 pr-10 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#252820]/60 hover:text-[#173D30]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={submitting || googleSubmitting || activatingSession || !firebaseReady}
              className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Verifying Administrator Access...' : 'Sign In as Administrator'}
            </button>
          </form>

          <p className="mt-5 pt-4 border-t border-[#252820]/10 text-xs text-[#252820]/70 text-center">
            Looking for Donor, NGO, or Volunteer access?{' '}
            <Link to="/login" className="font-semibold text-[#173D30] hover:underline">
              Member Sign In
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
