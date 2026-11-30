import { ClipboardList, KeyRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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

export function DonorRequestsPage() {
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [partialInputs, setPartialInputs] = useState<Record<string, string>>({});
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getRequests();
      setRequests(res.requests);
      const defaults: Record<string, string> = {};
      res.requests.forEach((r) => {
        defaults[r.requestId] = String(r.requestedQuantity);
      });
      setPartialInputs((prev) => ({ ...defaults, ...prev }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const runAction = async (id: string, fn: () => Promise<unknown>, successTitle: string) => {
    setBusyId(id);
    try {
      await fn();
      showToast({ type: 'success', title: successTitle });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell title="Incoming NGO Requests" subtitle="Approval & Handoff">
      {!loading && requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No incoming food requests"
          description="Requests from verified NGOs will appear here once your surplus listings receive interest."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => {
            const unit = r.donation?.quantityUnit || 'units';
            return (
              <div
                key={r.requestId}
                className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#252820]/65">
                      <span>{METHOD_LABELS[r.fulfilmentMethod] || r.fulfilmentMethod}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText status={r.status} />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                      {r.receiverOrganization}
                    </h3>
                    <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                      Listing: <strong>{r.donation?.foodName || r.donationId}</strong> · Requested:{' '}
                      <strong>
                        {r.requestedQuantity} {unit}
                      </strong>{' '}
                      {r.allocatedQuantity > 0 && `· Approved: ${r.allocatedQuantity} ${unit}`}
                    </p>
                    {r.notes && (
                      <p className="text-xs text-[#252820]/75 mt-2 bg-white px-3 py-2 rounded-lg border border-[#252820]/10">
                        NGO note: {r.notes}
                      </p>
                    )}
                  </div>
                  <span className="text-xs text-[#252820]/60 tabular-nums">
                    {new Date(r.createdAt).toLocaleString()}
                  </span>
                </div>

                {/* Pending Approval Controls (Supports Partial Quantity Allocation) */}
                {r.status === 'Pending' && (
                  <div className="pt-4 border-t border-[#252820]/10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
                    <div className="lg:col-span-3">
                      <label className="block text-xs font-medium text-[#252820]/75 mb-1">
                        Approve Quantity ({unit})
                      </label>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        max={r.requestedQuantity}
                        value={partialInputs[r.requestId] ?? r.requestedQuantity}
                        onChange={(e) =>
                          setPartialInputs((p) => ({ ...p, [r.requestId]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg tabular-nums"
                      />
                    </div>
                    <div className="lg:col-span-5">
                      <label className="block text-xs font-medium text-[#252820]/75 mb-1">
                        Decline Reason (if rejecting)
                      </label>
                      <input
                        type="text"
                        placeholder="Optional reason..."
                        value={rejectReasons[r.requestId] || ''}
                        onChange={(e) =>
                          setRejectReasons((p) => ({ ...p, [r.requestId]: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
                      />
                    </div>
                    <div className="lg:col-span-4 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.requestId}
                        onClick={() =>
                          void runAction(
                            r.requestId,
                            () =>
                              api.acceptRequest(
                                r.requestId,
                                Number(partialInputs[r.requestId] || r.requestedQuantity)
                              ),
                            'Request accepted'
                          )
                        }
                        className="flex-1 px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 disabled:opacity-50"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.requestId}
                        onClick={() =>
                          void runAction(
                            r.requestId,
                            () => api.rejectRequest(r.requestId, rejectReasons[r.requestId]),
                            'Request declined'
                          )
                        }
                        className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#B91C1C]/5 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {/* Donor Pickup / Delivery Coordination */}
                {r.status === 'Accepted' && (
                  <div className="pt-3 border-t border-[#252820]/10 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busyId === r.requestId}
                      onClick={() =>
                        void runAction(
                          r.requestId,
                          () => api.markRequestReady(r.requestId),
                          'Marked Ready for Pickup'
                        )
                      }
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9F078] text-[#173D30]"
                    >
                      Mark Ready for Pickup
                    </button>
                  </div>
                )}

                {r.fulfilmentMethod === 'donor_delivery' &&
                  ['Ready for Pickup', 'In Transit'].includes(r.status) && (
                    <div className="pt-3 border-t border-[#252820]/10 flex flex-wrap items-center gap-3">
                      {r.status === 'Ready for Pickup' && (
                        <button
                          type="button"
                          disabled={busyId === r.requestId}
                          onClick={() =>
                            void runAction(
                              r.requestId,
                              () => api.updateDonorDeliveryStatus(r.requestId, 'In Transit'),
                              'Marked In Transit'
                            )
                          }
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                        >
                          Mark In Transit
                        </button>
                      )}
                      {r.status === 'In Transit' && (
                        <button
                          type="button"
                          disabled={busyId === r.requestId}
                          onClick={() =>
                            void runAction(
                              r.requestId,
                              () => api.updateDonorDeliveryStatus(r.requestId, 'Delivered'),
                              'Marked Delivered'
                            )
                          }
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                        >
                          Mark Delivered to NGO
                        </button>
                      )}
                    </div>
                  )}

                {/* Volunteer Pickup OTP Display (Visible ONLY to Donor) */}
                {r.fulfilmentMethod === 'volunteer_delivery' && r.delivery && (
                  <div className="pt-3 border-t border-[#252820]/10 text-xs text-[#252820]/80">
                    {r.delivery.volunteerName ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[#173D30]/20 rounded-xl p-4">
                        <div>
                          <p className="font-semibold text-[#173D30]">
                            Assigned Volunteer: {r.delivery.volunteerName}
                          </p>
                          <p className="text-[#252820]/70 mt-0.5">
                            Delivery Status: {r.delivery.deliveryStatus}
                          </p>
                        </div>
                        {r.pickupOtpForDonor && !r.delivery.pickupConfirmedAt && (
                          <div className="flex items-center gap-3 bg-[#D9F078]/60 px-4 py-2.5 rounded-lg">
                            <KeyRound className="w-4 h-4 text-[#173D30]" />
                            <div>
                              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#173D30]">
                                Share Pickup OTP with Volunteer
                              </span>
                              <span className="font-mono text-lg font-bold tracking-widest text-[#173D30] tabular-nums">
                                {r.pickupOtpForDonor}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[#252820]/65">
                        Waiting for an available verified volunteer to accept this delivery task.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
