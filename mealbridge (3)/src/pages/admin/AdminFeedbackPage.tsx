import { Flag, Mail, MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { StarRating } from '../../components/common/StarRating';
import { StatusText } from '../../components/common/StatusText';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import type { FeedbackItem, ListingReport, ResolutionStatus } from '../../types';
import { useAdminOverview } from './useAdminOverview';

export function AdminFeedbackPage() {
  const { data, loading, error, reload } = useAdminOverview();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'feedback' | 'reports' | 'inquiries'>('feedback');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');

  const [fbModal, setFbModal] = useState<FeedbackItem | null>(null);
  const [fbResponse, setFbResponse] = useState('');
  const [fbStatus, setFbStatus] = useState<ResolutionStatus>('Resolved');

  const [reportModal, setReportModal] = useState<{
    report: ListingReport;
    nextStatus: 'Reviewed' | 'Action Taken' | 'Dismissed';
  } | null>(null);
  const [reportNote, setReportNote] = useState('');
  const [processing, setProcessing] = useState(false);

  const feedbackList = (data?.feedback || []).filter((f) => {
    if (categoryFilter !== 'all' && f.category !== categoryFilter) return false;
    if (roleFilter !== 'all' && f.userRole !== roleFilter) return false;
    if (ratingFilter !== 'all' && Math.round(f.overallRating) !== Number(ratingFilter)) return false;
    return true;
  });

  const reports = data?.reports || [];
  const contactMessages = data?.contactMessages || [];

  const handleRespondFeedback = async () => {
    if (!fbModal) return;
    setProcessing(true);
    try {
      await api.respondFeedback(fbModal.feedbackId, fbResponse.trim(), fbStatus);
      showToast({ type: 'success', title: 'Feedback response saved' });
      setFbModal(null);
      setFbResponse('');
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not save response',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleResolveReport = async () => {
    if (!reportModal) return;
    setProcessing(true);
    try {
      await api.resolveReport(reportModal.report.reportId, reportModal.nextStatus, reportNote);
      showToast({ type: 'success', title: `Report marked ${reportModal.nextStatus}` });
      setReportModal(null);
      setReportNote('');
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Report update failed',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkContact = async (
    messageId: string,
    status: 'New' | 'Reviewed' | 'Responded'
  ) => {
    try {
      await api.updateContactStatus(messageId, status);
      showToast({ type: 'success', title: `Inquiry marked ${status}` });
      await reload();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Could not update inquiry',
        message: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <DashboardShell title="Feedback, Reports & Inquiries" subtitle="Trust & Community Governance">
      {error && (
        <div className="mb-6 p-4 rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-6 border-b border-[#252820]/10 pb-3">
        {[
          { id: 'feedback' as const, label: `Verified Feedback (${data?.feedback.length || 0})` },
          { id: 'reports' as const, label: `Listing Reports (${reports.length})` },
          { id: 'inquiries' as const, label: `Contact Inquiries (${contactMessages.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
              tab === item.id
                ? 'bg-[#173D30] text-[#F5EEDB]'
                : 'bg-[#FAF6EA] border border-[#252820]/15 text-[#252820] hover:bg-[#173D30]/5'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'feedback' && (
        <>
          <div className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-4 mb-6 flex flex-wrap gap-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
            >
              <option value="all">All categories</option>
              <option value="General">General</option>
              <option value="Food Quality">Food Quality</option>
              <option value="Delivery">Delivery</option>
              <option value="User Experience">User Experience</option>
              <option value="Technical Issue">Technical Issue</option>
              <option value="Suggestion">Suggestion</option>
              <option value="Complaint">Complaint</option>
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
            >
              <option value="all">All roles</option>
              <option value="donor">Donors</option>
              <option value="ngo">NGOs</option>
              <option value="volunteer">Volunteers</option>
            </select>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-[#252820]/15 rounded-lg"
            >
              <option value="all">All star ratings</option>
              <option value="5">5 stars</option>
              <option value="4">4 stars</option>
              <option value="3">3 stars</option>
              <option value="2">2 stars</option>
              <option value="1">1 star</option>
            </select>
          </div>

          {!loading && feedbackList.length === 0 ? (
            <EmptyState
              icon={MessageSquare}
              title="No feedback records match these filters"
              description="Verified transaction ratings and comments submitted by participants appear here."
            />
          ) : (
            <div className="space-y-4">
              {feedbackList.map((f) => (
                <article
                  key={f.feedbackId}
                  className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-3">
                        <StarRating value={f.overallRating} size="sm" />
                        <span className="text-xs font-semibold text-[#173D30]">{f.category}</span>
                        <StatusText status={f.resolutionStatus} />
                      </div>
                      <p className="text-xs text-[#252820]/65 mt-1 capitalize">
                        {f.userOrganization || f.userName} ({f.userRole}) ·{' '}
                        {new Date(f.createdAt).toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setFbModal(f);
                        setFbResponse(f.adminResponse || '');
                        setFbStatus(f.resolutionStatus);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-[#173D30]/30 text-[#173D30] hover:bg-[#173D30]/5 whitespace-nowrap shrink-0"
                    >
                      {f.adminResponse ? 'Update Response' : 'Respond'}
                    </button>
                  </div>

                  <p className="text-sm text-[#252820]/85 mt-3 leading-relaxed">{f.comment}</p>
                  <p className="text-[11px] text-[#252820]/60 mt-2 tabular-nums">
                    Quality {f.foodQualityRating}/5 · Communication {f.communicationRating}/5 ·
                    Delivery {f.deliveryRating}/5 · Platform {f.platformRating}/5
                  </p>

                  {f.adminResponse && (
                    <div className="mt-3 p-3 rounded-xl bg-white border border-[#252820]/10 text-xs">
                      <span className="font-semibold text-[#173D30]">Admin Response: </span>
                      <span>{f.adminResponse}</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'reports' &&
        (!loading && reports.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No food listing reports"
            description="When users report an unsafe or inaccurate food listing, it appears here for moderation."
          />
        ) : (
          <div className="space-y-4">
            {reports.map((r) => (
              <article
                key={r.reportId}
                className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-lg font-semibold text-[#173D30]">
                        {r.foodName}
                      </h2>
                      <StatusText status={r.status} />
                    </div>
                    <p className="text-xs text-[#252820]/65 mt-1">
                      Reason: <strong className="text-[#252820]">{r.reason}</strong> · Reported by{' '}
                      {r.reporterName} · {new Date(r.createdAt).toLocaleString()}
                    </p>
                    <p className="text-sm text-[#252820]/85 mt-2">{r.details}</p>
                    {r.adminNote && (
                      <p className="text-xs text-[#173D30] mt-2 font-medium">
                        Admin Note: {r.adminNote}
                      </p>
                    )}
                  </div>

                  {r.status === 'Open' && (
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setReportModal({ report: r, nextStatus: 'Action Taken' });
                          setReportNote('');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                      >
                        Mark Action Taken
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReportModal({ report: r, nextStatus: 'Dismissed' });
                          setReportNote('');
                        }}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#252820]/20 text-[#252820]"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        ))}

      {tab === 'inquiries' &&
        (!loading && contactMessages.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No contact inquiries yet"
            description="Messages submitted from the public Contact page appear here."
          />
        ) : (
          <div className="space-y-4">
            {contactMessages.map((m) => (
              <article
                key={m.messageId}
                className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="font-serif text-lg font-semibold text-[#173D30]">
                        {m.subject}
                      </h2>
                      <StatusText status={m.status} />
                    </div>
                    <p className="text-xs text-[#252820]/65 mt-1">
                      {m.name} ({m.email}) {m.organization ? `· ${m.organization}` : ''} ·{' '}
                      {new Date(m.createdAt).toLocaleString()}
                    </p>
                    <p className="text-sm text-[#252820]/85 mt-2 whitespace-pre-line">{m.message}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {m.status === 'New' && (
                      <button
                        type="button"
                        onClick={() => void handleMarkContact(m.messageId, 'Reviewed')}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#173D30]/30 text-[#173D30]"
                      >
                        Mark Reviewed
                      </button>
                    )}
                    {m.status !== 'Responded' && (
                      <button
                        type="button"
                        onClick={() => void handleMarkContact(m.messageId, 'Responded')}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                      >
                        Mark Responded
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ))}

      <ConfirmDialog
        open={Boolean(fbModal)}
        title="Respond to User Feedback"
        description="Write an official administrator reply and update the resolution status. User star ratings and comments remain unchanged."
        confirmLabel="Save Response"
        loading={processing}
        onConfirm={() => void handleRespondFeedback()}
        onCancel={() => setFbModal(null)}
      >
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#252820]/75 mb-1">
              Resolution Status
            </label>
            <select
              value={fbStatus}
              onChange={(e) => setFbStatus(e.target.value as ResolutionStatus)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            >
              <option value="Open">Open</option>
              <option value="In Review">In Review</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#252820]/75 mb-1">
              Administrator Response
            </label>
            <textarea
              rows={3}
              value={fbResponse}
              onChange={(e) => setFbResponse(e.target.value)}
              placeholder="Write a transparent follow-up for the member..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
            />
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(reportModal)}
        title={`Mark Report: ${reportModal?.nextStatus || ''}`}
        description={`Record resolution for report on "${reportModal?.report.foodName}".`}
        confirmLabel="Save Resolution"
        loading={processing}
        onConfirm={() => void handleResolveReport()}
        onCancel={() => setReportModal(null)}
      >
        <div>
          <label className="block text-xs font-medium text-[#252820]/75 mb-1">
            Moderation Note
          </label>
          <textarea
            rows={2}
            value={reportNote}
            onChange={(e) => setReportNote(e.target.value)}
            placeholder="Describe what action or verification was completed..."
            className="w-full px-3 py-2 text-sm bg-white border border-[#252820]/20 rounded-lg"
          />
        </div>
      </ConfirmDialog>
    </DashboardShell>
  );
}
