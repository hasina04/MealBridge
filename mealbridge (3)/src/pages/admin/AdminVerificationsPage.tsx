import { ExternalLink, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { UserProfile, VerificationStatus } from '../../types';
import { useAdminOverview } from './useAdminOverview';

export function AdminVerificationsPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { showToast } = useToast();

  const [roleFilter, setRoleFilter] = useState<'all' | 'donor' | 'ngo' | 'volunteer'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | VerificationStatus>('pending');
  const [pendingAction, setPendingAction] = useState<{
    user: UserProfile;
    status: VerificationStatus;
  } | null>(null);
  const [note, setNote] = useState('');
  const [processing, setProcessing] = useState(false);

  const users = (data?.users || []).filter((u) => {
    if (u.role === 'admin') return false;
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (statusFilter !== 'all' && u.verificationStatus !== statusFilter) return false;
    return true;
  });

  const handleConfirmVerification = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    try {
      await api.verifyUser(pendingAction.user.uid, pendingAction.status, note);
      showToast({
        type: 'success',
        title: `Verification marked ${pendingAction.status}`,
      });
      setPendingAction(null);
      setNote('');
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Verification update failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardShell title="Account Verifications" subtitle="Approve Donors, NGOs & Volunteers">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-4 mb-6 flex flex-wrap gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="pending">Pending Review</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="all">All Statuses</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
          className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
        >
          <option value="all">All Roles</option>
          <option value="donor">Donors</option>
          <option value="ngo">NGOs / Receivers</option>
          <option value="volunteer">Volunteers</option>
        </select>
      </div>

      {!loading && users.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No accounts match this verification filter"
          description="Submitted verification details and credentials from registered accounts appear here."
        />
      ) : (
        <div className="space-y-4">
          {users.map((u) => (
            <article
              key={u.uid}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-6"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="font-serif text-xl font-semibold text-[#173D30]">
                      {u.organizationName || u.name}
                    </h2>
                    <StatusText status={u.verificationStatus} />
                  </div>
                  <p className="text-xs text-[#252820]/70 capitalize">
                    {u.role} · {u.organizationType || 'Individual'} · {u.name} ({u.email}) ·{' '}
                    {u.phone}
                  </p>
                  <p className="text-xs text-[#252820]/75">
                    Address: {u.address || '—'} · City / Area: {u.city || u.serviceArea || '—'}
                  </p>
                  {u.role === 'ngo' && (u.ngoRegistrationNumber || u.beneficiaryCount) && (
                    <p className="text-xs text-[#173D30] font-medium">
                      {u.ngoRegistrationNumber ? `NGO Reg #: ${u.ngoRegistrationNumber}` : ''}
                      {u.ngoRegistrationNumber && u.beneficiaryCount ? ' · ' : ''}
                      {u.beneficiaryCount ? `Beneficiaries: ${u.beneficiaryCount}` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {u.verificationStatus !== 'verified' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAction({ user: u, status: 'verified' });
                        setNote('');
                      }}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] hover:bg-[#173D30]/90 whitespace-nowrap"
                    >
                      Approve Verification
                    </button>
                  )}
                  {u.verificationStatus !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPendingAction({ user: u, status: 'rejected' });
                        setNote('');
                      }}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#B91C1C]/30 text-[#B91C1C] hover:bg-[#FEF2F2] whitespace-nowrap"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-[#252820]/10 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="font-semibold text-[#252820]/80">Submitted Verification Details</p>
                  <p className="mt-1 text-[#252820]/75 leading-relaxed">
                    {u.verificationDetails || 'No written verification details provided.'}
                  </p>
                  {u.verificationNote && (
                    <p className="mt-2 text-[#173D30] font-medium">
                      Admin Note: {u.verificationNote}
                    </p>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-[#252820]/80">Supporting Document</p>
                  {u.verificationDocumentUrl ? (
                    <a
                      href={u.verificationDocumentUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-[#173D30] underline"
                    >
                      <span>Open uploaded credential</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <p className="mt-1 text-[#252820]/55">No document file uploaded.</p>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.status === 'verified'
            ? 'Approve Account Verification'
            : 'Reject Account Verification'
        }
        description={
          pendingAction?.status === 'verified'
            ? `Approve ${pendingAction?.user.organizationName || pendingAction?.user.name} as a verified ${pendingAction?.user.role}?`
            : `Reject verification for ${pendingAction?.user.organizationName || pendingAction?.user.name}? They will be notified with your note.`
        }
        confirmLabel={
          pendingAction?.status === 'verified' ? 'Approve Account' : 'Reject Verification'
        }
        destructive={pendingAction?.status === 'rejected'}
        loading={processing}
        onConfirm={() => void handleConfirmVerification()}
        onCancel={() => setPendingAction(null)}
      >
        <div>
          <label className="block text-xs font-medium text-[#252820]/75 mb-1">
            Verification Note (visible to user)
          </label>
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              pendingAction?.status === 'rejected'
                ? 'Explain which registration number or document is missing...'
                : 'Optional approval note...'
            }
            className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
          />
        </div>
      </ConfirmDialog>
    </DashboardShell>
  );
}
