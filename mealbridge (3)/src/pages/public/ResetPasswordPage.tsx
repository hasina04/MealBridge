import { Eye, EyeOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validatePasswordStrength } from '../../firebase/authErrors';
import { api } from '../../services/api';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get('oobCode') || '';
  const { firebaseReady } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(Boolean(oobCode));
  const [accountEmail, setAccountEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!oobCode || !firebaseReady) {
      setVerifying(false);
      return;
    }

    let cancelled = false;
    setVerifying(true);
    setErrorMsg('');

    void api
      .verifyPasswordReset(oobCode)
      .then((res) => {
        if (!cancelled) {
          setAccountEmail(res.email);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error ? err.message : 'Invalid or expired password reset link.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });

    return () => {
      cancelled = true;
    };
  }, [oobCode, firebaseReady]);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const passwordErr = validatePasswordStrength(newPassword);
    if (passwordErr) {
      setErrorMsg(passwordErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.confirmPasswordResetCode(oobCode, newPassword);
      setCompleted(true);
      showToast({
        type: 'success',
        title: 'Password updated',
        message: 'You can now sign in with your new password.',
      });
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md border border-[#252820]/15 bg-[#FAF6EA] rounded-2xl p-8">
          <h1 className="font-serif text-3xl font-bold text-[#173D30]">Reset Password</h1>

          {!oobCode ? (
            <div className="mt-4 space-y-4">
              <p className="text-sm text-[#252820]/75 leading-relaxed">
                No password reset code was provided in this URL. Request a fresh password reset
                email first.
              </p>
              <Link
                to="/forgot-password"
                className="inline-block w-full text-center py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold"
              >
                Request Reset Email
              </Link>
            </div>
          ) : verifying ? (
            <p className="mt-4 text-sm text-[#252820]/75">Verifying reset link...</p>
          ) : completed ? (
            <div className="mt-4 space-y-4">
              <div className="p-3 rounded-lg border border-[#173D30]/25 bg-white text-xs text-[#173D30] font-medium">
                Your password has been reset successfully. Redirecting to Sign In...
              </div>
              <Link
                to="/login"
                className="inline-block w-full text-center py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold"
              >
                Go to Sign In
              </Link>
            </div>
          ) : (
            <>
              {accountEmail && (
                <p className="text-xs text-[#252820]/75 mt-1.5">
                  Setting a new password for <strong className="font-semibold">{accountEmail}</strong>
                </p>
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-4 p-3 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B]"
                >
                  {errorMsg}
                </div>
              )}

              {accountEmail ? (
                <form onSubmit={handleReset} noValidate className="mt-5 space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      New Password (8+ chars, letters &amp; numbers)
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-3 py-2.5 pr-10 text-sm bg-white border border-[#252820]/20 rounded-lg"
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
                  <div>
                    <label className="block text-sm font-medium mb-1">Confirm New Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold disabled:opacity-50"
                  >
                    {submitting ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              ) : (
                <p className="mt-5 text-xs text-center">
                  <Link to="/forgot-password" className="font-semibold text-[#173D30] hover:underline">
                    Request a new reset link
                  </Link>
                </p>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
