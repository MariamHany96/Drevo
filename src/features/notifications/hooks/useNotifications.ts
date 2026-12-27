import { useState } from 'react';
import { ApiService } from '@core/api/apiService';
import { useApp } from '@core/store/AppContext';
import { formatWhen } from '@core/utils/formatWhen';
import { translate } from '@helpers/translate';
import { triggerHaptic } from '@platform/nativeBridge';

export type NotificationsRole = 'student' | 'instructor';
const COACH_ROLES = ['independent_driver', 'center_driver'];

/** The notifications of a student or a coach, newest first as the server sends them. */
export function useNotifications(role: NotificationsRole, onOpenItem?: () => void) {
  const app = useApp();
  const [cleared, setCleared] = useState<string[]>([]);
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
    if (!isPushOn) await app.requestNotificationPermission();
    app.setShowBookingSuccessToast(translate(isPushOn ? 'notifications.pushInSettings' : 'notifications.pushOn'));
  };

  return {
    items: list.map((n) => ({ id: n.id, isRead: n.isRead, title: app.isRtl ? n.titleAr : n.titleEn, text: app.isRtl ? n.messageAr : n.messageEn, when: formatWhen(n.createdAt, app.isRtl) })),
    hasUnread: list.some((n) => !n.isRead),
    isPushOn,
    pushText: translate(role === 'student' ? 'notifications.pushForStudent' : 'notifications.pushForCoach'),
    togglePush: () => void togglePush(),
    markAllRead: () => void markAllRead(),
    /** Takes them off this page until it is loaded again. The server only marks them as read. */
    clearAll: () => {
      triggerHaptic('light');
      setCleared((ids) => [...ids, ...list.map((n) => n.id)]);
      void markAllRead();
    },
    openItem: (id: string, isRead: boolean) => {
      if (!isRead) void app.markNotificationRead(id);
      onOpenItem?.();
    },
  };
}
export type NotificationItem = ReturnType<typeof useNotifications>['items'][number];
