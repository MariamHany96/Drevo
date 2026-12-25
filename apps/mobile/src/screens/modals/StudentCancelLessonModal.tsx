import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Calendar,
  Car,
  Clock,
  Lock,
  RotateCcw,
  ShieldCheck,
  Wallet,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { StudentPackageSessionCredit } from '../../core/types';
import {
  computePerLessonValueEgp,
  evaluateLessonChangePolicy,
} from '../../core/booking/cancellationPolicy';
import { DrevoModal } from '../../components/DrevoModal';
import { triggerHaptic } from '../../services/nativeBridge';
import { DREVO_COLORS, rtlRow, rtlText } from '../../theme/drevoTheme';

interface StudentCancelLessonModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetPassSession?: StudentPackageSessionCredit | null;
}

const CANCELLATION_REASONS = [
  {
    id: 'emergency',
    labelEn: 'Personal or family emergency',
    labelAr: 'ظرف شخصي أو طارئ عائلي مفاجئ',
  },
  {
    id: 'work_study',
    labelEn: 'Work / university schedule conflict',
    labelAr: 'تعارض مفاجئ في مواعيد العمل أو الدراسة',
  },
  {
    id: 'illness',
    labelEn: 'Feeling unwell or medical reason',
    labelAr: 'وعكة صحية أو عذر طبي',
  },
  {
    id: 'weather_traffic',
    labelEn: 'Weather condition or severe transit disruption',
    labelAr: 'سوء الأحوال الجوية أو تعذر الوصول',
  },
  {
    id: 'other',
    labelEn: 'Other personal reason',
    labelAr: 'أسباب شخصية أخرى',
  },
];

