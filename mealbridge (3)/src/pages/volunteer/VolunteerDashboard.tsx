import { CheckCircle2, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { DeliverySummary } from '../../types';

export function VolunteerDashboard() {
  const { user, setUser } = useAuth();
  const { lastEventTick } = useRealtime();
  const { showToast } = useToast();
  const [deliveries, setDeliveries] = useState<DeliverySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const res = await api.getDeliveries();
      setDeliveries(res.deliveries);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load volunteer delivery tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  const handleToggleAvailability = async () => {
    if (!user) return;
    setToggling(true);
    try {
      const res = await api.updateProfile({ isAvailable: !user.isAvailable });
      setUser(res.user);
      showToast({
        type: 'success',
        title: res.user.isAvailable ? 'Marked as Available' : 'Marked as Unavailable',
      });
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not update availability',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setToggling(false);
    }
  };

  const openTasks = deliveries.filter(
    (d) => d.deliveryStatus === 'Pending' && !d.volunteerId
  );
  const myActive = deliveries.filter(
    (d) =>
      d.volunteerId === user?.uid &&
      ['Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit', 'Delivered'].includes(
        d.deliveryStatus
      )
  );
  const myCompleted = deliveries.filter(
    (d) => d.volunteerId === user?.uid && d.deliveryStatus === 'Completed'
  );

  return (
    <DashboardShell
      title="Volunteer Dashboard"
      subtitle={user?.serviceArea || 'Delivery Partner'}
      action={
        <button
          type="button"
          disabled={toggling}
          onClick={() => void handleToggleAvailability()}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            user?.isAvailable
              ? 'bg-[#D9F078] text-[#173D30]'
              : 'bg-[#252820]/10 text-[#252820]'
          }`}
        >
          {user?.isAvailable ? 'Status: Available' : 'Status: Unavailable'}
        </button>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Available Delivery Tasks', value: openTasks.length },
          { label: 'Active Assigned Tasks', value: myActive.length },
          { label: 'Completed Deliveries', value: myCompleted.length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
          >
            <p className="text-xs text-[#252820]/65">{stat.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
              {loading ? '—' : stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">
              Active Delivery Assignments
            </h2>
            <Link
              to="/volunteer/assigned"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              Manage tasks
            </Link>
          </div>
          {!loading && myActive.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No active delivery assignments"
              description="Accept an open delivery task from Available Tasks when you are ready to transport food."
              action={
                <Link
                  to="/volunteer/available"
                  className="inline-flex px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                >
                  View Available Tasks
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {myActive.map((d) => (
                <div key={d.deliveryId} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#173D30] truncate">{d.foodName}</p>
                    <p className="text-xs text-[#252820]/65 truncate mt-0.5">
                      {d.pickupLocation} → {d.destination}
                    </p>
                  </div>
                  <StatusText status={d.deliveryStatus} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">
              Open Tasks in Queue
            </h2>
            <Link
              to="/volunteer/available"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              Browse queue
            </Link>
          </div>
          {!loading && openTasks.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="No open volunteer delivery tasks"
              description="Only real donor-approved volunteer delivery requests appear here. Check back soon."
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {openTasks.slice(0, 5).map((d) => (
                <div key={d.deliveryId} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#173D30] truncate">{d.foodName}</p>
                    <p className="text-xs text-[#252820]/65 truncate mt-0.5">
                      {d.pickupCity || d.pickupLocation} → {d.destinationCity || d.destination}
                    </p>
                  </div>
                  <Link
                    to="/volunteer/available"
                    className="text-xs font-semibold text-[#173D30] underline shrink-0"
                  >
                    Inspect
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
