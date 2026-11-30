import { Eye, EyeOff } from 'lucide-react';
import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { GoogleSignInButton } from '../../components/common/GoogleSignInButton';
import { Footer } from '../../components/layout/Footer';
import { getDashboardHomePath, PublicNavbar } from '../../components/layout/PublicNavbar';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmailFormat, validatePasswordStrength } from '../../firebase/authErrors';
import { api } from '../../services/api';

type PublicRole = 'donor' | 'ngo' | 'volunteer';

const DONOR_TYPES = [
  'Restaurant',
  'Hotel',
  'Bakery',
  'Event Caterer',
  'College Canteen',
  'Food Business',
];

const NGO_TYPES = [
  'Orphanage',
  'Old Age Home',
  'Charity',
  'Community Organization',
  'Community Kitchen',
  'Shelter / Relief Center',
  'NGO / Charitable Trust',
  'Authorized Food Distributor',
];

const ALLOWED_DOC_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRoleParam = searchParams.get('role');
  const initialRole: PublicRole =
    initialRoleParam === 'ngo' || initialRoleParam === 'volunteer' ? initialRoleParam : 'donor';

  const { user, loading, needsProfileSetup, setUser, firebaseReady, clearAuthError } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [role, setRole] = useState<PublicRole>(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [organizationType, setOrganizationType] = useState(
    initialRole === 'ngo' ? NGO_TYPES[0] : DONOR_TYPES[0]
  );
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [serviceArea, setServiceArea] = useState('');
  const [ngoRegistrationNumber, setNgoRegistrationNumber] = useState('');
  const [beneficiaryCount, setBeneficiaryCount] = useState('');
  const [verificationDetails, setVerificationDetails] = useState('');
  const [verificationFile, setVerificationFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!loading && user) {
    return <Navigate to={getDashboardHomePath(user.role)} replace />;
  }

  if (!loading && needsProfileSetup) {
    return <Navigate to="/complete-profile" replace />;
  }

  const handleRoleSwitch = (nextRole: PublicRole) => {
    setRole(nextRole);
    if (nextRole === 'donor') setOrganizationType(DONOR_TYPES[0]);
    if (nextRole === 'ngo') setOrganizationType(NGO_TYPES[0]);
    if (nextRole === 'volunteer') setOrganizationType('Volunteer Partner');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    clearAuthError();

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    const emailErr = validateEmailFormat(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }

    const passwordErr = validatePasswordStrength(password);
    if (passwordErr) {
      setErrorMsg(passwordErr);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    if (!phone.trim() || phone.replace(/\D/g, '').length < 7) {
      setErrorMsg('Please enter a valid mobile or contact phone number (at least 7 digits).');
      return;
    }

    if (role !== 'volunteer' && !organizationName.trim()) {
      setErrorMsg(
        role === 'ngo' ? 'NGO Name is required.' : 'Organization or business name is required.'
      );
      return;
    }

    if (!address.trim()) {
      setErrorMsg(role === 'ngo' ? 'Full NGO address is required.' : 'Street address is required.');
      return;
    }

    if (role === 'volunteer' && !serviceArea.trim()) {
      setErrorMsg('Service area / neighborhoods is required.');
      return;
    }

    if (role !== 'volunteer' && !city.trim()) {
      setErrorMsg(role === 'ngo' ? 'City and Location is required.' : 'City / Area is required.');
      return;
    }

    const parsedBeneficiaries = Number(beneficiaryCount);
    if (role === 'ngo') {
      if (!ngoRegistrationNumber.trim()) {
        setErrorMsg('NGO Registration Number is required.');
        return;
      }
      if (
        !beneficiaryCount.trim() ||
        !Number.isFinite(parsedBeneficiaries) ||
        parsedBeneficiaries < 1
      ) {
        setErrorMsg('Please enter the number of beneficiaries served (at least 1).');
        return;
      }
    }

    if (verificationFile) {
      if (!ALLOWED_DOC_TYPES.includes(verificationFile.type)) {
        setErrorMsg('Supporting document must be a PDF, JPG, PNG, or WEBP file.');
        return;
      }
      if (verificationFile.size > 5 * 1024 * 1024) {
        setErrorMsg('Supporting document must be 5 MB or smaller.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await api.register({
        role,
        name,
        email,
        password,
        phone,
        organizationName: role === 'volunteer' ? name : organizationName,
        organizationType: role === 'volunteer' ? 'Volunteer Partner' : organizationType,
        address,
        city,
        serviceArea: role === 'volunteer' ? serviceArea : city,
        verificationDetails,
        ...(role === 'ngo'
          ? {
              ngoRegistrationNumber: ngoRegistrationNumber.trim(),
              beneficiaryCount: Math.round(parsedBeneficiaries),
            }
          : {}),
      });

      let finalUser = res.user;
      if (verificationFile) {
        try {
          const uploaded = await api.uploadFile(verificationFile, 'verifications');
          const updated = await api.updateProfile({ verificationDocumentUrl: uploaded.url });
          finalUser = updated.user;
        } catch (uploadErr) {
          showToast({
            type: 'info',
            title: 'Account created, document upload pending',
            message:
              uploadErr instanceof Error
                ? `${uploadErr.message} You can upload your document from Profile & Verification.`
                : 'You can re-upload your verification document from Profile & Verification.',
          });
        }
      }

      setUser(finalUser);
      showToast({
        type: 'success',
        title: 'Registration submitted',
        message: 'Your account is pending administrator verification.',
      });
      navigate(getDashboardHomePath(finalUser.role), { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setErrorMsg('');
    clearAuthError();
    setGoogleSubmitting(true);
    try {
      const res = await api.loginWithGoogle(role);
      if (res.redirected) {
        return;
      }
      if (res.needsProfileSetup || !res.user) {
        showToast({
          type: 'info',
          title: 'Google account verified',
          message: 'Complete your organization or volunteer details to finish registration.',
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

  const isDuplicateEmailError = errorMsg.toLowerCase().includes('already registered');

  return (
    <div className="min-h-screen flex flex-col bg-[#F5EEDB] text-[#252820]">
      <PublicNavbar />
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12">
        <div className="border border-[#252820]/15 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-wider uppercase text-[#E98A51]">
            Account Registration
          </p>
          <h1 className="font-serif text-3xl font-bold text-[#173D30] mt-1">
            Join MEALBRIDGE
          </h1>
          <p className="text-sm text-[#252820]/75 mt-1.5">
            Select your role to submit only the details required for verification.
          </p>

          {!firebaseReady && (
            <div className="mt-4 p-3.5 rounded-lg border border-[#E98A51]/40 bg-white text-xs text-[#252820]/85 leading-relaxed">
              Firebase configuration is missing. Verify{' '}
              <code className="font-mono">firebase-applet-config.json</code> or{' '}
              <code className="font-mono">VITE_FIREBASE_*</code> variables to register real
              accounts.
            </div>
          )}

          {/* Role Switcher (Donor, NGO, Volunteer / Delivery Partner ONLY) */}
          <div className="mt-6 grid grid-cols-3 gap-2 p-1 bg-[#252820]/8 rounded-xl">
            {(
              [
                { id: 'donor', label: 'Food Donor' },
                { id: 'ngo', label: 'NGO / Receiver' },
                { id: 'volunteer', label: 'Volunteer' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleRoleSwitch(opt.id)}
                className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  role === opt.id
                    ? 'bg-[#173D30] text-[#F5EEDB]'
                    : 'text-[#252820]/75 hover:text-[#252820]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-5">
            <GoogleSignInButton
              onClick={() => void handleGoogleSignUp()}
              disabled={!firebaseReady || submitting}
              loading={googleSubmitting}
              label="Continue with Google"
            />
          </div>

          <div className="my-5 flex items-center gap-3 text-xs text-[#252820]/50">
            <span className="h-px flex-1 bg-[#252820]/12" />
            <span>or register with email &amp; password</span>
            <span className="h-px flex-1 bg-[#252820]/12" />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 p-3 rounded-lg border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs font-medium text-[#991B1B] leading-relaxed"
            >
              <p>{errorMsg}</p>
              {isDuplicateEmailError && (
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link to="/login" className="underline font-semibold text-[#173D30]">
                    Sign in to existing account
                  </Link>
                  <Link to="/forgot-password" className="underline font-semibold text-[#173D30]">
                    Reset password
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {role === 'ngo' ? 'Contact Person Name' : 'Full Name'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email Address</label>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Password (8+ chars, letters &amp; numbers)
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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
                <label className="block text-sm font-medium mb-1">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {role === 'ngo' ? 'Mobile Number' : 'Phone Number'}
              </label>
              <input
                type="tel"
                required
                placeholder="+1 555 010 2030"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>

            {role !== 'volunteer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {role === 'donor' ? 'Business / Organization Name' : 'NGO Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder={role === 'ngo' ? 'e.g., Hope Community Foundation' : ''}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    {role === 'donor' ? 'Business Type' : 'NGO Type'}
                  </label>
                  <select
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                  >
                    {(role === 'donor' ? DONOR_TYPES : NGO_TYPES).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {role === 'ngo' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    NGO Registration Number
                  </label>
                  <input
                    type="text"
                    required
                    value={ngoRegistrationNumber}
                    onChange={(e) => setNgoRegistrationNumber(e.target.value)}
                    placeholder="e.g., NGO/REG/2024/1042"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Number of Beneficiaries
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={beneficiaryCount}
                    onChange={(e) => setBeneficiaryCount(e.target.value)}
                    placeholder="e.g., 120"
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {role === 'ngo' ? 'Full Address' : 'Street Address'}
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  {role === 'volunteer'
                    ? 'Service Area / Neighborhoods'
                    : role === 'ngo'
                      ? 'City and Location'
                      : 'City / Area'}
                </label>
                <input
                  type="text"
                  required
                  value={role === 'volunteer' ? serviceArea : city}
                  onChange={(e) =>
                    role === 'volunteer'
                      ? setServiceArea(e.target.value)
                      : setCity(e.target.value)
                  }
                  placeholder={role === 'ngo' ? 'e.g., Downtown, Springfield' : ''}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {role === 'donor'
                  ? 'Food License / Registration Details'
                  : role === 'ngo'
                    ? 'Additional Verification Notes (Optional)'
                    : 'Volunteer Transport & Verification Details'}
              </label>
              <textarea
                rows={3}
                value={verificationDetails}
                onChange={(e) => setVerificationDetails(e.target.value)}
                placeholder={
                  role === 'volunteer'
                    ? 'Vehicle type (bike/car), insulated bag availability, ID reference...'
                    : role === 'ngo'
                      ? 'Meal distribution schedule, storage facilities, or additional trust details...'
                      : 'Registration number, permit reference, or serving capacity details...'
                }
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {role === 'ngo'
                  ? 'Supporting Document Upload (PDF/JPG/PNG)'
                  : 'Verification Document (Optional JPG/PNG/PDF)'}
              </label>
              <div className="border border-dashed border-[#252820]/25 bg-white rounded-xl p-4">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file && !ALLOWED_DOC_TYPES.includes(file.type)) {
                      setErrorMsg('Supporting document must be a PDF, JPG, PNG, or WEBP file.');
                      setVerificationFile(null);
                      return;
                    }
                    if (file && file.size > 5 * 1024 * 1024) {
                      setErrorMsg('Supporting document must be 5 MB or smaller.');
                      setVerificationFile(null);
                      return;
                    }
                    setErrorMsg('');
                    setVerificationFile(file);
                  }}
                  className="block w-full text-xs text-[#252820]/80 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#173D30] file:text-[#F5EEDB] hover:file:bg-[#173D30]/90"
                />
                <p className="text-xs text-[#252820]/60 mt-1.5">
                  {verificationFile
                    ? `Selected: ${verificationFile.name} (uploads to Firebase Storage on registration)`
                    : 'Upload NGO certificate, charity registration, or ID document (PDF/JPG/PNG, max 5MB)'}
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || googleSubmitting || !firebaseReady}
              className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 transition-colors disabled:opacity-50"
            >
              {submitting ? 'Creating Account...' : 'Submit Registration'}
            </button>
          </form>

          <p className="mt-5 text-xs text-[#252820]/70 text-center">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-[#173D30] hover:underline">
              Sign in here
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
