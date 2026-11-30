import React, { useState } from 'react';
import { ImageUploadField } from '../../components/common/ImageUploadField';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';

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

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [organizationName, setOrganizationName] = useState(user?.organizationName || '');
  const [organizationType, setOrganizationType] = useState(user?.organizationType || '');
  const [address, setAddress] = useState(user?.address || '');
  const [city, setCity] = useState(user?.city || '');
  const [serviceArea, setServiceArea] = useState(user?.serviceArea || '');
  const [ngoRegistrationNumber, setNgoRegistrationNumber] = useState(
    user?.ngoRegistrationNumber || ''
  );
  const [beneficiaryCount, setBeneficiaryCount] = useState(
    user?.beneficiaryCount ? String(user.beneficiaryCount) : ''
  );
  const [verificationDetails, setVerificationDetails] = useState(
    user?.verificationDetails || ''
  );
  const [verificationDocumentUrl, setVerificationDocumentUrl] = useState(
    user?.verificationDocumentUrl || ''
  );
  const [isAvailable, setIsAvailable] = useState(Boolean(user?.isAvailable));
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const displayVerificationStatus =
    user.role === 'ngo'
      ? user.verificationStatus === 'verified'
        ? 'Approved'
        : user.verificationStatus === 'rejected'
          ? 'Rejected'
          : 'Pending'
      : user.verificationStatus;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user.role === 'ngo') {
      if (!ngoRegistrationNumber.trim()) {
        showToast({ type: 'error', title: 'NGO Registration Number is required' });
        return;
      }
      const parsedBen = Number(beneficiaryCount);
      if (!Number.isFinite(parsedBen) || parsedBen < 1) {
        showToast({ type: 'error', title: 'Number of beneficiaries must be at least 1' });
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.updateProfile({
        name,
        phone,
        organizationName,
        organizationType,
        address,
        city,
        serviceArea,
        verificationDetails,
        verificationDocumentUrl,
        ...(user.role === 'ngo'
          ? {
              ngoRegistrationNumber: ngoRegistrationNumber.trim(),
              beneficiaryCount: Math.round(Number(beneficiaryCount)),
            }
          : {}),
        ...(user.role === 'volunteer' ? { isAvailable } : {}),
      });
      setUser(res.user);
      showToast({ type: 'success', title: 'Profile updated' });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell title="Profile & Verification" subtitle="Account Details">
      <div className="max-w-2xl border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#252820]/10">
          <div>
            <p className="text-xs text-[#252820]/60">Role &amp; Account ID</p>
            <p className="text-sm font-semibold text-[#173D30] capitalize">
              {user.role} · <span className="font-mono text-xs">{user.uid}</span>
            </p>
          </div>
          <div>
            <p className="text-xs text-[#252820]/60 mb-1">
              Verification Status (Admin Controlled)
            </p>
            <StatusText status={displayVerificationStatus} />
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {user.role === 'ngo' ? 'Contact Person Name' : 'Full Name'}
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
              <label className="block text-sm font-medium mb-1">
                {user.role === 'ngo' ? 'Mobile Number' : 'Phone Number'}
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
          </div>

          {user.role !== 'volunteer' && user.role !== 'admin' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  {user.role === 'ngo' ? 'NGO Name' : 'Organization Name'}
                </label>
                <input
                  type="text"
                  required
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  {user.role === 'ngo' ? 'NGO Type' : 'Organization Type'}
                </label>
                {user.role === 'ngo' ? (
                  <select
                    value={NGO_TYPES.includes(organizationType) ? organizationType : NGO_TYPES[0]}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                  >
                    {NGO_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={organizationType}
                    onChange={(e) => setOrganizationType(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                  />
                )}
              </div>
            </div>
          )}

          {user.role === 'ngo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">NGO Registration Number</label>
                <input
                  type="text"
                  required
                  value={ngoRegistrationNumber}
                  onChange={(e) => setNgoRegistrationNumber(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Number of Beneficiaries</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={beneficiaryCount}
                  onChange={(e) => setBeneficiaryCount(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                {user.role === 'ngo' ? 'Full Address' : 'Address'}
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
                {user.role === 'volunteer'
                  ? 'Service Area'
                  : user.role === 'ngo'
                    ? 'City and Location'
                    : 'City / Area'}
              </label>
              <input
                type="text"
                value={user.role === 'volunteer' ? serviceArea : city}
                onChange={(e) =>
                  user.role === 'volunteer'
                    ? setServiceArea(e.target.value)
                    : setCity(e.target.value)
                }
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
              />
            </div>
          </div>

          {user.role === 'volunteer' && (
            <div className="border border-[#252820]/12 bg-white rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#173D30]">Delivery Availability</p>
                <p className="text-xs text-[#252820]/70">
                  Only available volunteers receive open delivery tasks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAvailable((v) => !v)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  isAvailable
                    ? 'bg-[#D9F078] text-[#173D30]'
                    : 'bg-[#252820]/10 text-[#252820]'
                }`}
              >
                {isAvailable ? 'Available' : 'Unavailable'}
              </button>
            </div>
          )}

          {user.role !== 'admin' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-1">Verification Details</label>
                <textarea
                  rows={3}
                  value={verificationDetails}
                  onChange={(e) => setVerificationDetails(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>

              <ImageUploadField
                label="Verification Document"
                folder="verifications"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                value={verificationDocumentUrl}
                onChange={setVerificationDocumentUrl}
                onError={(msg) => showToast({ type: 'error', title: 'Upload error', message: msg })}
              />
            </>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}
