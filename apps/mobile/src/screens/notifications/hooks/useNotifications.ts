import { useApp } from '../../../context/MobileAppContext';
import type { PartnerNotification } from '../../../core/types';
import type { IconName } from '../../../core/types/components';
import type { ColorName } from '../../../core/utils/designTokens';
import { formatWhen } from '../../../core/utils/formatWhen';

const DONE: { icon: IconName; color: ColorName } = { icon: 'checkCircle2', color: 'emeraldBright' };
const LOOK: Partial<Record<PartnerNotification['eventType'], { icon: IconName; color: ColorName }>> = { booking_confirmed: DONE, payment_verified: DONE, drivers_proposed: { icon: 'sparkles', color: 'cobalt' } };
export type NotificationsRole = 'student' | 'instructor';
/** What the server calls a coach: one who works alone, and one of a centre. */
const COACH_ROLES = ['independent_driver', 'center_driver'];

/** The notifications of a student or a coach, newest first as the server sends them. */
export function useNotifications(role: NotificationsRole = 'student', onOpenItem?: () => void) {
  const app = useApp();
  const list = app.partnerNotifications.filter((n) => (role === 'instructor' ? COACH_ROLES.includes(n.recipientRole) : n.recipientRole === 'student' || !n.recipientRole));
  return {
    items: list.map((n) => ({
      id: n.id, isRead: n.isRead, title: app.isRtl ? n.titleAr : n.titleEn, text: app.isRtl ? n.messageAr : n.messageEn,
      when: formatWhen(n.createdAt, app.isRtl),
      ...(LOOK[n.eventType] ?? { icon: 'info' as const, color: 'cobalt' as const }),
    })),
    unread: list.filter((n) => !n.isRead).length,
    markAllRead: () => void (role === 'instructor' ? app.markAllCoachNotificationsRead() : app.markAllStudentNotificationsRead()),
    /** Marks it as read and goes to the lessons or requests it is about. */
    openItem: (id: string, isRead: boolean) => {
      if (!isRead) void app.markNotificationRead(id);
      onOpenItem?.();
    },
  };
}
export type NotificationItem = ReturnType<typeof useNotifications>['items'][number];
