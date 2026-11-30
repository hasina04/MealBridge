import { History, MessageSquarePlus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { EmptyState } from '../../components/common/EmptyState';
import { StatusText } from '../../components/common/StatusText';
import { FeedbackModal } from '../../components/feedback/FeedbackModal';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useAuth } from '../../context/AuthContext';
import { useRealtime } from '../../context/RealtimeContext';
import { api } from '../../services/api';
import type { DeliverySummary } from '../../types';

export function VolunteerHistoryPage() {
  const { user } = useAuth();
  const { lastEventTick } = useRealtime();
  const [deliveries, setDeliveries] = useState<DeliverySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackDelivery, setFeedbackDelivery] = useState<DeliverySummary | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.getDeliveries();
      setDeliveries(
        res.deliveries.filter(
          (d) =>
            d.volunteerId === user?.uid &&
            ['Completed', 'Cancelled'].includes(d.deliveryStatus)
        )
      );
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    void load();
  }, [load, lastEventTick]);

  return (
    <DashboardShell title="Delivery History" subtitle="Completed & Closed Deliveries">
      {!loading && deliveries.length === 0 ? (
        <EmptyState
          icon={History}
          title="No delivery history yet"
          description="Completed and cancelled delivery assignments appear here."
        />
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => (
            <div
              key={d.deliveryId}
              className="border border-[#252820]/12 bg-[#FAF6EA] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#252820]/65">
                  <StatusText status={d.deliveryStatus} />
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(d.deliveredAt || d.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#173D30] mt-1">
                  {d.foodName}
                </h3>
                <p className="text-xs text-[#252820]/75 mt-1 tabular-nums">
                  {d.pickupLocation} → {d.destination} · {d.quantity} {d.quantityUnit} (
                  {d.servings} servings)
                </p>
              </div>

              {d.deliveryStatus === 'Completed' && (
                <div className="shrink-0">
                  {d.hasFeedbackFromMe ? (
                    <span className="text-xs font-semibold text-[#173D30]">
                      Feedback Submitted
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setFeedbackDelivery(d)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB]"
                    >
                      <MessageSquarePlus className="w-4 h-4" />
                      <span>Submit Feedback</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {feedbackDelivery && (
        <FeedbackModal
          open={Boolean(feedbackDelivery)}
          requestId={feedbackDelivery.requestId}
          titleLabel={`${feedbackDelivery.foodName} Delivery`}
          onClose={() => setFeedbackDelivery(null)}
          onSuccess={() => void load()}
        />
      )}
    </DashboardShell>
  );
}
