import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, Check, Clock, Info, Lock, Phone, X } from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { ReschedulePromptNotification } from '../../core/types';
import { Avatar, DrevoButton, DrevoModal, TextInputField } from '../../components';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';

interface ReschedulePromptModalProps {
  notification: ReschedulePromptNotification | null;
  isOpen: boolean;
  onClose: () => void;
}

const DECLINE_REASONS = [
  { id: 'schedule_conflict', labelEn: 'Prior scheduled student commitment', labelAr: 'تعارض مع حصة متدرب آخر' },
  { id: 'vehicle_maintenance', labelEn: 'Vehicle scheduled for routine service/inspection', labelAr: 'موعد صيانة أو فحص دوري للسيارة' },
  { id: 'outside_radius', labelEn: 'Location outside my coverage radius at that time', labelAr: 'المكان خارج نطاق التغطية الجغرافية في هذا التوقيت' },
  { id: 'rest_period', labelEn: 'Driver official rest/break interval', labelAr: 'فترة الراحة المقررة للمدرب' },
];

export const ReschedulePromptModal: React.FC<ReschedulePromptModalProps> = ({
  notification,
  isOpen,
  onClose,
}) => {
  const { acceptReschedule, declineReschedule, isRtl } = useApp();
  const [showDeclineReasonPicker, setShowDeclineReasonPicker] = useState<boolean>(false);
  const [selectedDeclineReason, setSelectedDeclineReason] = useState<string>(DECLINE_REASONS[0].id);
  const [customDeclineNote, setCustomDeclineNote] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  if (!isOpen || !notification) return null;

  const handleAccept = () => {
    setIsProcessing(true);
    setTimeout(() => {
      acceptReschedule(notification.sessionId);
      setIsProcessing(false);
      onClose();
    }, 250);
  };

  const handleDecline = () => {
    setIsProcessing(true);
    const reasonObj = DECLINE_REASONS.find((r) => r.id === selectedDeclineReason);
    const finalReason = isRtl
      ? (reasonObj?.labelAr || selectedDeclineReason) + (customDeclineNote ? ` - ${customDeclineNote}` : '')
      : (reasonObj?.labelEn || selectedDeclineReason) + (customDeclineNote ? ` - ${customDeclineNote}` : '');

    setTimeout(() => {
      declineReschedule(notification.sessionId, finalReason);
      setIsProcessing(false);
      setShowDeclineReasonPicker(false);
      onClose();
    }, 250);
  };

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'طلب إعادة جدولة موعد حصة' : 'Lesson Reschedule Request'}
      subtitle={
        isRtl
          ? 'المتدرب يطلب تغيير موعد الحصة القادمة'
          : 'Student submitted a new proposed time slot'
      }
    >
      {/* Slot Hold Warning */}
      <View style={[styles.holdBox, rtlRow(isRtl)]}>
        <View style={styles.holdIconBox}>
          <Lock size={16} color={DREVO_COLORS.ink} />
        </View>
        <View style={styles.flex1}>
          <Text style={[styles.holdTitle, rtlText(isRtl)]}>
            {isRtl ? 'الموعد محجوز مؤقتاً ومعلق في النظام' : 'Proposed Slot Temporarily Blocked'}
          </Text>
          <Text style={[styles.holdDesc, rtlText(isRtl)]}>
            {isRtl
              ? `تم حظر موعد (${notification.proposedDate} · ${notification.proposedTime}) تلقائياً حتى توافق أو تعتذر عن الطلب.`
              : `The slot (${notification.proposedDate} · ${notification.proposedTime}) is actively blocked across student apps until you accept or decline.`}
          </Text>
        </View>
      </View>

      {/* Student Card */}
      <View style={[styles.studentCard, rtlRow(isRtl)]}>
        <View style={[styles.studentLeft, rtlRow(isRtl)]}>
          <Avatar src={notification.studentAvatar} name={notification.studentName} size="md" />
          <View style={styles.flex1}>
            <Text style={[styles.studentName, rtlText(isRtl)]}>{notification.studentName}</Text>
            <View style={[styles.phoneRow, rtlRow(isRtl)]}>
              <Phone size={12} color={DREVO_COLORS.inkMuted} />
              <Text style={styles.phoneText}>{notification.studentPhone}</Text>
            </View>
          </View>
        </View>
        <View style={styles.sessionIdCol}>
          <Text style={styles.sessionIdLabel}>{isRtl ? 'رقم الحصة' : 'Session ID'}</Text>
          <Text style={styles.sessionIdVal}>#{notification.sessionId.replace('session-', '')}</Text>
        </View>
      </View>

      {/* Date Comparison */}
      <View style={[styles.compareRow, rtlRow(isRtl)]}>
        <View style={styles.oldSlotBox}>
          <Text style={[styles.slotCapMuted, rtlText(isRtl)]}>
            {isRtl ? 'الموعد القديم' : 'Original Slot'}
          </Text>
          <Text style={[styles.oldDate, rtlText(isRtl)]}>{notification.originalDate}</Text>
          <Text style={[styles.oldTime, rtlText(isRtl)]}>{notification.originalTime}</Text>
        </View>

        <View style={styles.newSlotBox}>
          <View style={[styles.newSlotHead, rtlRow(isRtl)]}>
            <Clock size={12} color={DREVO_COLORS.emeraldBright} />
            <Text style={styles.slotCapGreen}>
              {isRtl ? 'الموعد الجديد المطلوب' : 'Proposed Slot'}
            </Text>
          </View>
          <Text style={[styles.newDate, rtlText(isRtl)]}>{notification.proposedDate}</Text>
          <Text style={[styles.newTime, rtlText(isRtl)]}>{notification.proposedTime}</Text>
        </View>
      </View>

      {notification.reason ? (
        <View style={[styles.reasonBox, rtlRow(isRtl)]}>
          <Info size={14} color={DREVO_COLORS.cobalt} />
          <Text style={[styles.reasonText, rtlText(isRtl)]}>
            <Text style={{ fontWeight: '800', color: DREVO_COLORS.ink }}>
              {isRtl ? 'ملاحظة المتدرب: ' : 'Student note: '}
            </Text>
            {notification.reason}
          </Text>
        </View>
      ) : null}

      {showDeclineReasonPicker ? (
        <View style={styles.declineWrap}>
          <View style={[styles.declineHeader, rtlRow(isRtl)]}>
            <View style={[styles.declineTitleRow, rtlRow(isRtl)]}>
              <AlertTriangle size={14} color={DREVO_COLORS.crimson} />
              <Text style={styles.declineTitle}>
                {isRtl ? 'سبب الاعتذار عن الموعد الجديد:' : 'Mandatory Decline Reason:'}
              </Text>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={() => setShowDeclineReasonPicker(false)}>
              <Text style={styles.cancelLink}>{isRtl ? 'إلغاء' : 'Cancel'}</Text>
            </TouchableOpacity>
          </View>

          {DECLINE_REASONS.map((r) => {
            const active = selectedDeclineReason === r.id;
            return (
              <TouchableOpacity accessibilityRole="button"
                key={r.id}
                onPress={() => setSelectedDeclineReason(r.id)}
                style={[
                  styles.reasonOption,
                  rtlRow(isRtl),
                  active && styles.reasonOptionActive,
                ]}
              >
                <Text style={[styles.reasonOptText, rtlText(isRtl)]}>
                  {isRtl ? r.labelAr : r.labelEn}
                </Text>
                <View style={[styles.radioDot, active && styles.radioDotActive]} />
              </TouchableOpacity>
            );
          })}

          <TextInputField
            value={customDeclineNote}
            onChangeText={setCustomDeclineNote}
            isRtl={isRtl}
            placeholder={
              isRtl ? 'ملاحظة إضافية للمتدرب (اختياري)...' : 'Optional note for student...'
            }
          />

          <DrevoButton
            variant="danger"
            fullWidth
            loading={isProcessing}
            onPress={handleDecline}
            isRtl={isRtl}
            leftIcon={<X size={15} color="#FFFFFF" />}
          >
            {isRtl ? 'تأكيد الاعتذار وتحرير الموعد المعلق' : 'Confirm Decline & Release Slot'}
          </DrevoButton>
        </View>
      ) : (
        <View style={styles.actionsWrap}>
          <View style={[styles.actionBtnRow, rtlRow(isRtl)]}>
            <DrevoButton
              variant="emerald"
              loading={isProcessing}
              onPress={handleAccept}
              isRtl={isRtl}
              style={styles.flex1}
              leftIcon={<Check size={15} color="#FFFFFF" />}
            >
              {isRtl ? 'الموافقة وتثبيت الموعد' : 'Accept & Lock Slot'}
            </DrevoButton>
            <DrevoButton
              variant="outline"
              disabled={isProcessing}
              onPress={() => setShowDeclineReasonPicker(true)}
              isRtl={isRtl}
              style={{ borderColor: DREVO_COLORS.crimsonBorder }}
              leftIcon={<X size={15} color={DREVO_COLORS.crimson} />}
            >
              {isRtl ? 'اعتذار' : 'Decline'}
            </DrevoButton>
          </View>
          <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.laterBtn}>
            <Text style={styles.laterText}>
              {isRtl
                ? 'اتخاذ القرار لاحقاً (سيظل الموعد محجوزاً ومحمياً)'
                : 'Decide later (Slot remains held until resolved)'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  flex1: { flex: 1, minWidth: 0 },
  holdBox: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    gap: 10,
    alignItems: 'flex-start',
  },
  holdIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  holdTitle: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  holdDesc: { fontSize: 11, lineHeight: 16, color: DREVO_COLORS.amberTextDeep, marginTop: 2 },
  studentCard: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  studentLeft: { flex: 1, minWidth: 0, alignItems: 'center', gap: 10 },
  studentName: { fontSize: 13, fontWeight: '800', color: DREVO_COLORS.ink },
  phoneRow: { alignItems: 'center', gap: 4, marginTop: 2 },
  phoneText: { fontSize: 11, color: DREVO_COLORS.inkMuted, ...DREVO_TYPE.mono },
  sessionIdCol: { alignItems: 'flex-end' },
  sessionIdLabel: { fontSize: 10, fontWeight: '600', color: DREVO_COLORS.inkMuted },
  sessionIdVal: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.ink, ...DREVO_TYPE.mono },
  compareRow: { gap: 10 },
  oldSlotBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 3,
  },
  newSlotBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 2,
    borderColor: DREVO_COLORS.emeraldBright,
    gap: 3,
  },
  slotCapMuted: { fontSize: 10, fontWeight: '700', color: DREVO_COLORS.inkMuted },
  oldDate: { fontSize: 12, fontWeight: '700', color: DREVO_COLORS.inkMuted, textDecorationLine: 'line-through' },
  oldTime: { fontSize: 11, color: DREVO_COLORS.inkMuted, ...DREVO_TYPE.mono },
  newSlotHead: { alignItems: 'center', gap: 4 },
  slotCapGreen: { fontSize: 10, fontWeight: '800', color: DREVO_COLORS.emeraldBright },
  newDate: { fontSize: 12, fontWeight: '900', color: DREVO_COLORS.ink },
  newTime: { fontSize: 11, fontWeight: '800', color: DREVO_COLORS.emeraldBright, ...DREVO_TYPE.mono },
  reasonBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  reasonText: { flex: 1, fontSize: 12, color: DREVO_COLORS.inkSecondary },
  declineWrap: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    gap: 10,
  },
  declineHeader: { alignItems: 'center', justifyContent: 'space-between' },
  declineTitleRow: { alignItems: 'center', gap: 6 },
  declineTitle: { fontSize: 12, fontWeight: '800', color: DREVO_COLORS.crimson },
  cancelLink: { fontSize: 11, fontWeight: '700', color: DREVO_COLORS.crimson, textDecorationLine: 'underline' },
  reasonOption: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reasonOptionActive: { backgroundColor: '#FFFFFF', borderColor: DREVO_COLORS.crimson },
  reasonOptText: { flex: 1, fontSize: 12, color: DREVO_COLORS.ink, fontWeight: '600' },
  radioDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  radioDotActive: { borderColor: DREVO_COLORS.crimson, backgroundColor: DREVO_COLORS.crimson },
  actionsWrap: { gap: 8, paddingTop: 4 },
  actionBtnRow: { gap: 10 },
  laterBtn: { paddingVertical: 8, alignItems: 'center' },
  laterText: { fontSize: 11, color: DREVO_COLORS.inkMuted, fontWeight: '600' },
});
