import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { UserProfile } from '../../types';

export function VerificationBanner({ user }: { user: UserProfile }) {
  if (user.role === 'admin') return null;

  if (user.isSuspended) {
    return (
      <div className="mb-6 border border-[#B91C1C]/30 bg-[#FEF2F2] rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
        <div className="text-sm">
          <p className="font-semibold text-[#991B1B]">Account Suspended</p>
          <p className="text-[#7F1D1D]/85 mt-0.5">
            Your account is currently suspended. Please contact platform administrators for review.
          </p>
        </div>
      </div>
    );
  }

  if (user.verificationStatus === 'pending') {
    const isNgo = user.role === 'ngo';
    return (
      <div className="mb-6 border border-[#E98A51]/40 bg-[#FAF6EA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Clock className="w-5 h-5 text-[#C2410C] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[#252820]">
              {isNgo
                ? 'Pending – Your NGO registration is waiting for admin verification.'
                : 'Verification Pending Administrator Review'}
            </p>
            <p className="text-[#252820]/75 mt-0.5">
              {isNgo
                ? 'You can review your NGO profile and upload supporting documents while an administrator verifies your registration. Food requests unlock once approved.'
                : 'You can update your profile and verification details now. Publishing donations, claiming food, or accepting delivery tasks unlocks once verified.'}
            </p>
          </div>
        </div>
        <Link
          to="/profile"
          className="px-4 py-2 text-xs font-semibold text-[#173D30] border border-[#173D30]/30 rounded-lg hover:bg-[#173D30]/5 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          Review Profile
        </Link>
      </div>
    );
  }

  if (user.verificationStatus === 'rejected') {
    const isNgo = user.role === 'ngo';
    return (
      <div className="mb-6 border border-[#B91C1C]/30 bg-[#FEF2F2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold text-[#991B1B]">
              {isNgo
                ? 'Rejected – Your NGO registration was rejected. Contact the administrator.'
                : 'Verification Rejected'}
            </p>
            <p className="text-[#7F1D1D]/85 mt-0.5">
              {user.verificationNote ||
                'Your verification submission requires updated documentation. Please update your profile details or contact support.'}
            </p>
          </div>
        </div>
        <Link
          to="/profile"
          className="px-4 py-2 text-xs font-semibold text-[#991B1B] border border-[#B91C1C]/30 rounded-lg hover:bg-[#B91C1C]/5 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          Update Details
        </Link>
      </div>
    );
  }

  return (
    <div className="mb-6 border border-[#B9C8AE] bg-[#FAF6EA] rounded-xl px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 text-xs font-medium text-[#173D30]">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>
          {user.role === 'ngo'
            ? `Approved – Your NGO is verified. You can now request food. · ${user.organizationName}`
            : `Verified ${user.role.toUpperCase()} Account · ${user.organizationName}`}
        </span>
      </div>
      <span className="text-xs text-[#252820]/60 hidden sm:inline">
        In-app real-time updates active
      </span>
    </div>
  );
}
