import { formatWhen } from '@core/utils/formatWhen';
import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { triggerHaptic } from '@platform/nativeBridge';

interface DrevoNotificationsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  roleFilter?: 'student' | 'instructor';
  onOpenCoachOrSession?: () => void;
}

export const DrevoNotificationsOverlay: React.FC<DrevoNotificationsOverlayProps> = ({
  isOpen,
  onClose,
  roleFilter = 'student',
  onOpenCoachOrSession,
}) => {
  const {
    isRtl,
    partnerNotifications,
    markNotificationRead,
    markAllStudentNotificationsRead,
    refreshCenterEcosystem,
    notificationPermission,
    requestNotificationPermission,
    setShowBookingSuccessToast,
  } = useApp();

  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  if (!isOpen) return null;

  const isDriverRole = (r: string) =>
    r === 'independent_driver' || r === 'center_driver';

  const filteredNotifications = partnerNotifications.filter((n) => {
    if (dismissedIds.includes(n.id)) return false;
    return roleFilter === 'instructor' ? isDriverRole(n.recipientRole) : n.recipientRole === 'student';
  });
  const unreadCount = filteredNotifications.filter((n) => !n.isRead).length;
  const isPushEnabled = notificationPermission === 'granted';

  const handleTogglePush = async () => {
    triggerHaptic('light');
    if (!isPushEnabled) {
      await requestNotificationPermission();
      setShowBookingSuccessToast(
        isRtl ? 'تم تفعيل إشعارات التطبيق الفورية' : 'Push notifications enabled'
      );
    } else {
      setShowBookingSuccessToast(
        isRtl
          ? 'الإشعارات الفورية مفعلة من إعدادات المتصفح'
          : 'Push notifications are managed in browser/device settings'
      );
    }
  };

  const handleMarkAllRead = async () => {
    triggerHaptic('light');
    if (roleFilter === 'student') {
      await markAllStudentNotificationsRead();
    } else {
      await ApiService.markAllNotificationsRead('independent_driver');
      await ApiService.markAllNotificationsRead('center_driver');
      await refreshCenterEcosystem();
    }
  };

  const handleClearAll = async () => {
    triggerHaptic('light');
    setDismissedIds((prev) => Array.from(new Set([...prev, ...filteredNotifications.map((n) => n.id)])));
    await handleMarkAllRead();
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      data-testid="drevo-notifications-screen"
      role="dialog"
      aria-modal="true"
      aria-label={isRtl ? 'الإشعارات' : 'Notifications'}
      className="fixed inset-0 z-50 bg-[#F6F7FA] flex flex-col yd-push"
    >
      {/* Prototype-Matched Header (scr.notifications) */}
      <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 shrink-0 max-w-lg mx-auto w-full">
        <button
          type="button"
          data-testid="notifications-back-btn"
          onClick={onClose}
          aria-label={isRtl ? 'رجوع' : 'Back'}
          className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F0F2F7] text-[#0A1230] flex items-center justify-center cursor-pointer shrink-0 yd-press"
        >
          <ArrowLeft className="w-5 h-5 yd-flip" />
        </button>

        <h1 className="text-[22px] leading-7 font-extrabold text-[#0A1230] flex-1 truncate">
          {isRtl ? 'الإشعارات' : 'Notifications'}
        </h1>

        {unreadCount > 0 && (
          <button
            type="button"
            data-testid="notifications-mark-all-read-btn"
            onClick={handleMarkAllRead}
            className="h-11 px-2 text-xs font-bold text-[#0044FC] hover:text-[#0030B8] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            <span>{isRtl ? 'تحديد الكل كمقروء' : 'Mark all read'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label={isRtl ? 'إغلاق' : 'Close'}
          className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-white hover:bg-[#F0F2F7] text-[#5F6582] hidden sm:flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-8 max-w-lg mx-auto w-full flex flex-col gap-3">
        {/* Push Notifications Switch Card (Exact 56x32 switch from scr.notifications) */}
        <div className="bg-white border border-[#E4E7EF] rounded-[20px] px-4 py-3 flex items-center gap-3.5 shrink-0">
          <div className="flex-1 min-w-0">
            <span className="text-[15px] font-bold text-[#0A1230] block">
              {isRtl ? 'الإشعارات الفورية' : 'Push notifications'}
            </span>
            <span className="text-[13px] leading-[18px] font-medium text-[#5F6582] block">
              {roleFilter === 'student'
                ? isRtl
                  ? 'تذكير الحصص وردود المدرب الفورية'
                  : 'Lesson reminders and coach replies'
                : isRtl
                ? 'طلبات الحجز الجديدة وتحديثات المركز'
                : 'New lesson requests and schedule updates'}
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={isPushEnabled}
            aria-label={isRtl ? 'تفعيل الإشعارات الفورية' : 'Push notifications'}
            data-testid="notifications-push-switch"
            onClick={handleTogglePush}
            className="w-[56px] h-[44px] py-1.5 cursor-pointer shrink-0 flex items-center"
          >
            <span
              dir="ltr"
              className={`block w-[56px] h-[32px] rounded-[16px] relative transition-colors duration-150 ${
                isPushEnabled ? 'bg-[#0044FC]' : 'bg-[#C9CEDB]'
              }`}
            >
              <span
                className={`absolute top-[3px] left-[3px] w-[26px] h-[26px] rounded-[13px] bg-white shadow-[0_1px_3px_rgba(10,18,48,0.3)] transition-transform duration-150 ${
                  isPushEnabled ? 'translate-x-[24px]' : 'translate-x-0'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Notifications List or Empty State */}
        {filteredNotifications.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-12 px-4">
            <div className="w-[72px] h-[72px] rounded-[24px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center">
              <Bell className="w-8 h-8 stroke-[1.8]" />
            </div>
            <div className="space-y-1 max-w-xs">
              <h2 className="text-[18px] font-extrabold text-[#0A1230]">
                {isRtl ? 'لا توجد إشعارات حتى الآن' : 'You’re all caught up'}
              </h2>
              <p className="text-[14px] text-[#5F6582] leading-relaxed">
                {isRtl
                  ? 'ستظهر هنا تحديثات الحصص وردود الكابتن والتنبيهات المباشرة فور وصولها.'
                  : 'Lesson confirmations, coach messages, and important trip alerts will appear here.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredNotifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  if (!n.isRead) markNotificationRead(n.id);
                  if (onOpenCoachOrSession) onOpenCoachOrSession();
                }}
                className={`w-full text-start bg-white rounded-[20px] border p-4 flex items-start gap-3 transition-colors cursor-pointer yd-press ${
                  n.isRead ? 'border-[#E4E7EF]' : 'border-[#D6E0FF] bg-[#F8FAFF]'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 ${
                    n.isRead ? 'bg-[#F0F2F7] text-[#5F6582]' : 'bg-[#EBF0FF] text-[#0044FC]'
                  }`}
                >
                  <Bell className="w-4.5 h-4.5" />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-[#0A1230] truncate">
                      {isRtl ? n.titleAr : n.titleEn}
                    </span>
                    {!n.isRead && (
                      <span
                        aria-label={isRtl ? 'غير مقروء' : 'Unread'}
                        className="w-2.5 h-2.5 rounded-full bg-[#0044FC] shrink-0"
                      />
                    )}
                  </div>
                  <p className="text-[13px] text-[#3D4466] leading-snug">
                    {isRtl ? n.messageAr : n.messageEn}
                  </p>
                  <span dir="ltr" className="text-[11px] font-mono tabular-nums text-[#5F6582] block">
                    {formatWhen(n.createdAt, isRtl)}
                  </span>
                </div>
              </button>
            ))}

            <button
              type="button"
              data-testid="notifications-clear-all-btn"
              onClick={handleClearAll}
              className="w-full h-11 rounded-[14px] bg-white hover:bg-[#FDECEA] border border-[#E4E7EF] hover:border-[#F5C2C0] text-xs font-bold text-[#5F6582] hover:text-[#B42318] flex items-center justify-center gap-1.5 transition-colors cursor-pointer yd-press mt-2"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isRtl ? 'مسح كل الإشعارات' : 'Clear all notifications'}</span>
            </button>
          </div>
        )}

        {/* SMS Gateway Log Accordion (Preserved for testing/verification visibility) */}
        
      </div>
    </div>
  );
};
