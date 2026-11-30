import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { Footer } from '../../components/layout/Footer';
import { getDashboardHomePath, PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmailFormat } from '../../firebase/authErrors';
import { api } from '../../services/api';

export function LoginPage() {
  const { user, loading, needsProfileSetup, setUser, firebaseReady, authError, clearAuthError } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loading && user) {
    return <Navigate to={getDashboardHomePath(user.role)} replace />;
  }

  if (!loading && needsProfileSetup) {
    return <Navigate to="/complete-profile" replace />;
  }

  const displayedError = errorMsg || authError || '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    clearAuthError();

    const emailErr = validateEmailFormat(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.login({ email, password });
      if (res.needsProfileSetup || !res.user) {
        showToast({
          type: 'info',
          title: 'Credentials verified',
          message: 'Complete your MEALBRIDGE profile to enter your workspace.',
        });
        navigate('/complete-profile', { replace: true });
        return;
      }
      setUser(res.user);
      showToast({ type: 'success', title: `Welcome back, ${res.user.name}` });
      navigate(getDashboardHomePath(res.user.role), { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    clearAuthError();
    setGoogleSubmitting(true);
    try {
      const res = await api.loginWithGoogle();
      if (res.redirected) {
        return;
      }
      if (res.needsProfileSetup || !res.user) {
        showToast({
          type: 'info',
          title: 'Google account verified',
          message: 'Select your role and complete your MEALBRIDGE profile to continue.',
        });
        navigate('/complete-profile', { replace: true });
        return;
      }
      setUser(res.user);
      showToast({ type: 'success', title: `Welcome back, ${res.user.name}` });
      navigate(getDashboardHomePath(res.user.role), { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md border border-[#252820]/15 bg-[#FAF6EA] rounded-2xl p-8">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51]">
            Member Access
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#173D30] mt-1">Sign In</h1>
          <p className="text-sm text-[#252820]/70 mt-1.5">
            Access your Donor, NGO, or Volunteer workspace.
          </p>

          {!firebaseReady && (
            <div className="mt-4 p-3 rounded-lg border border-[#E98A51]/40 bg-white text-xs text-[#252820]/85 leading-relaxed">
              Firebase configuration is missing. Verify{' '}
              <code className="font-mono">firebase-applet-config.json</code> or{' '}
              <code className="font-mono">VITE_FIREBASE_*</code> environment variables before
              signing in.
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
              onClick={() => void handleGoogleSignIn()}
              disabled={!firebaseReady || submitting}
              loading={googleSubmitting}
              label="Continue with Google"
            />
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-[#252820]/50">
            <span className="h-px flex-1 bg-[#252820]/12" />
            <span>or sign in with email</span>
            <span className="h-px flex-1 bg-[#252820]/12" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium mb-1">
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@organization.org"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg focus:outline-none focus:border-[#173D30]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="login-password" className="block text-sm font-medium">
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
                  id="login-password"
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
              disabled={submitting || googleSubmitting || !firebaseReady}
              className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#252820]/10 text-xs text-[#252820]/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span>New to MEALBRIDGE?</span>
              <Link to="/register" className="font-semibold text-[#173D30] hover:underline">
                Create an account
              </Link>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <Link to="/register?role=donor" className="font-medium text-[#173D30] hover:underline">
                Register as Food Donor
              </Link>
              <Link
                to="/register?role=ngo"
                className="font-semibold text-[#173D30] bg-[#D9F078]/60 px-2.5 py-1 rounded-md hover:bg-[#D9F078] transition-colors"
              >
                Register as NGO
              </Link>
              <Link
                to="/register?role=volunteer"
                className="font-medium text-[#173D30] hover:underline"
              >
                Register as Volunteer
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
