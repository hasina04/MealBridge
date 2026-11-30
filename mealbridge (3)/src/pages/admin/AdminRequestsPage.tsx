import { ClipboardList, Search } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAdminOverview } from './useAdminOverview';

const METHOD_LABEL: Record<string, string> = {
  donor_delivery: 'Donor Delivery',
  ngo_pickup: 'NGO Direct Pickup',
  volunteer_delivery: 'Volunteer Delivery',
};

export function AdminRequestsPage() {
  const { data, loading, error } = useAdminOverview();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const donationsById = new Map((data?.donations || []).map((d) => [d.donationId, d]));

  const requests = (data?.requests || []).filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const don = donationsById.get(r.donationId);
      return (
        r.receiverOrganization.toLowerCase().includes(q) ||
        r.receiverName.toLowerCase().includes(q) ||
        (don?.foodName || '').toLowerCase().includes(q) ||
        (don?.donorOrganization || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <DashboardShell title="Food Requests" subtitle="NGO Claims & Fulfilment Status">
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
            placeholder="Search by NGO, donor, or food item..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="Ready for Pickup">Ready for Pickup</option>
          <option value="Picked Up">Picked Up</option>
          <option value="In Transit">In Transit</option>
          <option value="Delivered">Delivered</option>
          <option value="Completed">Completed</option>
          <option value="Rejected">Rejected</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {!loading && requests.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No food requests recorded"
          description="Requests submitted by verified NGOs for surplus food appear here in real time."
        />
      ) : (
        <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#252820]/10 text-xs text-[#252820]/65 bg-[#F5EEDB]/60">
                  <th className="py-3 px-4 font-semibold">Food Item &amp; Donor</th>
                  <th className="py-3 px-4 font-semibold">NGO / Receiver</th>
                  <th className="py-3 px-4 font-semibold">Quantity</th>
                  <th className="py-3 px-4 font-semibold">Method</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Requested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252820]/10">
                {requests.map((r) => {
                  const don = donationsById.get(r.donationId);
                  return (
                    <tr key={r.requestId} className="hover:bg-white/50">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#173D30]">
                          {don?.foodName || r.donationId}
                        </p>
                        <p className="text-xs text-[#252820]/65">
                          {don?.donorOrganization || r.donorId}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[#252820]">{r.receiverOrganization}</p>
                        <p className="text-xs text-[#252820]/65">{r.receiverName}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs tabular-nums">
                        {r.allocatedQuantity || r.requestedQuantity} {don?.quantityUnit || 'units'}{' '}
                        · {r.requestedServings} servings
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#252820]/80">
                        {METHOD_LABEL[r.fulfilmentMethod] || r.fulfilmentMethod}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusText status={r.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#252820]/65 tabular-nums whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