export const StudentCancelLessonModal: React.FC<StudentCancelLessonModalProps> = ({
  isOpen,
  onClose,
  targetPassSession,
}) => {
  const { language, activeSession, cancelStudentSession, packagePass } = useApp();
  const isRtl = language === 'ar';

  const [selectedReasonId, setSelectedReasonId] = useState<string>('emergency');
  const [customNotes, setCustomNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveDate =
    targetPassSession?.scheduledDate || activeSession?.date || '';
  const effectiveTime =
    targetPassSession?.scheduledTime ||
    activeSession?.timeSlot ||
    activeSession?.time ||
    '';
  const effectiveStatus =
    targetPassSession?.status || activeSession?.status || 'confirmed';
  const perLessonEgp = computePerLessonValueEgp(
    packagePass?.totalPaidEgp,
    packagePass?.totalSessions,
    activeSession?.earningsEgp || 580
  );

  const policy = useMemo(
    () =>
      evaluateLessonChangePolicy({
        date: effectiveDate,
        timeSlot: effectiveTime,
        status: effectiveStatus,
        perLessonEgp,
      }),
    [effectiveDate, effectiveTime, effectiveStatus, perLessonEgp]
  );

  if (!isOpen || (!activeSession && !targetPassSession)) return null;

  const coachName = isRtl
    ? activeSession?.instructorNameAr ||
      packagePass?.instructorNameAr ||
      activeSession?.instructorName ||
      packagePass?.instructorName ||
      'المدرب'
    : activeSession?.instructorName ||
      packagePass?.instructorName ||
      'Coach';

  const handleConfirmCancel = async () => {
    if (!policy.canCancel) {
      setErrorMsg(isRtl ? policy.cancelDescAr : policy.cancelDescEn);
      return;
    }
    triggerHaptic('medium');
    setErrorMsg(null);
    setIsSubmitting(true);
    try {
      const reasonObj = CANCELLATION_REASONS.find((r) => r.id === selectedReasonId);
      const reasonText = customNotes.trim()
        ? customNotes.trim()
        : isRtl
        ? reasonObj?.labelAr || 'إلغاء من قبل الطالب'
        : reasonObj?.labelEn || 'Cancelled by student';

      const res = await cancelStudentSession(targetPassSession?.sessionId || activeSession?.id || '', reasonText, {
        sessionNumber: targetPassSession?.sessionNumber || activeSession?.sessionNumber,
        date: effectiveDate,
        timeSlot: effectiveTime,
        status: effectiveStatus,
      });
      if (!res.success) {
        setErrorMsg((isRtl ? res.errorAr : res.error) || policy.cancelDescEn);
        return;
      }
      triggerHaptic('success');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const policyBoxStyle =
    policy.cancelTier === 'free'
      ? {
          bg: DREVO_COLORS.emeraldSoft,
          border: DREVO_COLORS.emeraldBorder,
          iconColor: DREVO_COLORS.emerald,
          titleColor: DREVO_COLORS.emerald,
          Icon: ShieldCheck,
        }
      : policy.cancelTier === 'late_fee'
      ? {
          bg: DREVO_COLORS.amberSoft,
          border: DREVO_COLORS.amberBorder,
          iconColor: DREVO_COLORS.amberIcon,
          titleColor: DREVO_COLORS.amberText,
          Icon: Wallet,
        }
      : {
          bg: DREVO_COLORS.crimsonSoft,
          border: DREVO_COLORS.crimsonBorder,
          iconColor: DREVO_COLORS.crimson,
          titleColor: DREVO_COLORS.crimson,
          Icon: Lock,
        };

  const PolicyIcon = policyBoxStyle.Icon;

  return (
    <DrevoModal
      visible={isOpen}
      onClose={onClose}
      isRtl={isRtl}
      title={isRtl ? 'إلغاء الحصة التدريبية' : 'Cancel Driving Lesson'}
      subtitle={isRtl ? policy.countdownAr : policy.countdownEn}
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            onPress={onClose}
            style={styles.keepBtn}
          >
            <Text style={styles.keepBtnText}>
              {isRtl ? 'الاحتفاظ بالموعد' : 'Keep Lesson'}
            </Text>
          </TouchableOpacity>
          {policy.canCancel && (
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.88}
              disabled={isSubmitting}
              onPress={handleConfirmCancel}
              style={[styles.confirmCancelBtn, rtlRow(isRtl), isSubmitting && { opacity: 0.55 }]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <RotateCcw size={15} color="#FFFFFF" />
              )}
              <Text style={styles.confirmCancelText} numberOfLines={1}>
                {policy.cancelTier === 'late_fee'
                  ? isRtl
                    ? `تأكيد الإلغاء (استرداد ${policy.cancelWalletRefundEgp} ج.م)`
                    : `Cancel (${policy.cancelWalletRefundEgp} EGP Refund)`
                  : isRtl
                  ? 'تأكيد إلغاء الحصة'
                  : 'Confirm Cancellation'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      }
    >
      <View style={styles.bodyGap}>
        {/* Lesson Details Card */}
        <View style={styles.detailsCard}>
          <View style={[styles.detailsTopRow, rtlRow(isRtl)]}>
            <View style={[styles.inlineMeta, rtlRow(isRtl)]}>
              <Calendar size={15} color={DREVO_COLORS.cobalt} />
              <Text style={styles.dateText}>{effectiveDate}</Text>
            </View>
            <View style={[styles.inlineMeta, rtlRow(isRtl)]}>
              <Clock size={14} color={DREVO_COLORS.inkMuted} />
              <Text style={styles.timeText}>{effectiveTime}</Text>
            </View>
          </View>

          <View style={[styles.coachMetaRow, rtlRow(isRtl)]}>
            <Car size={14} color={DREVO_COLORS.inkMuted} />
            <Text style={[styles.coachLabel, rtlText(isRtl)]}>
              {isRtl ? 'المدرب:' : 'Coach:'}{' '}
              <Text style={{ fontWeight: '800', color: DREVO_COLORS.ink }}>{coachName}</Text>
            </Text>
          </View>
        </View>

        {/* Live Time-Window Policy Card */}
        <View
          style={[
            styles.policyCard,
            rtlRow(isRtl),
            { backgroundColor: policyBoxStyle.bg, borderColor: policyBoxStyle.border },
          ]}
        >
          <PolicyIcon size={17} color={policyBoxStyle.iconColor} style={{ marginTop: 2 }} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.policyTitle, rtlText(isRtl), { color: policyBoxStyle.titleColor }]}>
              {isRtl ? policy.cancelTitleAr : policy.cancelTitleEn}
            </Text>
            <Text style={[styles.policyDesc, rtlText(isRtl)]}>
              {isRtl ? policy.cancelDescAr : policy.cancelDescEn}
            </Text>
            {policy.cancelTier === 'late_fee' && (
              <View style={[styles.refundSplitRow, rtlRow(isRtl)]}>
                <Text style={styles.refundGreen}>
                  {isRtl
                    ? `+${policy.cancelWalletRefundEgp} ج.م لمحفظتك`
                    : `+${policy.cancelWalletRefundEgp} EGP to wallet`}
                </Text>
                <Text style={styles.refundAmber}>
                  {isRtl
                    ? `${policy.coachCompensationEgp} ج.م تعويض المدرب`
                    : `${policy.coachCompensationEgp} EGP coach fee`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Reason Selector */}
        {policy.canCancel && (
          <View style={{ gap: 8 }}>
            <Text style={[styles.reasonHeader, rtlText(isRtl)]}>
              {isRtl ? 'سبب الإلغاء:' : 'Reason for cancellation:'}
            </Text>
            <View style={{ gap: 6 }}>
              {CANCELLATION_REASONS.map((reason) => {
                const isSelected = selectedReasonId === reason.id;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={reason.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      triggerHaptic('light');
                      setSelectedReasonId(reason.id);
                    }}
                    style={[
                      styles.reasonBtn,
                      rtlRow(isRtl),
                      isSelected && styles.reasonBtnSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.reasonText,
                        rtlText(isRtl),
                        isSelected && { fontWeight: '700', color: DREVO_COLORS.ink },
                      ]}
                    >
                      {isRtl ? reason.labelAr : reason.labelEn}
                    </Text>
                    <View style={[styles.radioDotOuter, isSelected && styles.radioDotOuterOn]}>
                      {isSelected && <View style={styles.radioDotInner} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {selectedReasonId === 'other' && (
              <TextInput
                multiline
                numberOfLines={2}
                value={customNotes}
                onChangeText={setCustomNotes}
                placeholder={isRtl ? 'اكتب السبب باختصار...' : 'Optional brief note...'}
                placeholderTextColor="#6B7189"
                style={[styles.notesInput, rtlText(isRtl)]}
              />
            )}
          </View>
        )}

        {Boolean(errorMsg) && (
          <View style={[styles.errorBanner, rtlRow(isRtl)]}>
            <AlertTriangle size={15} color={DREVO_COLORS.crimson} />
            <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{errorMsg}</Text>
          </View>
        )}
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  bodyGap: { gap: 14 },
  detailsCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  detailsTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  inlineMeta: {
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  timeText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
    fontVariant: ['tabular-nums'],
  },
  coachMetaRow: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  coachLabel: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
  },
  policyCard: {
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'flex-start',
    gap: 10,
  },
  policyTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  policyDesc: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  refundSplitRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.amberBorder,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  refundGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    fontVariant: ['tabular-nums'],
  },
  refundAmber: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.amberText,
    fontVariant: ['tabular-nums'],
  },
  reasonHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  reasonBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reasonBtnSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  reasonText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  radioDotOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDotOuterOn: {
    borderColor: DREVO_COLORS.cobalt,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  radioDotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  notesInput: {
    minHeight: 68,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: DREVO_COLORS.canvas,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: DREVO_COLORS.ink,
    textAlignVertical: 'top',
  },
  errorBanner: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    alignItems: 'center',
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  footerRow: {
    alignItems: 'center',
    gap: 10,
  },
  keepBtn: {
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keepBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  confirmCancelBtn: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimson,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
