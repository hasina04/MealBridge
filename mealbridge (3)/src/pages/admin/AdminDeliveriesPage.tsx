import { Search, Truck } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAdminOverview } from './useAdminOverview';

export function AdminDeliveriesPage() {
  const { data, loading, error } = useAdminOverview();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const deliveries = (data?.deliveries || []).filter((d) => {
    if (statusFilter !== 'all' && d.deliveryStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.foodName.toLowerCase().includes(q) ||
        (d.volunteerName || '').toLowerCase().includes(q) ||
        (d.donorOrganization || '').toLowerCase().includes(q) ||
        (d.receiverOrganization || '').toLowerCase().includes(q) ||
        d.pickupLocation.toLowerCase().includes(q) ||
        d.destination.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardShell title="Delivery Operations" subtitle="Volunteer Transport & OTP Milestones">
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
            placeholder="Search by food item, volunteer, donor, NGO, or route..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All statuses</option>
          <option value="Pending">Pending Volunteer</option>
          <option value="Accepted">Accepted</option>
          <option value="Picked Up">Picked Up</option>
          <option value="In Transit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Completed">Completed</option>
        </select>
      </div>

      {!loading && deliveries.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No volunteer deliveries recorded"
          description="Approved requests assigned to volunteer delivery will appear here with pickup and delivery OTP milestones."
        />
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => (
            <article
              key={d.deliveryId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-lg font-semibold text-[#173D30]">
                      {d.foodName}
                    </h2>
                    <StatusText status={d.deliveryStatus} />
                  </div>
                  <p className="text-xs text-[#252820]/70 mt-1 tabular-nums">
                    {d.quantity} {d.quantityUnit} · {d.servings} servings · Volunteer:{' '}
                    {d.volunteerName || 'Unassigned'}
                  </p>
                </div>
                <span className="text-xs font-mono text-[#252820]/55">{d.deliveryId}</span>
              </div>

              <div className="mt-4 pt-4 border-t border-[#252820]/10 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="font-semibold text-[#252820]/75">Pickup</p>
                  <p className="text-[#252820]/80 mt-0.5">{d.donorOrganization || 'Donor'}</p>
                  <p className="text-[#252820]/65">{d.pickupLocation}</p>
                  {d.pickupConfirmedAt && (
                    <p className="text-[#173D30] mt-1 tabular-nums">
                      OTP confirmed: {new Date(d.pickupConfirmedAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-[#252820]/75">Destination</p>
                  <p className="text-[#252820]/80 mt-0.5">{d.receiverOrganization || 'NGO'}</p>
                  <p className="text-[#252820]/65">{d.destination}</p>
                  {d.deliveredAt && (
                    <p className="text-[#173D30] mt-1 tabular-nums">
                      OTP confirmed: {new Date(d.deliveredAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-[#252820]/75">Schedule</p>
                  <p className="text-[#252820]/70 mt-0.5 tabular-nums">
                    Deadline: {new Date(d.collectionDeadline).toLocaleString()}
                  </p>
                  <p className="text-[#252820]/60 mt-1 tabular-nums">
                    Created: {new Date(d.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
