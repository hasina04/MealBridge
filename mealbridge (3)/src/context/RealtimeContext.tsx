import { collection, onSnapshot, query, where } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { db, isFirebaseConfigured } from '../firebase/config';
import { api } from '../services/api';
import type { AppNotification } from '../types';
import { useAuth } from './AuthContext';

interface RealtimeContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  lastEventTick: number;
  refreshNotifications: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [lastEventTick, setLastEventTick] = useState(0);

  const refreshNotifications = useCallback(async () => {
    if (!user || !isFirebaseConfigured()) {
      setNotifications([]);
      return;
    }
    try {
      const res = await api.getNotifications();
      setNotifications(res.notifications);
    } catch {
      // Ignore transient query errors
    }
  }, [user]);

  useEffect(() => {
    if (!isFirebaseConfigured() || !db) return;

    const bump = () => setLastEventTick((t) => t + 1);

    // Public real-time listeners for impact & community voices
    const unsubImpact = onSnapshot(collection(db, 'impact_records'), bump, () => undefined);
    const unsubFeedback = onSnapshot(collection(db, 'feedback'), bump, () => undefined);

    if (!user) {
      setNotifications([]);
      return () => {
        unsubImpact();
        unsubFeedback();
      };
    }

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', user.uid)),
      (snap) => {
        const items = snap.docs
          .map((d) => d.data() as AppNotification)
          .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setNotifications(items);
      },
      () => undefined
    );

    const unsubDonations = onSnapshot(collection(db, 'donations'), bump, () => undefined);

    const requestsQuery =
      user.role === 'admin'
        ? collection(db, 'requests')
        : user.role === 'donor'
          ? query(collection(db, 'requests'), where('donorId', '==', user.uid))
          : query(collection(db, 'requests'), where('receiverId', '==', user.uid));

    const unsubRequests =
      user.role === 'volunteer'
        ? () => undefined
        : onSnapshot(requestsQuery, bump, () => undefined);

    const deliveriesQuery =
      user.role === 'admin'
        ? collection(db, 'deliveries')
        : user.role === 'donor'
          ? query(collection(db, 'deliveries'), where('donorId', '==', user.uid))
          : user.role === 'ngo'
            ? query(collection(db, 'deliveries'), where('receiverId', '==', user.uid))
            : query(collection(db, 'deliveries'), where('volunteerId', '==', user.uid));

    const unsubDeliveries = onSnapshot(deliveriesQuery, bump, () => undefined);

    return () => {
      unsubImpact();
      unsubFeedback();
      unsubNotifs();
      unsubDonations();
      unsubRequests();
      unsubDeliveries();
    };
  }, [user]);

  const markRead = useCallback(async (id: string) => {
    await api.markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllRead = useCallback(async () => {
    await api.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <RealtimeContext.Provider
      value={{
        notifications,
        unreadCount,
        lastEventTick,
        refreshNotifications,
        markRead,
        markAllRead,
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime must be used within RealtimeProvider');
  return ctx;
}
