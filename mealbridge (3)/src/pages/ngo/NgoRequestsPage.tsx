import { ClipboardList } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { FoodRequest } from '../../types';

const METHOD_LABELS: Record<string, string> = {
  ngo_pickup: 'NGO Self-Pickup',
  donor_delivery: 'Donor Delivery',
  volunteer_delivery: 'Volunteer Delivery',
};

export function NgoRequestsPage() {
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<
    'Active' | 'All' | 'Pending' | 'Accepted' | 'Rejected' | 'Completed'
  >('Active');
  const [cancelTarget, setCancelTarget] = useState<FoodRequest | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.getRequests();
      setRequests(res.requests);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const visibleRequests = requests.filter((r) => {
    if (statusFilter === 'All') return true;
    if (statusFilter === 'Active') {
      return !['Completed', 'Cancelled', 'Rejected'].includes(r.status);
    }
    if (statusFilter === 'Accepted') {
      return ['Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit', 'Delivered'].includes(
        r.status
      );
    }
    return r.status === statusFilter;
  });

  const handleConfirmCollection = async (reqId: string) => {
    setBusy(true);
    try {
      await api.confirmCollection(reqId);
      showToast({
        type: 'success',
        title: 'Collection confirmed',
        message: 'Transaction completed! You can now rate your experience in Request History.',
      });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Confirmation failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setBusy(true);
    try {
      await api.cancelRequest(cancelTarget.requestId);
      showToast({ type: 'success', title: 'Request cancelled' });
      setCancelTarget(null);
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Cancel failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardShell
      title="My Food Requests"
      subtitle="Pending, Accepted, Rejected & Completed"
      action={
        <Link
          to="/ngo/browse"
          className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] whitespace-nowrap"
        >
          Browse More Food
        </Link>
      }
    >
      <div className="flex flex-wrap gap-2 mb-6">
        {(['Active', 'All', 'Pending', 'Accepted', 'Rejected', 'Completed'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
              statusFilter === tab
                ? 'border-[#173D30] bg-[#173D30] text-[#F5EEDB]'
                : 'border-[#252820]/15 bg-[#FAF6EA] text-[#252820]/75 hover:text-[#252820]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {!loading && visibleRequests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={
            statusFilter === 'Active'
              ? 'No active food requests'
              : `No ${statusFilter.toLowerCase()} requests`
          }
          description="Browse available surplus donations to request meals for your organization."
          action={
            <Link
              to="/ngo/browse"
              className="inline-flex px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
            >
              Find Food
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((r) => (
            <div
              key={r.requestId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#252820]/65">
                  <span>{METHOD_LABELS[r.fulfilmentMethod] || r.fulfilmentMethod}</span>
                  <span aria-hidden="true">·</span>
                  <StatusText status={r.status} />
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Requested {new Date(r.createdAt).toLocaleString()}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                  {r.donation?.foodName || r.donationId}
                </h3>
                <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                  Donor: {r.donation?.donorOrganization || 'Donor'} · Requested:{' '}
                  {r.requestedQuantity} {r.donation?.quantityUnit || 'units'}
                  {r.allocatedQuantity > 0
                    ? ` · Approved: ${r.allocatedQuantity} ${r.donation?.quantityUnit || 'units'}`
                    : ''}
                </p>
                {r.status === 'Rejected' && r.rejectionReason && (
                  <p className="text-xs text-[#991B1B] mt-1.5">
                    Decline reason: {r.rejectionReason}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {r.fulfilmentMethod !== 'volunteer_delivery' &&
                  ['Accepted', 'Ready for Pickup', 'In Transit', 'Delivered'].includes(r.status) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleConfirmCollection(r.requestId)}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                    >
                      Confirm Collection
                    </button>
                  )}

                {r.fulfilmentMethod === 'volunteer_delivery' && (
                  <Link
                    to="/ngo/tracking"
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9F078] text-[#173D30]"
                  >
                    Track Volunteer Delivery
                  </Link>
                )}

                {['Pending', 'Accepted', 'Ready for Pickup'].includes(r.status) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setCancelTarget(r)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C]"
                  >
                    Cancel Request
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Food Request?"
        description="Cancelling will release the requested food back to other verified organizations."
        confirmLabel="Cancel Request"
        destructive
        loading={busy}
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => void handleCancel()}
      />
    </DashboardShell>
  );
}
