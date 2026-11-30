import { AlertTriangle, Clock, Flag, MapPin, UtensilsCrossed } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FoodSafetyNotice } from '../../components/common/FoodSafetyNotice';
import { StatusText } from '../../components/common/StatusText';
import { ReportListingModal } from '../../components/donations/ReportListingModal';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Donation, FoodRequest, FulfilmentMethod } from '../../types';

const METHOD_LABELS: Record<FulfilmentMethod, string> = {
  ngo_pickup: 'NGO Self-Pickup',
  volunteer_delivery: 'Volunteer-Assisted Delivery',
  donor_delivery: 'Donor Delivery',
};

export function NgoFoodDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [donation, setDonation] = useState<Donation | null>(null);
  const [existingRequest, setExistingRequest] = useState<FoodRequest | null>(null);
  const [safetyNotice, setSafetyNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const [requestedQuantity, setRequestedQuantity] = useState('1');
  const [fulfilmentMethod, setFulfilmentMethod] = useState<FulfilmentMethod>('ngo_pickup');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      api.getDonationById(id),
      api.getRequests().catch(() => ({ requests: [] as FoodRequest[] })),
    ])
      .then(([res, reqRes]) => {
        setDonation(res.donation);
        setSafetyNotice(res.foodSafetyNotice);
        setRequestedQuantity(String(res.donation.availableQuantity));
        if (res.donation.deliveryOptions.length > 0) {
          setFulfilmentMethod(res.donation.deliveryOptions[0]);
        }
        const active = reqRes.requests.find(
          (r) =>
            r.donationId === id &&
            [
              'Pending',
              'Accepted',
              'Ready for Pickup',
              'Picked Up',
              'In Transit',
              'Delivered',
            ].includes(r.status)
        );
        setExistingRequest(active || null);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donation) return;
    if (user?.verificationStatus !== 'verified') {
      showToast({
        type: 'error',
        title: 'Verification required',
        message:
          user?.verificationStatus === 'rejected'
            ? 'Rejected – Your NGO registration was rejected. Contact the administrator.'
            : 'Pending – Your NGO registration is waiting for admin verification.',
      });
      return;
    }

    if (existingRequest) {
      showToast({
        type: 'info',
        title: 'Duplicate request prevented',
        message: `You already have an active (${existingRequest.status}) request for this listing.`,
      });
      return;
    }

    const qty = Number(requestedQuantity);
    if (!Number.isFinite(qty) || qty <= 0 || qty > donation.availableQuantity) {
      showToast({
        type: 'error',
        title: 'Invalid quantity',
        message: `Enter a quantity between 0.5 and ${donation.availableQuantity} ${donation.quantityUnit}.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      await api.createRequest({
        donationId: donation.donationId,
        requestedQuantity: qty,
        fulfilmentMethod,
        notes,
      });
      showToast({
        type: 'success',
        title: 'Food request sent',
        message: 'The donor has been notified and will review your request.',
      });
      navigate('/ngo/requests');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Request failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Food Details" subtitle="Loading">
        <div className="p-6 text-sm text-[#252820]/70">Loading listing details...</div>
      </DashboardShell>
    );
  }

  if (!donation) {
    return (
      <DashboardShell title="Listing Not Found">
        <div className="p-6 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl">
          <p className="text-sm">This food donation listing does not exist.</p>
          <Link to="/ngo/browse" className="mt-3 inline-block text-sm font-semibold underline">
            Return to Browse Food
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const isExpired = new Date(donation.collectionDeadline).getTime() <= Date.now();
  const canRequest =
    user?.verificationStatus === 'verified' &&
    !user?.isSuspended &&
    !existingRequest &&
    !isExpired &&
    donation.availableQuantity > 0 &&
    ['Available', 'Requested'].includes(donation.status);

  return (
    <DashboardShell
      title={donation.foodName}
      subtitle={donation.donorOrganization}
      action={
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#B91C1C]/5 whitespace-nowrap"
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Report Listing</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl overflow-hidden">
            <div className="aspect-[16/9] bg-[#173D30]/8">
              {donation.imageUrl ? (
                <img
                  src={donation.imageUrl}
                  alt={donation.foodName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#173D30]/55">
                  <UtensilsCrossed className="w-10 h-10 mb-2" />
                  <span className="text-xs font-medium">{donation.category}</span>
                </div>
              )}
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#252820]/70">
                <span>
                  {donation.category} · {donation.foodType}
                </span>
                <StatusText status={isExpired ? 'Expired' : donation.status} />
              </div>

              <p className="text-sm text-[#252820]/85 leading-relaxed">{donation.description}</p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-3 border-t border-[#252820]/10 text-xs">
                <div>
                  <span className="text-[#252820]/60 block">Remaining Quantity</span>
                  <strong className="text-sm tabular-nums text-[#173D30]">
                    {donation.availableQuantity} / {donation.quantity} {donation.quantityUnit}
                  </strong>
                </div>
                <div>
                  <span className="text-[#252820]/60 block">Estimated Servings</span>
                  <strong className="text-sm tabular-nums text-[#173D30]">
                    {donation.servings} meals
                  </strong>
                </div>
                <div>
                  <span className="text-[#252820]/60 block">Prepared At</span>
                  <strong className="tabular-nums">
                    {new Date(donation.preparationTime).toLocaleString()}
                  </strong>
                </div>
              </div>

              <div className="pt-3 border-t border-[#252820]/10 space-y-2 text-xs text-[#252820]/80">
                <p>
                  <strong>Donor:</strong> {donation.donorOrganization}
                  {donation.donorName ? ` (Contact: ${donation.donorName})` : ''}
                </p>
                <p>
                  <strong>Storage Conditions:</strong> {donation.storageConditions}
                </p>
                <p className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#E98A51] shrink-0 mt-0.5" />
                  <span>
                    <strong>Allergens:</strong> {donation.allergens}
                  </span>
                </p>
                <p className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#173D30] shrink-0 mt-0.5" />
                  <span>
                    <strong>Pickup Location:</strong> {donation.pickupLocation}
                    {donation.pickupCity ? ` (${donation.pickupCity})` : ''}
                  </span>
                </p>
                {donation.availablePickupTime && (
                  <p className="flex items-start gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#173D30] shrink-0 mt-0.5" />
                    <span className="tabular-nums">
                      <strong>Available From:</strong>{' '}
                      {new Date(donation.availablePickupTime).toLocaleString()}
                    </span>
                  </p>
                )}
                <p className="flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#C2410C] shrink-0 mt-0.5" />
                  <span className="tabular-nums">
                    <strong>Safe Collection / Expiry Deadline:</strong>{' '}
                    {new Date(donation.collectionDeadline).toLocaleString()}
                  </span>
                </p>
                {donation.instructions && (
                  <p>
                    <strong>Handling Instructions:</strong> {donation.instructions}
                  </p>
                )}
              </div>
            </div>
          </div>

          <FoodSafetyNotice message={safetyNotice} />
        </div>

        {/* Request Form */}
        <div className="lg:col-span-5 border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <h2 className="font-serif text-2xl font-semibold text-[#173D30]">Request This Food</h2>
          <p className="text-xs text-[#252820]/70 mt-1">
            Specify the quantity your organization can collect and distribute safely.
          </p>

          {user?.verificationStatus !== 'verified' ? (
            <div className="mt-4 p-4 rounded-xl border border-[#E98A51]/40 bg-white text-xs text-[#252820]/85 space-y-2">
              <p className="font-semibold text-[#173D30]">
                {user?.verificationStatus === 'rejected'
                  ? 'Rejected – Your NGO registration was rejected. Contact the administrator.'
                  : 'Pending – Your NGO registration is waiting for admin verification.'}
              </p>
              <p>Only verified NGO accounts with Approved status can submit food requests.</p>
            </div>
          ) : existingRequest ? (
            <div className="mt-4 p-4 rounded-xl border border-[#173D30]/25 bg-white text-xs text-[#252820]/85 space-y-3">
              <p className="font-semibold text-[#173D30]">
                Active Request Already Submitted ({existingRequest.status})
              </p>
              <p>
                You requested <strong>{existingRequest.requestedQuantity} {donation.quantityUnit}</strong>{' '}
                on {new Date(existingRequest.createdAt).toLocaleString()}.
              </p>
              <Link
                to="/ngo/requests"
                className="inline-block px-4 py-2 rounded-lg bg-[#173D30] text-[#F5EEDB] font-semibold"
              >
                View in My Food Requests
              </Link>
            </div>
          ) : isExpired || donation.availableQuantity <= 0 ? (
            <div className="mt-4 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
              This listing is expired or fully allocated and can no longer be requested.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Required Quantity ({donation.quantityUnit}) — Max {donation.availableQuantity}
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  max={donation.availableQuantity}
                  required
                  value={requestedQuantity}
                  onChange={(e) => setRequestedQuantity(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Fulfilment Method</label>
                <select
                  value={fulfilmentMethod}
                  onChange={(e) => setFulfilmentMethod(e.target.value as FulfilmentMethod)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                >
                  {donation.deliveryOptions.map((m) => (
                    <option key={m} value={m}>
                      {METHOD_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Coordination Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Arrival time estimate, container readiness, recipient capacity..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !canRequest}
                className="w-full py-3 rounded-lg bg-[#173D30] text-[#F5EEDB] text-sm font-semibold hover:bg-[#173D30]/90 disabled:opacity-50"
              >
                {submitting ? 'Submitting Request...' : 'Submit Food Request'}
              </button>
            </form>
          )}
        </div>
      </div>

      <ReportListingModal
        open={reportOpen}
        donationId={donation.donationId}
        foodName={donation.foodName}
        onClose={() => setReportOpen(false)}
      />
    </DashboardShell>
  );
}
