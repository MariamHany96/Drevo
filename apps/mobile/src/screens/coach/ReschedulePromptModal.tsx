import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertTriangle, Check, Clock, Info, Lock, Phone, X } from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { ReschedulePromptNotification } from '../../core/types';
import { Avatar, DrevoButton, DrevoModal, TextInputField } from '../../components';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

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
      title={translate('common.ui_lesson_reschedule_request')}
      subtitle={
        translate('common.ui_student_submitted_a_new_proposed_time_slot')
      }
    >
      {/* Slot Hold Warning */}
      <View style={[styles.holdBox, rtlRow(isRtl)]}>
        <View style={styles.holdIconBox}>
          <Lock size={16} color={DREVO_COLORS.ink} />
        </View>
        <View style={styles.flex1}>
          <Text style={[styles.holdTitle, rtlText(isRtl)]}>
            {translate('common.ui_proposed_slot_temporarily_blocked')}
          </Text>
          <Text style={[styles.holdDesc, rtlText(isRtl)]}>
            {translate('common.ui_the_slot_value0_value1_is_actively_blocked_acros', { value0: String(notification.proposedDate), value1: String(notification.proposedTime) })}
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
          <Text style={styles.sessionIdLabel}>{translate('common.ui_session_id')}</Text>
          <Text style={styles.sessionIdVal}>#{notification.sessionId.replace('session-', '')}</Text>
        </View>
      </View>

      {/* Date Comparison */}
      <View style={[styles.compareRow, rtlRow(isRtl)]}>
        <View style={styles.oldSlotBox}>
          <Text style={[styles.slotCapMuted, rtlText(isRtl)]}>
            {translate('common.ui_original_slot')}
          </Text>
          <Text style={[styles.oldDate, rtlText(isRtl)]}>{notification.originalDate}</Text>
          <Text style={[styles.oldTime, rtlText(isRtl)]}>{notification.originalTime}</Text>
        </View>

        <View style={styles.newSlotBox}>
          <View style={[styles.newSlotHead, rtlRow(isRtl)]}>
            <Clock size={12} color={DREVO_COLORS.emeraldBright} />
            <Text style={styles.slotCapGreen}>
              {translate('common.ui_proposed_slot')}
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
              {translate('common.ui_student_note')}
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
                {translate('common.ui_mandatory_decline_reason')}
              </Text>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={() => setShowDeclineReasonPicker(false)}>
              <Text style={styles.cancelLink}>{translate('common.ui_cancel')}</Text>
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
              translate('common.ui_optional_note_for_student')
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
            {translate('common.ui_confirm_decline_release_slot')}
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
              {translate('common.ui_accept_lock_slot')}
            </DrevoButton>
            <DrevoButton
              variant="outline"
              disabled={isProcessing}
              onPress={() => setShowDeclineReasonPicker(true)}
              isRtl={isRtl}
              style={{ borderColor: DREVO_COLORS.crimsonBorder }}
              leftIcon={<X size={15} color={DREVO_COLORS.crimson} />}
            >
              {translate('common.ui_decline_2')}
            </DrevoButton>
          </View>
          <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.laterBtn}>
            <Text style={styles.laterText}>
              {translate('common.ui_decide_later_slot_remains_held_until_resolved')}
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
