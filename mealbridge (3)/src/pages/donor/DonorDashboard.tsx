import { ClipboardList, PackagePlus, UtensilsCrossed } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { api } from '../../services/api';
import type { Donation, FoodRequest } from '../../types';

export function DonorDashboard() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const [donations, setDonations] = useState<Donation[]>([]);
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      setError('');
      const [donRes, reqRes] = await Promise.all([
        api.getDonations('mine'),
        api.getRequests(),
      ]);
      setDonations(donRes.donations);
      setRequests(reqRes.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load donor workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData, lastEventTick]);

  const activeCount = donations.filter((d) =>
    ['Available', 'Requested', 'Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit'].includes(
      d.status
    )
  ).length;
  const completedCount = donations.filter((d) => d.status === 'Completed').length;
  const pendingRequestsCount = requests.filter((r) => r.status === 'Pending').length;
  const totalServingsShared = requests
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + r.requestedServings, 0);

  return (
    <DashboardShell
      title="Donor Dashboard"
      subtitle={user?.organizationName}
      action={
        <Link
          to="/donor/create"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 whitespace-nowrap"
        >
          <PackagePlus className="w-4 h-4" />
          <span>Create Donation</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Listings', value: donations.length },
          { label: 'Active Listings', value: activeCount },
          { label: 'Pending Requests', value: pendingRequestsCount },
          { label: 'Completed Servings', value: totalServingsShared },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
          >
            <p className="text-xs text-[#252820]/65">{kpi.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
              {loading ? '—' : kpi.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Donations */}
        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">Recent Donations</h2>
            <Link
              to="/donor/donations"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              View all
            </Link>
          </div>

          {!loading && donations.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No donations published yet"
              description="Share your first surplus meal listing so verified local NGOs can request it."
              action={
                <Link
                  to="/donor/create"
                  className="inline-flex px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                >
                  Create First Donation
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {donations.slice(0, 5).map((d) => (
                <div key={d.donationId} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      to={`/donor/donations/${d.donationId}`}
                      className="font-medium text-sm text-[#173D30] hover:underline truncate block"
                    >
                      {d.foodName}
                    </Link>
                    <p className="text-xs text-[#252820]/65 tabular-nums mt-0.5">
                      {d.availableQuantity} / {d.quantity} {d.quantityUnit} · {d.servings} servings
                    </p>
                  </div>
                  <StatusText status={d.status} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Incoming Requests */}
        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">Incoming Requests</h2>
            <Link
              to="/donor/requests"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              Manage requests
            </Link>
          </div>

          {!loading && requests.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No requests yet"
              description="When verified NGOs request your surplus food, their requests will appear here."
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {requests.slice(0, 5).map((r) => (
                <div key={r.requestId} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#173D30] truncate">
                      {r.receiverOrganization}
                    </p>
                    <p className="text-xs text-[#252820]/65 truncate mt-0.5">
                      {r.donation?.foodName || 'Food listing'} · {r.requestedQuantity}{' '}
                      {r.donation?.quantityUnit || 'units'}
                    </p>
                  </div>
                  <StatusText status={r.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {completedCount > 0 && (
        <div className="mt-6 text-xs text-[#252820]/70">
          Completed donations: <strong className="tabular-nums">{completedCount}</strong> · Visit{' '}
          <Link to="/donor/history" className="text-[#173D30] font-semibold underline">
            Donation History
          </Link>{' '}
          to submit feedback on completed handoffs.
        </div>
      )}
    </DashboardShell>
  );
}
