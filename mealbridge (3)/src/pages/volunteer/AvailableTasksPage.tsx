import { MapPin, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { DeliverySummary } from '../../types';

export function AvailableTasksPage() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<DeliverySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getDeliveries();
      setTasks(res.deliveries.filter((d) => d.deliveryStatus === 'Pending' && !d.volunteerId));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const handleAccept = async (deliveryId: string) => {
    setBusyId(deliveryId);
    try {
      await api.acceptDelivery(deliveryId);
      showToast({
        type: 'success',
        title: 'Delivery task accepted',
        message: 'A Pickup OTP has been sent to the donor. Collect it when picking up the food.',
      });
      navigate('/volunteer/assigned');
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not accept task',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell title="Available Delivery Tasks" subtitle="Verified Volunteer Queue">
      {user?.verificationStatus !== 'verified' ? (
        <EmptyState
          icon={Truck}
          title="Verification required to view delivery tasks"
          description="Once an administrator verifies your volunteer account, real delivery requests will appear here."
        />
      ) : !user?.isAvailable ? (
        <EmptyState
          icon={Truck}
          title="You are currently marked Unavailable"
          description="Switch your availability status to Available on your dashboard or profile to accept delivery tasks."
        />
      ) : !loading && tasks.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No delivery tasks available right now"
          description="Only real, donor-approved volunteer delivery requests appear here. New tasks appear automatically."
        />
      ) : (
        <div className="space-y-4">
          {tasks.map((task) => (
            <div
              key={task.deliveryId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
            >
              <div className="space-y-2">
                <p className="text-xs text-[#252820]/65 tabular-nums">
                  {task.quantity} {task.quantityUnit} · {task.servings} servings · Collect by{' '}
                  {new Date(task.collectionDeadline).toLocaleString()}
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#173D30]">
                  {task.foodName}
                </h3>
                <div className="text-xs text-[#252820]/80 space-y-1">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#173D30] shrink-0" />
                    <span>
                      <strong>Pickup:</strong> {task.pickupLocation}
                      {task.pickupCity ? ` (${task.pickupCity})` : ''}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#E98A51] shrink-0" />
                    <span>
                      <strong>Destination:</strong> {task.destination}
                      {task.destinationCity ? ` (${task.destinationCity})` : ''}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={busyId === task.deliveryId}
                onClick={() => void handleAccept(task.deliveryId)}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 disabled:opacity-50 whitespace-nowrap self-start md:self-center"
              >
                {busyId === task.deliveryId ? 'Accepting...' : 'Accept Delivery Task'}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
