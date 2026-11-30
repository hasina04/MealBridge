import { KeyRound, Truck } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { FoodRequest } from '../../types';

export function NgoTrackingPage() {
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getRequests();
      setRequests(
        res.requests.filter(
          (r) =>
            ['Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit', 'Delivered'].includes(
              r.status
            )
        )
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const handleConfirmDeliveryOtp = async (e: React.FormEvent, deliveryId: string) => {
    e.preventDefault();
    const code = (otpInputs[deliveryId] || '').trim();
    if (!/^\d{6}$/.test(code)) {
      showToast({ type: 'error', title: 'Enter the 6-digit Delivery OTP' });
      return;
    }
    setBusyId(deliveryId);
    try {
      await api.confirmDeliveryOtp(deliveryId, code);
      showToast({
        type: 'success',
        title: 'Delivery completed',
        message: 'Thank you for confirming receipt. You can now rate the experience.',
      });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'OTP verification failed',
        message: err instanceof Error ? err.message : 'Please check the 6-digit OTP.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell title="Collection & Delivery Tracking" subtitle="Active Fulfilments">
      {!loading && requests.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No active collections or deliveries"
          description="Accepted food requests will display live status and OTP confirmation steps here."
        />
      ) : (
        <div className="space-y-5">
          {requests.map((r) => (
            <div
              key={r.requestId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#252820]/65">
                    <span>
                      {r.fulfilmentMethod === 'volunteer_delivery'
                        ? 'Volunteer Delivery'
                        : r.fulfilmentMethod === 'donor_delivery'
                          ? 'Donor Delivery'
                          : 'Self-Pickup'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <StatusText status={r.delivery?.deliveryStatus || r.status} />
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                    {r.donation?.foodName || r.donationId}
                  </h3>
                  <p className="text-xs text-[#252820]/75 mt-1">
                    From {r.donation?.donorOrganization} · Pickup: {r.donation?.pickupLocation}
                  </p>
                </div>
                <div className="text-xs text-[#252820]/75 tabular-nums">
                  {r.allocatedQuantity} {r.donation?.quantityUnit} · {r.requestedServings} servings
                </div>
              </div>

              {r.fulfilmentMethod === 'volunteer_delivery' && r.delivery && (
                <div className="bg-white border border-[#252820]/10 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span>
                      <strong>Volunteer:</strong>{' '}
                      {r.delivery.volunteerName || 'Awaiting volunteer assignment'}
                    </span>
                    <span>
                      <strong>Status:</strong> {r.delivery.deliveryStatus}
                    </span>
                  </div>

                  {r.deliveryOtpForReceiver && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#252820]/10">
                      <div className="flex items-center gap-3 bg-[#D9F078]/60 px-4 py-2.5 rounded-lg">
                        <KeyRound className="w-4 h-4 text-[#173D30]" />
                        <div>
                          <span className="block text-[10px] font-semibold uppercase text-[#173D30]">
                            Your Delivery OTP (Share with Volunteer or Confirm Below)
                          </span>
                          <span className="font-mono text-lg font-bold tracking-widest text-[#173D30] tabular-nums">
                            {r.deliveryOtpForReceiver}
                          </span>
                        </div>
                      </div>

                      <form
                        onSubmit={(e) => void handleConfirmDeliveryOtp(e, r.delivery!.deliveryId)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="6-digit OTP"
                          value={otpInputs[r.delivery.deliveryId] || ''}
                          onChange={(e) =>
                            setOtpInputs((p) => ({
                              ...p,
                              [r.delivery!.deliveryId]: e.target.value,
                            }))
                          }
                          className="w-32 px-3 py-2 text-sm font-mono bg-[#FAF6EA] border border-[#252820]/20 rounded-lg tabular-nums"
                        />
                        <button
                          type="submit"
                          disabled={busyId === r.delivery.deliveryId}
                          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] whitespace-nowrap"
                        >
                          Confirm Delivery
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {r.fulfilmentMethod !== 'volunteer_delivery' && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.confirmCollection(r.requestId);
                      showToast({ type: 'success', title: 'Collection confirmed' });
                      await load();
                    }}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                  >
                    Confirm Food Received
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
