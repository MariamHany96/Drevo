import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bell, CheckCircle2, Info, Sparkles } from 'lucide-react-native';
import { useApp } from '../context/MobileAppContext';
import { DREVO_COLORS, rtlRow, rtlText } from '../theme/drevoTheme';
import { DrevoModal } from './DrevoModal';
import { DrevoButton } from './UiControls';

interface NotificationsOverlayModalProps {
  visible?: boolean;
  isOpen?: boolean;
  onClose: () => void;
  roleFilter?: string;
  onOpenCoachOrSession?: () => void;
}

export const NotificationsOverlayModal: React.FC<NotificationsOverlayModalProps> = ({
  visible,
  isOpen,
  onClose,
  roleFilter,
}) => {
  const isModalVisible = visible ?? isOpen ?? false;
  const {
    isRtl,
    partnerNotifications,
    markNotificationRead,
    markAllStudentNotificationsRead,
  } = useApp();

  const items = partnerNotifications.filter(
    (n) => (roleFilter ? n.recipientRole === roleFilter : n.recipientRole === 'student' || !n.recipientRole)
  );
  const unreadCount = items.filter((n) => !n.isRead).length;

  return (
    <DrevoModal
      visible={isModalVisible}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'الإشعارات والتنبيهات' : 'Notifications & Alerts'}
      subtitle={
        unreadCount > 0
          ? isRtl
            ? `${unreadCount} تنبيهات غير مقروءة`
            : `${unreadCount} unread updates`
          : isRtl
          ? 'كل الإشعارات محدّثة'
          : 'All caught up'
      }
      headerRight={
        unreadCount > 0 ? (
          <DrevoButton size="xs" variant="secondary" onPress={() => void markAllStudentNotificationsRead()}>
            {isRtl ? 'قراءة الكل' : 'Mark all'}
          </DrevoButton>
        ) : undefined
      }
    >
      {items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Bell size={24} color={DREVO_COLORS.cobalt} />
          </View>
          <Text style={[styles.emptyTitle, rtlText(isRtl)]}>
            {isRtl ? 'لا توجد إشعارات جديدة حالياً' : 'No new notifications yet'}
          </Text>
          <Text style={[styles.emptySub, rtlText(isRtl)]}>
            {isRtl
              ? 'ستظهر هنا تحديثات تأكيد الحصص، الدفع، وتذكيرات المواعيد.'
              : 'Lesson confirmations, payments, and schedule reminders will appear here.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <TouchableOpacity accessibilityRole="button"
              key={item.id}
              activeOpacity={0.8}
              onPress={() => void markNotificationRead(item.id)}
              style={[
                styles.card,
                rtlRow(isRtl),
                item.isRead ? styles.cardRead : styles.cardUnread,
              ]}
            >
              <View style={[styles.iconBox, item.isRead ? styles.iconRead : styles.iconUnread]}>
                {item.eventType === 'booking_confirmed' || item.eventType === 'payment_verified' ? (
                  <CheckCircle2 size={18} color={DREVO_COLORS.emeraldBright} />
                ) : item.eventType === 'drivers_proposed' ? (
                  <Sparkles size={18} color={DREVO_COLORS.cobalt} />
                ) : (
                  <Info size={18} color={DREVO_COLORS.cobalt} />
                )}
              </View>
              <View style={styles.cardBody}>
                <View style={[styles.cardTop, rtlRow(isRtl)]}>
                  <Text style={[styles.cardTitle, rtlText(isRtl)]}>
                    {isRtl ? item.titleAr : item.titleEn}
                  </Text>
                  {!item.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={[styles.cardMsg, rtlText(isRtl)]}>
                  {isRtl ? item.messageAr : item.messageEn}
                </Text>
                <Text style={[styles.cardTime, rtlText(isRtl)]}>
                  {item.createdAt ? item.createdAt.slice(0, 16).replace('T', ' ') : ''}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 28,
    gap: 10,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  emptySub: {
    fontSize: 12,
    lineHeight: 18,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  list: {
    gap: 10,
  },
  card: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
  },
  cardUnread: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobaltBorder,
  },
  cardRead: {
    backgroundColor: '#FFFFFF',
    borderColor: DREVO_COLORS.border,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconUnread: {
    backgroundColor: '#FFFFFF',
  },
  iconRead: {
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  cardMsg: {
    fontSize: 12,
    lineHeight: 17,
    color: DREVO_COLORS.inkSecondary,
  },
  cardTime: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
});
