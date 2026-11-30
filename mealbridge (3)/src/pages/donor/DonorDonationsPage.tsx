import { PackagePlus, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { Donation } from '../../types';

export function DonorDonationsPage() {
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [filter, setFilter] = useState<'active' | 'all' | 'closed'>('active');
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState<Donation | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.getDonations('mine');
      setDonations(res.donations);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const filtered = donations.filter((d) => {
    const isClosed = ['Completed', 'Cancelled', 'Expired'].includes(d.status);
    if (filter === 'active') return !isClosed;
    if (filter === 'closed') return isClosed;
    return true;
  });

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.cancelDonation(cancelTarget.donationId);
      showToast({ type: 'success', title: 'Donation cancelled' });
      setCancelTarget(null);
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cancel failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardShell
      title="My Donations"
      subtitle="Manage Listings"
      action={
        <Link
          to="/donor/create"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] whitespace-nowrap"
        >
          <PackagePlus className="w-4 h-4" />
          <span>New Listing</span>
        </Link>
      }
    >
      <div className="flex items-center gap-1 p-1 bg-[#252820]/8 rounded-lg w-fit mb-6">
        {(
          [
            { id: 'active', label: 'Active' },
            { id: 'closed', label: 'Completed / Closed' },
            { id: 'all', label: 'All Listings' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              filter === tab.id ? 'bg-[#173D30] text-[#F5EEDB]' : 'text-[#252820]/75'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {!loading && filtered.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title="No donations in this view"
          description="Publish surplus food or switch tabs to review completed or cancelled listings."
          action={
            <Link
              to="/donor/create"
              className="inline-flex px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
            >
              Create Donation
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((d) => {
            const canCancel = !['Completed', 'Cancelled', 'Expired'].includes(d.status);
            return (
              <div
                key={d.donationId}
                className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {d.imageUrl && (
                    <img
                      src={d.imageUrl}
                      alt={d.foodName}
                      referrerPolicy="no-referrer"
                      className="w-20 h-20 object-cover rounded-xl border border-[#252820]/10 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#252820]/65">
                      <span>
                        {d.category} · {d.foodType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <StatusText status={d.status} />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1 truncate">
                      {d.foodName}
                    </h3>
                    <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                      Remaining: <strong>{d.availableQuantity}</strong> / {d.quantity}{' '}
                      {d.quantityUnit} · {d.servings} servings · Collect by{' '}
                      {new Date(d.collectionDeadline).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to={`/donor/donations/${d.donationId}`}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#173D30]/25 text-[#173D30] hover:bg-[#173D30]/5 whitespace-nowrap"
                  >
                    View / Edit
                  </Link>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(d)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#B91C1C]/5 whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Food Donation?"
        description={`Cancelling "${cancelTarget?.foodName || ''}" will withdraw remaining availability and cancel pending NGO requests.`}
        confirmLabel="Cancel Donation"
        destructive
        loading={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleConfirmCancel()}
      />
    </DashboardShell>
  );
}
