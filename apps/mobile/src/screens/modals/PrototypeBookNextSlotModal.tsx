import { closedTimeText, openTimesMessage, useOpenTimes } from '../../core/client/useOpenTimes';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Clock } from 'lucide-react-native';
import type {
  LessonSession,
  StudentPackagePass,
  StudentPackageSessionCredit,
} from '../../core/types';
import { getUpcomingDates, type UpcomingDateOption } from '../../core/booking/shiftSchedule';
import { hasSameDaySessionConflict } from '../../core/booking/bookingEngine';
import { evaluateLessonChangePolicy } from '../../core/booking/cancellationPolicy';
import {
  formatSessionDurationLabel,
  normalizeSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { getTopSafeOffset } from '../../components/CobaltWaveHeader';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export interface PrototypeBookNextSlotModalProps {
  isOpen: boolean;
  mode?: 'next' | 'reschedule';
  sessionNumber?: number;
  targetPassSession?: StudentPackageSessionCredit | null;
  packagePass: StudentPackagePass | null;
  activeSession?: LessonSession | null;
  coachName?: string;
  isRtl: boolean;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (params: { date: string; isoDate: string; time: string }) => Promise<void>;
}

const SHORT_DOW_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_DOW_AR = ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

export const PrototypeBookNextSlotModal: React.FC<PrototypeBookNextSlotModalProps> = ({
  isOpen,
  mode = 'next',
  sessionNumber,
  targetPassSession,
  packagePass,
  activeSession,
  coachName,
  isRtl,
  submitting,
  errorMessage,
  onClose,
  onSubmit,
}) => {
  const durationMinutes = normalizeSessionDurationMinutes(
    packagePass?.sessionDurationMinutes ?? activeSession?.durationMinutes,
    120
  );

  const days = useMemo(() => getUpcomingDates(7), []);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(1);
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [localError, setLocalError] = useState<string | null>(null);
  const activeDay: UpcomingDateOption = days[selectedDayIdx] || days[1] || days[0];
  const openTimes = useOpenTimes(packagePass?.instructorId || activeSession?.instructorId, activeDay?.isoDate, durationMinutes, isOpen);
  const openTimesNote = openTimesMessage(openTimes, isRtl);

  useEffect(() => {
    if (!isOpen) return;
    const firstOpenIdx = days.findIndex(
      (d, idx) =>
        idx > 0 &&
        (mode === 'reschedule' ||
          !hasSameDaySessionConflict(d.isoDate, packagePass?.sessions || []).hasSameDay)
    );
    setSelectedDayIdx(firstOpenIdx >= 0 ? firstOpenIdx : 1);
    setSelectedSlot('');
    setLocalError(null);
  }, [isOpen, days, packagePass?.sessions, mode]);

  const targetSessionNum =
    sessionNumber ||
    (mode === 'reschedule'
      ? activeSession?.sessionNumber || 1
      : packagePass?.sessions.find((s) => s.status === 'pending_booking')?.sessionNumber ||
        (packagePass ? packagePass.completedSessions + 1 : 1));

  const isReschedule = mode === 'reschedule';

  const reschedulePolicy = useMemo(() => {
    if (!isReschedule) return null;
    const matchedPassSess =
      targetPassSession ||
      packagePass?.sessions.find((s) => s.sessionNumber === targetSessionNum);
    return evaluateLessonChangePolicy({
      date: matchedPassSess?.scheduledDate || activeSession?.date,
      timeSlot:
        matchedPassSess?.scheduledTime || activeSession?.timeSlot || activeSession?.time,
      status: matchedPassSess?.status || activeSession?.status || 'confirmed',
    });
  }, [
    isReschedule,
    targetPassSession,
    packagePass?.sessions,
    targetSessionNum,
    activeSession,
  ]);

  if (!isOpen) return null;

  const effectiveCoachName =
    coachName ||
    (isRtl
      ? activeSession?.instructorNameAr || packagePass?.instructorNameAr
      : activeSession?.instructorName || packagePass?.instructorName) ||
    (isRtl ? 'المدرب' : 'Coach');

  const isRescheduleBlocked = Boolean(
    isReschedule && reschedulePolicy && !reschedulePolicy.canReschedule
  );

  const handleConfirm = async () => {
    if (isRescheduleBlocked && reschedulePolicy) {
      setLocalError(
        isRtl ? reschedulePolicy.rescheduleDescAr : reschedulePolicy.rescheduleDescEn
      );
      return;
    }
    const finalSlot =
      selectedSlot ||
      openTimes.times.find((t) => t.open)?.label;
    if (!finalSlot) {
      setLocalError(isRtl ? 'اختر توقيتاً متاحاً أولاً.' : 'Pick an available time slot.');
      return;
    }
    setLocalError(null);
    await onSubmit({
      date: isRtl ? activeDay.displayLabelAr : activeDay.displayLabelEn,
      isoDate: activeDay.isoDate,
      time: finalSlot,
    });
  };

  return (
    <Modal visible={isOpen} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        {/* Header */}
        <View
          style={[
            styles.header,
            rtlRow(isRtl),
            { paddingTop: getTopSafeOffset() + 12 },
          ]}
        >
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.75}
            onPress={onClose}
            style={styles.backBtn}
            accessibilityLabel={isRtl ? 'رجوع' : 'Back'}
          >
            <View style={rtlFlip(isRtl)}>
              <ArrowLeft size={21} color={DREVO_COLORS.ink} />
            </View>
          </TouchableOpacity>

          <View style={styles.headerMeta}>
            <Text style={[styles.headerTitle, rtlText(isRtl)]} numberOfLines={1}>
              {isReschedule
                ? isRtl
                  ? `تعديل موعد الحصة #${targetSessionNum}`
                  : `Reschedule lesson #${targetSessionNum}`
                : isRtl
                ? `حجز موعد الحصة #${targetSessionNum}`
                : 'Book next slot'}
            </Text>
            <Text style={[styles.headerSub, rtlText(isRtl)]} numberOfLines={1}>
              {isRtl ? `مع ${effectiveCoachName}` : `with ${effectiveCoachName}`}
            </Text>
          </View>
        </View>

        <ScrollView
          style={styles.scrollBody}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
            {isRtl ? 'اليوم' : 'Day'}
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.daysStrip, rtlRow(isRtl)]}
          >
            {days.map((d, idx) => {
              const sameDay = hasSameDaySessionConflict(
                d.isoDate,
                packagePass?.sessions || []
              );
              const on = idx === selectedDayIdx;
              const dateObj = new Date(d.isoDate + 'T12:00:00');
              const dow = isRtl
                ? SHORT_DOW_AR[dateObj.getDay()]
                : SHORT_DOW_EN[dateObj.getDay()];
              const dayNum = dateObj.getDate();

              return (
                <TouchableOpacity accessibilityRole="button"
                  key={d.isoDate}
                  activeOpacity={0.85}
                  disabled={sameDay.hasSameDay}
                  onPress={() => {
                    triggerHaptic('light');
                    setSelectedDayIdx(idx);
                    setSelectedSlot('');
                    setLocalError(null);
                  }}
                  style={[
                    styles.dayChip,
                    sameDay.hasSameDay
                      ? styles.dayChipBlocked
                      : on
                      ? styles.dayChipActive
                      : styles.dayChipIdle,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayChipDow,
                      {
                        color: sameDay.hasSameDay
                          ? DREVO_COLORS.inkMuted
                          : on
                          ? DREVO_COLORS.cobalt
                          : DREVO_COLORS.inkSecondary,
                      },
                    ]}
                  >
                    {dow}
                  </Text>
                  <Text
                    style={[
                      styles.dayChipNum,
                      styles.tabular,
                      {
                        color: sameDay.hasSameDay
                          ? DREVO_COLORS.inkMuted
                          : on
                          ? DREVO_COLORS.cobalt
                          : DREVO_COLORS.ink,
                      },
                    ]}
                  >
                    {dayNum}
                  </Text>
                  {sameDay.hasSameDay ? (
                    <Text style={styles.fullTag}>{isRtl ? 'محجوز' : 'Full'}</Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={[styles.sectionHeading, rtlText(isRtl)]}>
            {isRtl
              ? `التوقيت (${formatSessionDurationLabel(durationMinutes, true, true)})`
              : `Time (${formatSessionDurationLabel(durationMinutes, false, true)})`}
          </Text>

          {openTimesNote ? (
            <TouchableOpacity accessibilityRole="button" disabled={!openTimes.failed} onPress={openTimes.retry}>
              <Text style={[{ fontSize: 13, color: DREVO_COLORS.muted }, rtlText(isRtl)]}>{openTimesNote}</Text>
            </TouchableOpacity>
          ) : null}
          <View style={[styles.slotsGrid, rtlRow(isRtl)]}>
            {openTimes.times.map((slot) => {
              const slotLabel = slot.label;
            const taken = !slot.open;
              const on = selectedSlot === slotLabel;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={slotLabel}
                  activeOpacity={0.85}
                  disabled={taken}
                  onPress={() => {
                    triggerHaptic('light');
                    setSelectedSlot(slotLabel);
                    setLocalError(null);
                  }}
                  style={[
                    styles.slotCard,
                    taken
                      ? styles.slotTaken
                      : on
                      ? styles.slotActive
                      : styles.slotIdle,
                  ]}
                >
                  <Text
                    style={[
                      styles.slotLabelText,
                      styles.tabular,
                      {
                        color: taken
                          ? DREVO_COLORS.inkMuted
                          : on
                          ? DREVO_COLORS.cobalt
                          : DREVO_COLORS.ink,
                      },
                    ]}
                  >
                    {slotLabel}
                  </Text>
                  <Text
                    style={[
                      styles.slotStatusText,
                      {
                        color: taken
                          ? DREVO_COLORS.inkMuted
                          : on
                          ? DREVO_COLORS.cobalt
                          : DREVO_COLORS.emerald,
                      },
                    ]}
                  >
                    {taken
                    ? closedTimeText(slot, isRtl)
                      : on
                      ? isRtl
                        ? 'مختار'
                        : 'Selected'
                      : isRtl
                      ? 'متاح'
                      : 'Available'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {localError || errorMessage ? (
            <View style={styles.errorBox}>
              <Text style={[styles.errorText, rtlText(isRtl)]}>
                {localError || errorMessage}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.infoBanner,
              rtlRow(isRtl),
              isRescheduleBlocked ? styles.infoBannerWarn : styles.infoBannerBlue,
            ]}
          >
            <Clock
              size={18}
              color={isRescheduleBlocked ? DREVO_COLORS.amberIcon : DREVO_COLORS.cobalt}
              style={{ marginTop: 2 }}
            />
            <Text style={[styles.infoBannerText, rtlText(isRtl)]}>
              {isRescheduleBlocked && reschedulePolicy
                ? isRtl
                  ? reschedulePolicy.rescheduleDescAr
                  : reschedulePolicy.rescheduleDescEn
                : isReschedule
                ? isRtl
                  ? 'التعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل. اختر اليوم والموعد البديل وسيقوم المدرب بالتأكيد.'
                  : 'Free reschedule at least 6 hrs before lesson. Select a new date and time for coach confirmation.'
                : isRtl
                ? `مدة كل حصة ${formatSessionDurationLabel(durationMinutes, true)}. الأوقات تتبع مواعيد عمل المدرب وبحد أقصى حصة واحدة يومياً.`
                : `Each lesson is ${formatSessionDurationLabel(durationMinutes, false)}. Times follow the coach working shift (max 1 lesson per day).`}
            </Text>
          </View>
        </ScrollView>

        {/* Sticky Bottom CTA */}
        <View style={styles.bottomBar}>
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.85}
            disabled={submitting || isRescheduleBlocked}
            onPress={handleConfirm}
            style={[
              styles.submitBtn,
              (submitting || isRescheduleBlocked) && { opacity: 0.6 },
            ]}
          >
            <Text style={styles.submitBtnText}>
              {submitting
                ? isRtl
                  ? 'جاري الإرسال...'
                  : 'Sending request...'
                : isRtl
                ? isReschedule
                  ? 'إرسال طلب التعديل للمدرب'
                  : 'إرسال الطلب للمدرب'
                : 'Send request to coach'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  root: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  headerSub: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  scrollBody: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    gap: 16,
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  daysStrip: {
    gap: 8,
    paddingBottom: 4,
  },
  dayChip: {
    width: 64,
    height: 76,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayChipBlocked: {
    backgroundColor: DREVO_COLORS.disabledWell,
    borderColor: DREVO_COLORS.border,
    opacity: 0.65,
  },
  dayChipActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  dayChipIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  dayChipDow: {
    fontSize: 12,
    fontWeight: '600',
  },
  dayChipNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  fullTag: {
    fontSize: 9,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  slotsGrid: {
    flexWrap: 'wrap',
    gap: 10,
  },
  slotCard: {
    width: '48%',
    height: 64,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  slotTaken: {
    backgroundColor: DREVO_COLORS.disabledWell,
    borderColor: DREVO_COLORS.disabledWell,
  },
  slotActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  slotLabelText: {
    fontSize: 12,
    fontWeight: '700',
  },
  slotStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  errorBox: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimsonSoft,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  infoBanner: {
    padding: 16,
    borderRadius: 16,
    alignItems: 'flex-start',
    gap: 12,
  },
  infoBannerWarn: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
  },
  infoBannerBlue: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.ink,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    backgroundColor: DREVO_COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  submitBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
