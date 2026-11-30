import { Search, Users } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { UserProfile } from '../../types';
import { useAdminOverview } from './useAdminOverview';

export function AdminUsersPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'donor' | 'ngo' | 'volunteer'>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'verified' | 'pending' | 'rejected' | 'suspended'
  >('all');
  const [targetUser, setTargetUser] = useState<UserProfile | null>(null);
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const users = (data?.users || []).filter((u) => u.role !== 'admin');

  const filtered = users.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter === 'suspended' && !u.isSuspended) return false;
    if (
      statusFilter !== 'all' &&
      statusFilter !== 'suspended' &&
      u.verificationStatus !== statusFilter
    ) {
      return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.organizationName.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleConfirmSuspend = async () => {
    if (!targetUser) return;
    setProcessing(true);
    try {
      const nextSuspended = !targetUser.isSuspended;
      await api.suspendUser(targetUser.uid, nextSuspended, reason);
      showToast({
        type: 'success',
        title: nextSuspended ? 'Account suspended' : 'Account reinstated',
      });
      setTargetUser(null);
      setReason('');
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action failed',
        message: err instanceof Error ? err.message : 'Could not update account status.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardShell title="User Management" subtitle="Donors, NGOs & Volunteers">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-4 mb-6 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#252820]/45 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, organization, email, or city..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All roles</option>
          <option value="donor">Donors</option>
          <option value="ngo">NGOs / Receivers</option>
          <option value="volunteer">Volunteers</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All statuses</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {!loading && filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching accounts found"
          description="Registered Donor, NGO, and Volunteer profiles matching your filters will appear here."
        />
      ) : (
        <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#252820]/10 text-xs text-[#252820]/65 bg-[#F5EEDB]/60">
                  <th className="py-3 px-4 font-semibold">Organization / Name</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Location</th>
                  <th className="py-3 px-4 font-semibold">Verification</th>
                  <th className="py-3 px-4 font-semibold">Joined</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252820]/10">
                {filtered.map((u) => (
                  <tr key={u.uid} className="hover:bg-white/50">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#173D30]">
                        {u.organizationName || u.name}
                      </p>
                      <p className="text-xs text-[#252820]/65">
                        {u.name} · {u.email}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 capitalize text-xs font-medium">{u.role}</td>
                    <td className="py-3.5 px-4 text-xs text-[#252820]/75">
                      {u.city || u.serviceArea || '—'}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusText status={u.isSuspended ? 'Suspended' : u.verificationStatus} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#252820]/65 tabular-nums whitespace-nowrap">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setTargetUser(u);
                          setReason('');
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          u.isSuspended
                            ? 'border-[#173D30]/30 text-[#173D30] hover:bg-[#173D30]/5'
                            : 'border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#FEF2F2]'
                        }`}
                      >
                        {u.isSuspended ? 'Reinstate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(targetUser)}
        title={targetUser?.isSuspended ? 'Reinstate Account' : 'Suspend Account'}
        description={
          targetUser?.isSuspended
            ? `Reinstate access for ${targetUser?.organizationName || targetUser?.name}?`
            : `Suspending ${targetUser?.organizationName || targetUser?.name} prevents them from signing in or interacting with listings.`
        }
        confirmLabel={targetUser?.isSuspended ? 'Reinstate User' : 'Suspend User'}
        destructive={!targetUser?.isSuspended}
        loading={processing}
        onConfirm={() => void handleConfirmSuspend()}
        onCancel={() => setTargetUser(null)}
      >
        <div>
          <label className="block text-xs font-medium text-[#252820]/75 mb-1">
            Audit Note / Reason (optional)
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason logged to admin audit trail..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
          />
        </div>
      </ConfirmDialog>
    </DashboardShell>
  );
}
