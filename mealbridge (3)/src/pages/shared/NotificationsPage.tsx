import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState } from '../../components/common/EmptyState';
import { DashboardShell } from '../../components/layout/DashboardShell';
import { useRealtime } from '../../context/RealtimeContext';

export function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead } = useRealtime();

  return (
    <DashboardShell
      title="In-App Notifications"
      subtitle="Activity Feed"
      action={
        unreadCount > 0 ? (
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-[#173D30] text-[#F5EEDB] whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        ) : null
      }
    >
      <p className="text-xs text-[#252820]/70 mb-6">
        Real-time in-app notifications are active for this session. Email/push notifications
        require external SMTP/push credentials.
      </p>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Notifications appear here in real time when donations, requests, deliveries, verifications, or feedback events occur."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n.notificationId}
              className={`border rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                n.isRead
                  ? 'border-[#252820]/10 bg-[#FAF6EA]/70'
                  : 'border-[#173D30]/35 bg-[#FAF6EA]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-[#252820]/60">
                  <span className="uppercase font-semibold text-[#173D30]">{n.type}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                  {!n.isRead && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-[#C2410C]">Unread</span>
                    </>
                  )}
                </div>
                <h3 className="font-serif text-lg font-semibold text-[#173D30] mt-1">
                  {n.title}
                </h3>
                <p className="text-sm text-[#252820]/80 mt-0.5">{n.message}</p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => void markRead(n.notificationId)}
                  className="px-3 py-1.5 text-xs font-semibold border border-[#173D30]/25 rounded-lg text-[#173D30] hover:bg-[#173D30]/5 whitespace-nowrap self-start sm:self-center"
                >
                  Mark read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
