import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmailFormat } from '../../firebase/authErrors';
import { api } from '../../services/api';

export function ForgotPasswordPage() {
  const { firebaseReady } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [serverNote, setServerNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerNote('');
    setErrorMsg('');

    const emailErr = validateEmailFormat(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.forgotPassword(email);
      setServerNote(res.message);
      showToast({ type: 'success', title: 'Password reset email dispatched' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Please check your email and try again.';
      setErrorMsg(msg);
      showToast({
        type: 'error',
        title: 'Request failed',
        message: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-14">
        <div className="w-full max-w-md border border-[#252820]/15 bg-[#FAF6EA] rounded-2xl p-8">
          <h1 className="font-serif text-3xl font-bold text-[#173D30]">Password Recovery</h1>
          <p className="text-sm text-[#252820]/70 mt-1.5">
            Enter your registered email address to receive a Firebase Authentication password reset
            link.
          </p>

          {!firebaseReady && (
            <div className="mt-4 p-3 rounded-lg border border-[#E98A51]/40 bg-white text-xs text-[#252820]/85">
              Firebase configuration is missing. Verify{' '}
              <code className="font-mono">firebase-applet-config.json</code> or{' '}
              <code className="font-mono">VITE_FIREBASE_*</code> variables to send reset emails.
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B] leading-relaxed"
            >
              {errorMsg}
            </div>
          )}

          {serverNote && (
            <div className="mt-4 p-3 rounded-lg border border-[#173D30]/25 bg-white text-xs text-[#252820]/85 leading-relaxed">
              {serverNote}
            </div>
          )}

          <form onSubmit={handleRequest} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-sm font-medium mb-1">
                Registered Email
              </label>
              <input
                id="reset-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !firebaseReady}
              className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold disabled:opacity-50"
            >
              {submitting ? 'Sending...' : 'Send Reset Email'}
            </button>
          </form>

          <p className="mt-5 text-xs text-center">
            <Link to="/login" className="font-semibold text-[#173D30] hover:underline">
              Back to Sign In
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
