import {
  AlertTriangle,
  BarChart3,
  ClipboardList,
  ShieldCheck,
  Truck,
  UserCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAdminOverview } from './useAdminOverview';

export function AdminDashboard() {
  const { data, loading, error } = useAdminOverview();

  const users = data?.users || [];
  const donations = data?.donations || [];
  const requests = data?.requests || [];
  const deliveries = data?.deliveries || [];
  const feedback = data?.feedback || [];
  const reports = data?.reports || [];
  const contactMessages = data?.contactMessages || [];
  const adminLogs = data?.adminLogs || [];

  const pendingVerifications = users.filter(
    (u) => u.role !== 'admin' && u.verificationStatus === 'pending'
  );
  const openComplaints = feedback.filter(
    (f) => f.category === 'Complaint' && f.resolutionStatus !== 'Resolved'
  );
  const openReports = reports.filter((r) => r.status === 'Open');
  const unreadContacts = contactMessages.filter((m) => m.status === 'New');

  const stats = [
    {
      label: 'Registered Accounts',
      value: users.filter((u) => u.role !== 'admin').length,
      to: '/admin/users',
      icon: Users,
    },
    {
      label: 'Pending Verifications',
      value: pendingVerifications.length,
      to: '/admin/verifications',
      icon: UserCheck,
    },
    {
      label: 'Food Donations',
      value: donations.length,
      to: '/admin/donations',
      icon: UtensilsCrossed,
    },
    {
      label: 'Food Requests',
      value: requests.length,
      to: '/admin/requests',
      icon: ClipboardList,
    },
    {
      label: 'Volunteer Deliveries',
      value: deliveries.length,
      to: '/admin/deliveries',
      icon: Truck,
    },
    {
      label: 'Open Reports & Complaints',
      value: openReports.length + openComplaints.length + unreadContacts.length,
      to: '/admin/feedback',
      icon: AlertTriangle,
    },
  ];

  return (
    <DashboardShell
      title="Administrator Overview"
      subtitle="Platform Governance"
      action={
        <Link
          to="/admin/analytics"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#173D30] text-[#F5EEDB] text-xs font-semibold hover:bg-[#173D30]/90 whitespace-nowrap"
        >
          <BarChart3 className="w-4 h-4" />
          <span>Impact Analytics</span>
        </Link>
      }
    >
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 hover:border-[#173D30]/35 transition-colors flex items-start justify-between gap-4"
            >
              <div>
                <p className="text-xs text-[#252820]/65">{item.label}</p>
                <p className="mt-2 font-serif text-3xl font-bold text-[#173D30] tabular-nums">
                  {loading ? '—' : item.value}
                </p>
              </div>
              <Icon className="w-5 h-5 text-[#173D30]/60 shrink-0" />
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">
              Verification Queue
            </h2>
            <Link
              to="/admin/verifications"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              Review all
            </Link>
          </div>
          {!loading && pendingVerifications.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No pending verifications"
              description="All submitted donor, NGO, and volunteer accounts have been reviewed."
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {pendingVerifications.slice(0, 6).map((u) => (
                <div key={u.uid} className="py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-[#173D30] truncate">
                      {u.organizationName || u.name}
                    </p>
                    <p className="text-xs text-[#252820]/65 truncate mt-0.5 capitalize">
                      {u.role} · {u.city || u.serviceArea || u.email}
                    </p>
                  </div>
                  <StatusText status={u.verificationStatus} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-xl font-semibold text-[#173D30]">
              Recent Governance Activity
            </h2>
            <Link
              to="/admin/analytics"
              className="text-xs font-semibold text-[#173D30] hover:underline"
            >
              Full audit log
            </Link>
          </div>
          {!loading && adminLogs.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No governance actions recorded yet"
              description="Administrative verifications, suspensions, and report resolutions appear here automatically."
            />
          ) : (
            <div className="divide-y divide-[#252820]/10">
              {adminLogs.slice(0, 6).map((log) => (
                <div key={log.logId} className="py-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs font-semibold text-[#173D30]">{log.action}</p>
                    <span className="text-[11px] text-[#252820]/55 tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-[#252820]/75 mt-1 truncate">
                    {log.details || `${log.targetType} (${log.targetId})`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </DashboardShell>
  );
}
