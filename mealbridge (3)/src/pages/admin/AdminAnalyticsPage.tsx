import { BarChart3, ShieldCheck } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAdminOverview } from './useAdminOverview';

export function AdminAnalyticsPage() {
  const { data, loading, error } = useAdminOverview();

  const impacts = data?.impactRecords || [];
  const adminLogs = data?.adminLogs || [];

  const totalServings = impacts.reduce((sum, i) => sum + (i.servingsDistributed || 0), 0);
  const totalQuantity = impacts.reduce((sum, i) => sum + (i.quantityDistributed || 0), 0);
  const byMethod = {
    volunteer_delivery: impacts.filter((i) => i.fulfilmentMethod === 'volunteer_delivery').length,
    ngo_pickup: impacts.filter((i) => i.fulfilmentMethod === 'ngo_pickup').length,
    donor_delivery: impacts.filter((i) => i.fulfilmentMethod === 'donor_delivery').length,
  };

  return (
    <DashboardShell title="Impact Analytics & Audit Trail" subtitle="Verified Completion Records">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      {!loading && impacts.length === 0 ? (
        <div className="mb-8">
          <EmptyState
            icon={BarChart3}
            title="No completed redistributions recorded yet"
            description="Impact metrics on MEALBRIDGE are calculated exclusively from real completed collection and OTP-verified delivery records."
          />
        </div>
      ) : (
        <div className="space-y-8 mb-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5">
              <p className="text-xs text-[#252820]/65">Completed Redistributions</p>
              <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
                {loading ? '—' : impacts.length}
              </p>
            </div>
            <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5">
              <p className="text-xs text-[#252820]/65">Verified Servings Distributed</p>
              <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
                {loading ? '—' : totalServings.toLocaleString()}
              </p>
            </div>
            <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5">
              <p className="text-xs text-[#252820]/65">Total Food Units / Weight</p>
              <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
                {loading ? '—' : totalQuantity.toLocaleString()}
              </p>
            </div>
          </div>

          <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#173D30] mb-4">
              Fulfilment Method Breakdown
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-white border border-[#252820]/10">
                <p className="text-xs text-[#252820]/65">Volunteer Delivery (OTP Verified)</p>
                <p className="mt-1 font-serif text-2xl font-bold text-[#173D30] tabular-nums">
                  {byMethod.volunteer_delivery}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#252820]/10">
                <p className="text-xs text-[#252820]/65">NGO Direct Pickup</p>
                <p className="mt-1 font-serif text-2xl font-bold text-[#173D30] tabular-nums">
                  {byMethod.ngo_pickup}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#252820]/10">
                <p className="text-xs text-[#252820]/65">Donor Direct Delivery</p>
                <p className="mt-1 font-serif text-2xl font-bold text-[#173D30] tabular-nums">
                  {byMethod.donor_delivery}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}

      <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
        <h2 className="font-serif text-xl font-semibold text-[#173D30] mb-4">
          Administrator Audit Log
        </h2>
        {!loading && adminLogs.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No audit events logged yet"
            description="Every verification, suspension, report moderation, and feedback response writes an immutable audit log entry."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#252820]/10 text-[#252820]/65">
                  <th className="py-2.5 px-3 font-semibold">Timestamp</th>
                  <th className="py-2.5 px-3 font-semibold">Action</th>
                  <th className="py-2.5 px-3 font-semibold">Target</th>
                  <th className="py-2.5 px-3 font-semibold">Administrator</th>
                  <th className="py-2.5 px-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252820]/10">
                {adminLogs.map((log) => (
                  <tr key={log.logId}>
                    <td className="py-2.5 px-3 tabular-nums whitespace-nowrap text-[#252820]/70">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#173D30]">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-3">
                      {log.targetType}: {log.targetId}
                    </td>
                    <td className="py-2.5 px-3">{log.adminEmail || log.adminId}</td>
                    <td className="py-2.5 px-3 text-[#252820]/75">{log.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
