import { useEffect, useState } from 'react';
import { ApiService } from '@core/api/apiService';
import { useApp } from '@core/store/AppContext';
import { formatWhen } from '@core/utils/formatWhen';
import { translate } from '@helpers/translate';
import { storageGet, storageSet, triggerHaptic } from '@platform/nativeBridge';

export type NotificationsRole = 'student' | 'instructor';
/** The server can only mark them as read, so this browser remembers which ones were cleared. It sends 50 at most. */
const CLEARED_KEY = 'drevo_cleared_notifications', KEEP_CLEARED = 200;
const COACH_ROLES = ['independent_driver', 'center_driver'];

/** The notifications of a student or a coach, newest first as the server sends them. */
export function useNotifications(role: NotificationsRole, onOpenItem?: () => void) {
  const app = useApp();
  const [cleared, setCleared] = useState<string[]>([]);
  useEffect(() => {
    void storageGet(CLEARED_KEY).then((saved) => {
      try { const ids = JSON.parse(saved ?? '[]'); if (Array.isArray(ids)) setCleared(ids); } catch { /* nothing usable */ }
    });
  }, []);
  const list = app.partnerNotifications.filter((n) => !cleared.includes(n.id) && (role === 'instructor' ? COACH_ROLES.includes(n.recipientRole) : n.recipientRole === 'student'));
  const isPushOn = app.notificationPermission === 'granted';

  const markAllRead = async () => {
    triggerHaptic('light');
    if (role === 'student') {
      await app.markAllStudentNotificationsRead();
      return;
    }
    for (const coach of COACH_ROLES) await ApiService.markAllNotificationsRead(coach);
    await app.refreshCenterEcosystem();
  };
  const togglePush = async () => {
    triggerHaptic('light');
    const isAllowed = isPushOn || (await app.requestNotificationPermission()) === 'granted';
    app.setShowBookingSuccessToast(translate(isPushOn ? 'notifications.pushInSettings' : isAllowed ? 'notifications.pushOn' : 'notifications.pushRefused'));
  };

  return {
    items: list.map((n) => ({ id: n.id, isRead: n.isRead, title: app.isRtl ? n.titleAr : n.titleEn, text: app.isRtl ? n.messageAr : n.messageEn, when: formatWhen(n.createdAt, app.isRtl) })),
    hasUnread: list.some((n) => !n.isRead),
    isPushOn,
    pushText: translate(role === 'student' ? 'notifications.pushForStudent' : 'notifications.pushForCoach'),
    togglePush: () => void togglePush(),
    markAllRead: () => void markAllRead(),
    /** Takes them off this page for good, in this browser. The server marks them as read. */
    clearAll: () => {
      triggerHaptic('light');
      const all = [...cleared, ...list.map((n) => n.id)].slice(-KEEP_CLEARED);
      setCleared(all);
      void storageSet(CLEARED_KEY, JSON.stringify(all));
      void markAllRead();
    },
    openItem: (id: string, isRead: boolean) => {
      if (!isRead) void app.markNotificationRead(id);
      onOpenItem?.();
    },
  };
}
export type NotificationItem = ReturnType<typeof useNotifications>['items'][number];
