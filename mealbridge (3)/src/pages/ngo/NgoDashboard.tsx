import {
  Building2,
  ClipboardList,
  Clock,
  ExternalLink,
  MapPin,
  Search,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Donation, FoodRequest, FoodType, FulfilmentMethod } from '../../types';

const ACTIVE_REQUEST_STATUSES = [
  'Pending',
  'Accepted',
  'Ready for Pickup',
  'Picked Up',
  'In Transit',
  'Delivered',
];

const FOOD_TYPES: Array<FoodType | 'All'> = [
  'All',
  'Vegetarian',
  'Vegan',
  'Non-Vegetarian',
  'Mixed',
];

const METHOD_LABELS: Record<FulfilmentMethod, string> = {
  ngo_pickup: 'NGO Self-Pickup',
  volunteer_delivery: 'Volunteer-Assisted Delivery',
  donor_delivery: 'Donor Delivery',
};

export function NgoDashboard() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();

  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & filter state for available food listings
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [foodTypeFilter, setFoodTypeFilter] = useState<FoodType | 'All'>('All');
  const [minQtyFilter, setMinQtyFilter] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<
    'all' | 'available_only' | 'urgent' | 'delivery'
  >('all');

  // My Food Requests tab filter
  const [requestTab, setRequestTab] = useState<
    'All' | 'Pending' | 'Accepted' | 'Rejected' | 'Completed'
  >('All');

  // Request Food modal state
  const [requestTarget, setRequestTarget] = useState<Donation | null>(null);
  const [reqQuantity, setReqQuantity] = useState('');
  const [reqMethod, setReqMethod] = useState<FulfilmentMethod>('ngo_pickup');
  const [reqNotes, setReqNotes] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const [donRes, reqRes] = await Promise.all([
        api.getDonations('browse'),
        api.getRequests(),
      ]);
      setDonations(donRes.donations);
      setRequests(reqRes.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load NGO workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const isApproved = user?.verificationStatus === 'verified' && !user?.isSuspended;

  const ngoVerificationLabel =
    user?.verificationStatus === 'verified'
      ? 'Approved'
      : user?.verificationStatus === 'rejected'
        ? 'Rejected'
        : 'Pending';

  const ngoVerificationMessage =
    user?.verificationStatus === 'verified'
      ? 'Approved – Your NGO is verified. You can now request food.'
      : user?.verificationStatus === 'rejected'
        ? 'Rejected – Your NGO registration was rejected. Contact the administrator.'
        : 'Pending – Your NGO registration is waiting for admin verification.';

  const activeRequestByDonation = useMemo(() => {
    const map = new Map<string, FoodRequest>();
    for (const r of requests) {
      if (ACTIVE_REQUEST_STATUSES.includes(r.status) && !map.has(r.donationId)) {
        map.set(r.donationId, r);
      }
    }
    return map;
  }, [requests]);

  const filteredDonations = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    const minQty = Number(minQtyFilter) || 0;
    const now = Date.now();

    return donations.filter((d) => {
      if (foodTypeFilter !== 'All' && d.foodType !== foodTypeFilter) return false;
      if (minQty > 0 && d.availableQuantity < minQty) return false;
      if (
        loc &&
        !`${d.pickupCity} ${d.pickupLocation}`.toLowerCase().includes(loc)
      ) {
        return false;
      }
      if (
        search &&
        !`${d.foodName} ${d.description} ${d.category} ${d.donorOrganization} ${d.donorName} ${d.pickupCity} ${d.pickupLocation}`
          .toLowerCase()
          .includes(search)
      ) {
        return false;
      }
      if (availabilityFilter === 'available_only' && d.status !== 'Available') return false;
      if (availabilityFilter === 'urgent') {
        const hoursLeft = (new Date(d.collectionDeadline).getTime() - now) / (1000 * 60 * 60);
        if (hoursLeft > 6) return false;
      }
      if (
        availabilityFilter === 'delivery' &&
        !d.deliveryOptions.includes('donor_delivery') &&
        !d.deliveryOptions.includes('volunteer_delivery')
      ) {
        return false;
      }
      return true;
    });
  }, [donations, searchQuery, locationFilter, foodTypeFilter, minQtyFilter, availabilityFilter]);

  const filteredRequests = useMemo(() => {
    if (requestTab === 'All') return requests;
    if (requestTab === 'Accepted') {
      return requests.filter((r) =>
        ['Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit', 'Delivered'].includes(r.status)
      );
    }
    return requests.filter((r) => r.status === requestTab);
  }, [requests, requestTab]);

  const activeReqsCount = requests.filter((r) => ACTIVE_REQUEST_STATUSES.includes(r.status)).length;
  const completedReqsCount = requests.filter((r) => r.status === 'Completed').length;
  const servingsReceived = requests
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + r.requestedServings, 0);

  const openRequestModal = (donation: Donation) => {
    if (!isApproved) {
      showToast({
        type: 'error',
        title: 'Verification required',
        message: ngoVerificationMessage,
      });
      return;
    }
    const existing = activeRequestByDonation.get(donation.donationId);
    if (existing) {
      showToast({
        type: 'info',
        title: 'Request already active',
        message: `You already have a ${existing.status} request for ${donation.foodName}.`,
      });
      return;
    }
    setRequestTarget(donation);
    setReqQuantity(String(donation.availableQuantity));
    setReqMethod(donation.deliveryOptions[0] || 'ngo_pickup');
    setReqNotes('');
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;

    const qty = Number(reqQuantity);
    if (!Number.isFinite(qty) || qty <= 0 || qty > requestTarget.availableQuantity) {
      showToast({
        type: 'error',
        title: 'Invalid quantity',
        message: `Enter a quantity between 0.5 and ${requestTarget.availableQuantity} ${requestTarget.quantityUnit}.`,
      });
      return;
    }

    setSubmittingReq(true);
    try {
      await api.createRequest({
        donationId: requestTarget.donationId,
        requestedQuantity: qty,
        fulfilmentMethod: reqMethod,
        notes: reqNotes,
      });
      showToast({
        type: 'success',
        title: 'Food request submitted',
        message: `${requestTarget.donorOrganization} has been notified of your request.`,
      });
      setRequestTarget(null);
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Unable to submit request',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setSubmittingReq(false);
    }
  };

  return (
    <DashboardShell
      title={`Welcome, ${user?.organizationName || user?.name || 'NGO Partner'}`}
      subtitle="NGO Dashboard"
      action={
        <Link
          to="/ngo/browse"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 whitespace-nowrap"
        >
          <Search className="w-4 h-4" />
          <span>Full Browse View</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Available Surplus Listings', value: donations.length },
          { label: 'Active Requests', value: activeReqsCount },
          { label: 'Completed Collections', value: completedReqsCount },
          { label: 'Servings Received', value: servingsReceived },
        ].map((stat) => (
          <div
            key={stat.label}
            className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
          >
            <p className="text-xs text-[#252820]/65">{stat.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
              {loading ? '—' : stat.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      {/* NGO Profile & Verification Summary */}
      <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#252820]/10">
          <div className="flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#173D30]" />
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#173D30]">
                NGO Profile &amp; Verification Status
              </h2>
              <p className="text-xs text-[#252820]/70">{ngoVerificationMessage}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <StatusText status={ngoVerificationLabel} />
            <Link
              to="/profile"
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#173D30]/25 text-[#173D30] hover:bg-[#173D30]/5 whitespace-nowrap"
            >
              Edit Profile
            </Link>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-[#252820]/60 block">NGO Name &amp; Type</span>
            <strong className="text-[#173D30] font-semibold">
              {user?.organizationName || '—'}
            </strong>
            <span className="block text-[#252820]/70">{user?.organizationType || 'NGO'}</span>
          </div>
          <div>
            <span className="text-[#252820]/60 block">Contact Person &amp; Mobile</span>
            <strong className="text-[#252820]">{user?.name || '—'}</strong>
            <span className="block text-[#252820]/70">
              {user?.phone || '—'} · {user?.email || '—'}
            </span>
          </div>
          <div>
            <span className="text-[#252820]/60 block">Registration &amp; Beneficiaries</span>
            <strong className="text-[#252820]">
              Reg #: {user?.ngoRegistrationNumber || 'Not specified'}
            </strong>
            <span className="block text-[#252820]/70 tabular-nums">
              {user?.beneficiaryCount
                ? `${user.beneficiaryCount.toLocaleString()} beneficiaries`
                : 'Beneficiaries not specified'}
            </span>
          </div>
          <div>
            <span className="text-[#252820]/60 block">Address &amp; Supporting Document</span>
            <strong className="text-[#252820] block truncate">
              {user?.address || '—'}
              {user?.city ? `, ${user.city}` : ''}
            </strong>
            {user?.verificationDocumentUrl ? (
              <a
                href={user.verificationDocumentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#173D30] font-semibold underline mt-0.5"
              >
                <span>View supporting document</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <Link to="/profile" className="text-[#C2410C] font-medium underline mt-0.5 block">
                Upload supporting document
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Available Surplus Food Listings with Search & Filter */}
      <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">
              Available Surplus Food Listings
            </h2>
            <p className="text-xs text-[#252820]/65">
              Real-time surplus food posted by verified MealBridge donors.
            </p>
          </div>
          <span className="text-xs font-medium text-[#173D30] tabular-nums">
            Showing {filteredDonations.length} of {donations.length} listings
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
          <input
            type="text"
            placeholder="Search food or donor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#252820]/20 rounded-lg"
          />
          <input
            type="text"
            placeholder="Filter by city / location..."
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#252820]/20 rounded-lg"
          />
          <select
            value={foodTypeFilter}
            onChange={(e) => setFoodTypeFilter(e.target.value as FoodType | 'All')}
            className="px-3 py-2 text-xs bg-white border border-[#252820]/20 rounded-lg"
          >
            {FOOD_TYPES.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Food Types' : t}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            placeholder="Min quantity..."
            value={minQtyFilter}
            onChange={(e) => setMinQtyFilter(e.target.value)}
            className="px-3 py-2 text-xs bg-white border border-[#252820]/20 rounded-lg tabular-nums"
          />
          <select
            value={availabilityFilter}
            onChange={(e) =>
              setAvailabilityFilter(
                e.target.value as 'all' | 'available_only' | 'urgent' | 'delivery'
              )
            }
            className="px-3 py-2 text-xs bg-white border border-[#252820]/20 rounded-lg"
          >
            <option value="all">All Available</option>
            <option value="available_only">Open Status Only</option>
            <option value="urgent">Urgent (&lt; 6 hours)</option>
            <option value="delivery">Delivery Supported</option>
          </select>
        </div>

        {!loading && filteredDonations.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title={
              donations.length === 0
                ? 'No active surplus listings right now'
                : 'No listings match your filters'
            }
            description={
              donations.length === 0
                ? 'Live food donations from verified donors will appear here automatically.'
                : 'Clear or broaden your search, location, food type, or quantity filters.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDonations.map((d) => {
              const existingReq = activeRequestByDonation.get(d.donationId);
              return (
                <article
                  key={d.donationId}
                  className="bg-white border border-[#252820]/12 rounded-xl p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#252820]/65">
                        {d.category} · {d.foodType}
                      </span>
                      <StatusText status={d.status} />
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#173D30] leading-snug">
                      {d.foodName}
                    </h3>
                    <p className="text-xs text-[#252820]/75">
                      Donor: <strong>{d.donorOrganization}</strong>
                      {d.donorName ? ` (${d.donorName})` : ''}
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs pt-1 tabular-nums">
                      <div>
                        <span className="text-[#252820]/60 block">Available Qty</span>
                        <strong className="text-[#173D30]">
                          {d.availableQuantity} / {d.quantity} {d.quantityUnit}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#252820]/60 block">Est. Servings</span>
                        <strong className="text-[#173D30]">{d.servings} meals</strong>
                      </div>
                    </div>
                    <div className="space-y-1 text-xs text-[#252820]/75 pt-1">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
                        <span className="truncate">
                          {d.pickupLocation}
                          {d.pickupCity ? ` (${d.pickupCity})` : ''}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
                        <span>
                          Available: {new Date(d.availablePickupTime).toLocaleString()}
                        </span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#E98A51] shrink-0" />
                        <span>
                          Safe until: {new Date(d.collectionDeadline).toLocaleString()}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#252820]/10">
                    <Link
                      to={`/ngo/food/${d.donationId}`}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#173D30]/25 text-[#173D30] hover:bg-[#173D30]/5"
                    >
                      View Details
                    </Link>

                    {existingReq ? (
                      <Link
                        to="/ngo/requests"
                        className="flex-1 text-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#D9F078]/65 text-[#173D30]"
                      >
                        Requested ({existingReq.status})
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={!isApproved}
                        onClick={() => openRequestModal(d)}
                        title={!isApproved ? ngoVerificationMessage : 'Request this surplus food'}
                        className="flex-1 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 disabled:opacity-50"
                      >
                        {isApproved ? 'Request Food' : 'Approval Required'}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* My Food Requests & History */}
      <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">My Food Requests</h2>
            <p className="text-xs text-[#252820]/65">
              Live status updates across Pending, Accepted, Rejected, and Completed requests.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <Link to="/ngo/requests" className="text-[#173D30] hover:underline">
              Active Requests
            </Link>
            <Link to="/ngo/tracking" className="text-[#173D30] hover:underline">
              Delivery Tracking
            </Link>
            <Link to="/ngo/history" className="text-[#173D30] hover:underline">
              Full History
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {(['All', 'Pending', 'Accepted', 'Rejected', 'Completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setRequestTab(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                requestTab === tab
                  ? 'border-[#173D30] bg-[#173D30] text-[#F5EEDB]'
                  : 'border-[#252820]/15 bg-white text-[#252820]/75 hover:text-[#252820]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {!loading && filteredRequests.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title={
              requestTab === 'All'
                ? 'No food requests submitted yet'
                : `No ${requestTab.toLowerCase()} requests`
            }
            description="Submit a food request from any available surplus listing above once your NGO is approved."
          />
        ) : (
          <div className="divide-y divide-[#252820]/10">
            {filteredRequests.slice(0, 10).map((r) => (
              <div
                key={r.requestId}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-sm text-[#173D30] truncate">
                    {r.donation?.foodName || r.donationId}
                  </p>
                  <p className="text-xs text-[#252820]/65 tabular-nums mt-0.5">
                    Donor: {r.donation?.donorOrganization || 'Donor'} · Requested:{' '}
                    {r.requestedQuantity} {r.donation?.quantityUnit || 'units'}
                    {r.allocatedQuantity > 0
                      ? ` · Approved: ${r.allocatedQuantity} ${r.donation?.quantityUnit || 'units'}`
                      : ''}{' '}
                    · {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                  {r.status === 'Rejected' && r.rejectionReason && (
                    <p className="text-xs text-[#991B1B] mt-1">
                      Reason: {r.rejectionReason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <StatusText status={r.status} />
                  {ACTIVE_REQUEST_STATUSES.includes(r.status) && (
                    <Link
                      to="/ngo/requests"
                      className="text-xs font-semibold text-[#173D30] underline"
                    >
                      Manage
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Request Food Modal */}
      {requestTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#252820]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="request-modal-title"
        >
          <div className="w-full max-w-md bg-[#FAF6EA] border border-[#252820]/15 rounded-2xl p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#E98A51]">
                  Request Surplus Food
                </p>
                <h3 id="request-modal-title" className="font-serif text-xl font-bold text-[#173D30] mt-0.5">
                  {requestTarget.foodName}
                </h3>
                <p className="text-xs text-[#252820]/70 mt-0.5">
                  From {requestTarget.donorOrganization} · Available:{' '}
                  {requestTarget.availableQuantity} {requestTarget.quantityUnit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequestTarget(null)}
                aria-label="Close modal"
                className="p-1 text-[#252820]/60 hover:text-[#252820]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitRequest} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  Requested Quantity ({requestTarget.quantityUnit}) — Max{' '}
                  {requestTarget.availableQuantity}
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  max={requestTarget.availableQuantity}
                  required
                  value={reqQuantity}
                  onChange={(e) => setReqQuantity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Fulfilment Method</label>
                <select
                  value={reqMethod}
                  onChange={(e) => setReqMethod(e.target.value as FulfilmentMethod)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
                >
                  {requestTarget.deliveryOptions.map((m) => (
                    <option key={m} value={m}>
                      {METHOD_LABELS[m] || m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">
                  Coordination Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="Preferred pickup time, vehicle or container readiness..."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#252820]/20 text-[#252820]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReq}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 disabled:opacity-50"
                >
                  {submittingReq ? 'Submitting...' : 'Submit Food Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
