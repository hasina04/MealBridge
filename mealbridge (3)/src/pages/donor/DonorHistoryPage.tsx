import { History, MessageSquarePlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { FeedbackModal } from '../../components/feedback/FeedbackModal';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useRealtime } from '../../context/RealtimeContext';
import { api } from '../../services/api';
import type { FoodRequest } from '../../types';

export function DonorHistoryPage() {
  const { lastEventTick } = useRealtime();
  const [requests, setRequests] = useState<FoodRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackReq, setFeedbackReq] = useState<FoodRequest | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getRequests();
      setRequests(
        res.requests.filter((r) => ['Completed', 'Cancelled', 'Rejected'].includes(r.status))
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  return (
    <DashboardShell title="Donation History" subtitle="Completed & Closed Records">
      {!loading && requests.length === 0 ? (
        <EmptyState
          icon={History}
          title="No completed or closed transactions yet"
          description="Completed, cancelled, and declined food donation records appear here."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((r) => (
            <div
              key={r.requestId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#252820]/65">
                  <StatusText status={r.status} />
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(r.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                  {r.donation?.foodName || 'Food Donation'}
                </h3>
                <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                  Receiver: {r.receiverOrganization} · Allocated:{' '}
                  {r.allocatedQuantity || r.requestedQuantity} {r.donation?.quantityUnit || 'units'}{' '}
                  ({r.requestedServings} servings)
                </p>
              </div>

              {r.status === 'Completed' && (
                <div className="shrink-0">
                  {r.hasFeedbackFromMe ? (
                    <span className="text-xs font-semibold text-[#173D30]">
                      Feedback Submitted
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFeedbackReq(r)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      <span>Give Feedback</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {feedbackReq && (
        <FeedbackModal
          open={Boolean(feedbackReq)}
          requestId={feedbackReq.requestId}
          titleLabel={`${feedbackReq.donation?.foodName || 'Donation'} · ${feedbackReq.receiverOrganization}`}
          onClose={() => setFeedbackReq(null)}
          onSuccess={() => void load()}
        />
      )}
    </DashboardShell>
  );
}
