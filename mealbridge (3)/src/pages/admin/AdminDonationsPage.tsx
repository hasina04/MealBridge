import { Search, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Donation } from '../../types';
import { useAdminOverview } from './useAdminOverview';

export function AdminDonationsPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [cancelTarget, setCancelTarget] = useState<Donation | null>(null);
  const [processing, setProcessing] = useState(false);

  const donations = (data?.donations || []).filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.foodName.toLowerCase().includes(q) ||
        d.donorOrganization.toLowerCase().includes(q) ||
        d.pickupCity.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCancelDonation = async () => {
    if (!cancelTarget) return;
    setProcessing(true);
    try {
      await api.cancelDonation(cancelTarget.donationId);
      showToast({ type: 'success', title: 'Donation listing cancelled' });
      setCancelTarget(null);
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not cancel listing',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardShell title="Donation Oversight" subtitle="All Surplus Food Listings">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-4 mb-6 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#252820]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by food name, donor organization, or city..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All statuses</option>
          <option value="Available">Available</option>
          <option value="Requested">Requested</option>
          <option value="Accepted">Accepted</option>
          <option value="Completed">Completed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {!loading && donations.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No donations recorded"
          description="Published surplus food listings from verified donors will appear here."
        />
      ) : (
        <div className="space-y-4">
          {donations.map((d) => (
            <article
              key={d.donationId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                {d.imageUrl && (
                  <img
                    src={d.imageUrl}
                    alt={d.foodName}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#252820]/10"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-lg font-semibold text-[#173D30] truncate">
                      {d.foodName}
                    </h2>
                    <StatusText status={d.status} />
                  </div>
                  <p className="text-xs text-[#252820]/70 mt-1">
                    {d.donorOrganization} · {d.category} · {d.foodType}
                  </p>
                  <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                    Remaining {d.availableQuantity} / {d.quantity} {d.quantityUnit} · {d.servings}{' '}
                    servings · Deadline {new Date(d.collectionDeadline).toLocaleString()}
                  </p>
                  <p className="text-xs text-[#252820]/60 mt-1">
                    Storage: {d.storageConditions} · Allergens: {d.allergens} · {d.pickupLocation}
                  </p>
                </div>
              </div>

              {d.status !== 'Cancelled' && d.status !== 'Completed' && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(d)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
                >
                  Remove Listing
                </button>
              )}
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Food Listing"
        description={`Cancel "${cancelTarget?.foodName}" from ${cancelTarget?.donorOrganization}? Remaining available quantity will be set to 0.`}
        confirmLabel="Cancel Listing"
        destructive
        loading={processing}
        onConfirm={() => void handleCancelDonation()}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardShell>
  );
}
