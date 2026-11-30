import { KeyRound, Truck } from 'lucide-react';
import React, { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { DeliverySummary } from '../../types';

export function AssignedTasksPage() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<DeliverySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [pickupOtps, setPickupOtps] = useState<Record<string, string>>({});
  const [deliveryOtps, setDeliveryOtps] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<DeliverySummary | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getDeliveries();
      setTasks(
        res.deliveries.filter(
          (d) =>
            d.volunteerId === user?.uid &&
            !['Completed', 'Cancelled'].includes(d.deliveryStatus)
        )
      );
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const handleConfirmPickup = async (e: React.FormEvent, deliveryId: string) => {
    e.preventDefault();
    const otp = (pickupOtps[deliveryId] || '').trim();
    if (!/^\d{6}$/.test(otp)) {
      showToast({ type: 'error', title: 'Enter the 6-digit Pickup OTP from the donor' });
      return;
    }
    setBusyId(deliveryId);
    try {
      await api.confirmPickupOtp(deliveryId, otp);
      showToast({
        type: 'success',
        title: 'Pickup confirmed',
        message: 'A Delivery OTP has been issued to the receiving NGO.',
      });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Pickup OTP verification failed',
        message: err instanceof Error ? err.message : 'Please check the code with the donor.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusUpdate = async (deliveryId: string, status: 'In Transit' | 'Delivered') => {
    setBusyId(deliveryId);
    try {
      await api.updateDeliveryStatus(deliveryId, status);
      showToast({ type: 'success', title: `Updated status to ${status}` });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Status update failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelivery = async (e: React.FormEvent, deliveryId: string) => {
    e.preventDefault();
    const otp = (deliveryOtps[deliveryId] || '').trim();
    if (!/^\d{6}$/.test(otp)) {
      showToast({ type: 'error', title: 'Enter the 6-digit Delivery OTP from the NGO' });
      return;
    }
    setBusyId(deliveryId);
    try {
      await api.confirmDeliveryOtp(deliveryId, otp);
      showToast({
        type: 'success',
        title: 'Delivery completed',
        message: 'Thank you! You can submit feedback in Delivery History.',
      });
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Delivery OTP verification failed',
        message: err instanceof Error ? err.message : 'Please check the code with the receiver NGO.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRelease = async () => {
    if (!releaseTarget) return;
    setBusyId(releaseTarget.deliveryId);
    try {
      await api.rejectDelivery(releaseTarget.deliveryId);
      showToast({ type: 'info', title: 'Delivery task released back to queue' });
      setReleaseTarget(null);
      await load();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not release task',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell title="Assigned Deliveries" subtitle="OTP Handoff & Transit">
      {!loading && tasks.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No active assigned deliveries"
          description="Accepted tasks will appear here with Pickup and Delivery OTP verification controls."
        />
      ) : (
        <div className="space-y-5">
          {tasks.map((d) => (
            <div
              key={d.deliveryId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 space-y-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#252820]/65">
                    <StatusText status={d.deliveryStatus} />
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {d.quantity} {d.quantityUnit} ({d.servings} servings)
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                    {d.foodName}
                  </h3>
                  <div className="mt-2 text-xs text-[#252820]/80 space-y-1">
                    <p>
                      <strong>Pickup:</strong> {d.pickupLocation}
                      {d.donorPhone ? ` · Tel: ${d.donorPhone}` : ''}
                    </p>
                    <p>
                      <strong>Destination:</strong> {d.destination}
                      {d.receiverPhone ? ` · Tel: ${d.receiverPhone}` : ''}
                    </p>
                  </div>
                </div>

                {!d.pickupConfirmedAt && (
                  <button
                    type="button"
                    onClick={() => setReleaseTarget(d)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] self-start"
                  >
                    Release Task
                  </button>
                )}
              </div>

              {/* Step 1: Confirm Pickup with Donor's OTP */}
              {!d.pickupConfirmedAt ? (
                <form
                  onSubmit={(e) => void handleConfirmPickup(e, d.deliveryId)}
                  className="bg-white border border-[#173D30]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-2.5 text-xs">
                    <KeyRound className="w-4 h-4 text-[#173D30] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[#173D30]">Confirm Food Pickup (OTP)</p>
                      <p className="text-[#252820]/70 mt-0.5">
                        Ask the donor for their 6-digit Pickup OTP when collecting the food.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="6-digit OTP"
                      value={pickupOtps[d.deliveryId] || ''}
                      onChange={(e) =>
                        setPickupOtps((p) => ({ ...p, [d.deliveryId]: e.target.value }))
                      }
                      className="w-32 px-3 py-2 text-sm font-mono bg-[#FAF6EA] border border-[#252820]/20 rounded-lg tabular-nums"
                    />
                    <button
                      type="submit"
                      disabled={busyId === d.deliveryId}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                    >
                      Verify Pickup
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  {/* Step 2: Transit Status Updates */}
                  <div className="flex flex-wrap items-center gap-3">
                    {d.deliveryStatus === 'Picked Up' && (
                      <button
                        type="button"
                        disabled={busyId === d.deliveryId}
                        onClick={() => void handleStatusUpdate(d.deliveryId, 'In Transit')}
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9F078] text-[#173D30]"
                      >
                        Mark In Transit
                      </button>
                    )}
                    {['Picked Up', 'In Transit'].includes(d.deliveryStatus) && (
                      <button
                        type="button"
                        disabled={busyId === d.deliveryId}
                        onClick={() => void handleStatusUpdate(d.deliveryId, 'Delivered')}
                        className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#173D30]/30 text-[#173D30]"
                      >
                        Mark Arrived / Delivered
                      </button>
                    )}
                  </div>

                  {/* Step 3: Confirm Delivery with NGO's Second OTP */}
                  <form
                    onSubmit={(e) => void handleConfirmDelivery(e, d.deliveryId)}
                    className="bg-white border border-[#173D30]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-2.5 text-xs">
                      <KeyRound className="w-4 h-4 text-[#E98A51] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-[#173D30]">
                          Confirm Successful Delivery (Second OTP)
                        </p>
                        <p className="text-[#252820]/70 mt-0.5">
                          Enter the 6-digit Delivery OTP shown on the receiving NGO&apos;s tracking
                          screen.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-digit OTP"
                        value={deliveryOtps[d.deliveryId] || ''}
                        onChange={(e) =>
                          setDeliveryOtps((p) => ({ ...p, [d.deliveryId]: e.target.value }))
                        }
                        className="w-32 px-3 py-2 text-sm font-mono bg-[#FAF6EA] border border-[#252820]/20 rounded-lg tabular-nums"
                      />
                      <button
                        type="submit"
                        disabled={busyId === d.deliveryId}
                        className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                      >
                        Complete Delivery
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(releaseTarget)}
        title="Release Delivery Task?"
        description="Releasing this task returns it to the available volunteer queue before pickup."
        confirmLabel="Release Task"
        destructive
        loading={busyId === releaseTarget?.deliveryId}
        onCancel={() => setReleaseTarget(null)}
        onConfirm={() => void handleRelease()}
      />
    </DashboardShell>
  );
}
