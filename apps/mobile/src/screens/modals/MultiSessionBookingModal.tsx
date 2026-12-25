import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import type { ConflictCheckResult, PackageBookingStrategy } from '../../core/types';
import {
  hasSameDaySessionConflict,
  normalizeSessionDayKey,
  validateAtomicMultiBookingSlots,
} from '../../core/booking/bookingEngine';
import { getUpcomingDates } from '../../core/booking/shiftSchedule';
import {
  formatSessionDurationLabel,
  generateAllDailyTimeSlots,
  normalizeSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import { DrevoModal } from '../../components/DrevoModal';
import { triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface Props {
  isOpen?: boolean;
  onClose: () => void;
  defaultStrategy?: PackageBookingStrategy;
}

const UPCOMING_DATE_OPTIONS = getUpcomingDates(20).slice(1);
const AVAILABLE_DAYS = UPCOMING_DATE_OPTIONS.map((d) => ({
  date: d.isoDate,
  dateEn: d.displayLabelEn,
  dateAr: d.displayLabelAr,
}));

const TIME_WINDOWS = [
  '09:00 AM - 11:00 AM',
  '11:30 AM - 01:30 PM',
  '02:00 PM - 04:00 PM',
  '04:30 PM - 06:30 PM',
  '07:00 PM - 09:00 PM',
];

const CAIRO_ZONES = [
  { id: 'New Cairo & 5th Settlement', labelAr: 'التجمع الخامس والقاهرة الجديدة' },
  { id: 'Nasr City & Heliopolis', labelAr: 'مدينة نصر ومصر الجديدة' },
  { id: 'Maadi & Degla', labelAr: 'المعادي ودجلة والقطامية' },
  { id: 'Sheikh Zayed & 6th of October', labelAr: 'الشيخ زايد و٦ أكتوبر' },
];

export const MultiSessionBookingModal: React.FC<Props> = ({
  isOpen = true,
  onClose,
  defaultStrategy,
}) => {
  const {
    language,
    packagePass,
    instructors,
    executeAtomicMultiBooking,
    studentProfile,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';

  const [strategy, setStrategy] = useState<PackageBookingStrategy>(
    defaultStrategy || packagePass?.bookingStrategy || 'rolling_session'
  );

  const coach = instructors.find((i) => i.id === packagePass?.instructorId) || instructors[0];
  const durationMinutes = normalizeSessionDurationMinutes(
    packagePass?.sessionDurationMinutes ?? coach?.sessionDurationMinutes,
    120
  );
  const timeWindows = useMemo(() => {
    const generated = generateAllDailyTimeSlots(durationMinutes, false);
    return generated.length > 0 ? generated : TIME_WINDOWS;
  }, [durationMinutes]);

  const initialSlots = useMemo(() => {
    if (!packagePass) return [];
    const occupiedKeys = new Set(
      packagePass.sessions
        .filter(
          (s) => s.status !== 'cancelled' && s.status !== 'pending_booking' && s.scheduledDate
        )
        .map((s) => normalizeSessionDayKey(s.scheduledDate))
        .filter(Boolean)
    );
    const availableDays = AVAILABLE_DAYS.filter(
      (d) => !occupiedKeys.has(normalizeSessionDayKey(d.date))
    );
    const sourceDays = availableDays.length > 0 ? availableDays : AVAILABLE_DAYS;

    return packagePass.sessions
      .filter((s) => s.status === 'pending_booking' || s.status === 'requested')
      .map((s, index) => ({
        sessionNumber: s.sessionNumber,
        date: sourceDays[index % sourceDays.length].date,
        time: timeWindows[index % timeWindows.length],
        pickupLocation: studentProfile.area || 'New Cairo & 5th Settlement',
        targetFocus: s.targetFocus,
        targetFocusAr: s.targetFocusAr,
      }));
  }, [packagePass, studentProfile.area, timeWindows]);

  const [draftSlots, setDraftSlots] = useState(initialSlots);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pickerState, setPickerState] = useState<{
    sessionNumber: number;
    field: 'date' | 'time' | 'pickupLocation';
  } | null>(null);

  const conflictReport = useMemo(() => {
    const conflicts: Record<number, ConflictCheckResult> = {};
    if (!coach?.id) return conflicts;
    const validation = validateAtomicMultiBookingSlots({
      instructorId: coach.id,
      slots: draftSlots,
      existingSessions: [],
      passSessions: packagePass?.sessions || [],
    });
    for (const c of validation.conflicts) {
      conflicts[c.sessionNumber] = c.conflict;
    }
    return conflicts;
  }, [draftSlots, coach?.id, packagePass?.sessions]);

  const totalConflictsCount = Object.keys(conflictReport).length;

  const handleUpdateSlot = (
    sessionNumber: number,
    field: 'date' | 'time' | 'pickupLocation',
    value: string
  ) => {
    setDraftSlots((prev) =>
      prev.map((s) => (s.sessionNumber === sessionNumber ? { ...s, [field]: value } : s))
    );
    setPickerState(null);
  };

  const handleAutoFixConflict = (sessionNumber: number) => {
    const conflict = conflictReport[sessionNumber];
    const usedByOthers = new Set([
      ...(packagePass?.sessions || [])
        .filter(
          (s) => s.status !== 'cancelled' && s.status !== 'pending_booking' && s.scheduledDate
        )
        .map((s) => normalizeSessionDayKey(s.scheduledDate)),
      ...draftSlots
        .filter((s) => s.sessionNumber !== sessionNumber)
        .map((s) => normalizeSessionDayKey(s.date)),
    ]);

    const freeDay = AVAILABLE_DAYS.find((d) => !usedByOthers.has(normalizeSessionDayKey(d.date)));
    const alt = conflict?.suggestedAlternativeSlots?.[0];
    setDraftSlots((prev) =>
      prev.map((s) => {
        if (s.sessionNumber !== sessionNumber) return s;
        if (conflict?.conflictType === 'SAME_DAY_LIMIT' || !alt) {
          return freeDay ? { ...s, date: freeDay.date } : s;
        }
        return {
          ...s,
          date:
            alt.date === 'Next Day' ||
            hasSameDaySessionConflict(alt.date, packagePass?.sessions || [], sessionNumber)
              .hasSameDay
              ? freeDay?.date || s.date
              : alt.date,
          time: alt.time || s.time,
        };
      })
    );
  };

  const handleConfirmAtomicBooking = async () => {
    if (!packagePass) return;
    setIsSubmitting(true);

    try {
      const response = await executeAtomicMultiBooking({
        packagePassId: packagePass.id,
        instructorId: packagePass.instructorId,
        studentId: studentProfile.id || '',
        strategy,
        slots: draftSlots,
      });

      if (response.success) {
        triggerHaptic('success');
        setShowBookingSuccessToast(
          isRtl
            ? `تم تثبيت وحجز ${draftSlots.length} حصص بنجاح في دفتر حماية الدفع بدون أي تعارض!`
            : `Atomic booking confirmed for ${draftSlots.length} sessions with zero conflicts!`
        );
        onClose();
      } else {
        setShowBookingSuccessToast(
          isRtl
            ? `فشل الحجز الذري: ${response.messageAr}`
            : `Booking blocked: ${response.messageEn}`
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const activePickerSlot = pickerState
    ? draftSlots.find((s) => s.sessionNumber === pickerState.sessionNumber)
    : null;

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Header */}
          <View style={[styles.header, rtlRow(isRtl)]}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
                <Calendar size={16} color={DREVO_COLORS.cobalt} />
                <Text style={[styles.headerTitle, rtlText(isRtl)]}>
                  {isRtl
                    ? 'محرك جدولة حصص الباقة والتحقق من التعارض'
                    : 'Multi-Session Booking & Conflict Shield'}
                </Text>
              </View>
              <Text style={[styles.headerSub, rtlText(isRtl)]}>
                {isRtl
                  ? `المدرب: كابتن ${packagePass?.instructorNameAr} · فحص فوري لحركة المرور وساعات الراحة`
                  : `Coach: ${packagePass?.instructorName} · Instant transit buffer & safety validation`}
              </Text>
            </View>
            <TouchableOpacity accessibilityRole="button" activeOpacity={0.75} onPress={onClose} style={styles.closeBtn}>
              <X size={16} color={DREVO_COLORS.inkMuted} />
            </TouchableOpacity>
          </View>

          {/* Strategy Switcher */}
          <View style={styles.strategyCard}>
            <Text style={[styles.strategyLabel, rtlText(isRtl)]}>
              {isRtl ? 'اختر آلية حجز المواعيد:' : 'Select Booking Strategy:'}
            </Text>
            <View style={[styles.strategyGrid, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setStrategy('rolling_session')}
                style={[
                  styles.strategyBtn,
                  strategy === 'rolling_session'
                    ? styles.strategyBtnOn
                    : styles.strategyBtnOff,
                ]}
              >
                <View style={[styles.strategyTop, rtlRow(isRtl)]}>
                  <Text style={styles.strategyBtnTitle}>
                    {isRtl ? 'حصة بحصة (مرن)' : 'Rolling Flexible'}
                  </Text>
                  {strategy === 'rolling_session' ? (
                    <Check size={15} color={DREVO_COLORS.cobalt} />
                  ) : null}
                </View>
                <Text style={[styles.strategyBtnSub, rtlText(isRtl)]}>
                  {isRtl
                    ? 'حجز الحصة التالية بعد إتمام الحالية'
                    : 'Book next session after current finishes'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => setStrategy('lock_all_sessions')}
                style={[
                  styles.strategyBtn,
                  strategy === 'lock_all_sessions'
                    ? styles.strategyBtnOn
                    : styles.strategyBtnOff,
                ]}
              >
                <View style={[styles.strategyTop, rtlRow(isRtl)]}>
                  <Text style={styles.strategyBtnTitle}>
                    {isRtl ? 'تثبيت كافة الحصص مقدماً' : 'Lock All Sessions'}
                  </Text>
                  {strategy === 'lock_all_sessions' ? (
                    <Check size={15} color={DREVO_COLORS.cobalt} />
                  ) : null}
                </View>
                <Text style={[styles.strategyBtnSub, rtlText(isRtl)]}>
                  {isRtl ? 'حجز ذري لجميع المواعيد المتبقية' : 'Atomic lock of all package slots'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Conflict Status Banner */}
          <View
            style={[
              styles.conflictBanner,
              rtlRow(isRtl),
              totalConflictsCount === 0
                ? styles.conflictBannerGood
                : styles.conflictBannerWarn,
            ]}
          >
            <View style={[styles.conflictLeft, rtlRow(isRtl)]}>
              {totalConflictsCount === 0 ? (
                <CheckCircle2 size={16} color={DREVO_COLORS.emeraldBright} />
              ) : (
                <AlertTriangle size={16} color={DREVO_COLORS.crimson} />
              )}
              <Text
                style={[
                  styles.conflictText,
                  rtlText(isRtl),
                  {
                    color:
                      totalConflictsCount === 0
                        ? DREVO_COLORS.emeraldBright
                        : DREVO_COLORS.crimson,
                  },
                ]}
              >
                {totalConflictsCount === 0
                  ? isRtl
                    ? 'كافة المواعيد خالية من أي تعارض ومؤهلة للحجز الذري'
                    : 'All slots conflict-free and ready for atomic booking'
                  : isRtl
                  ? `تم رصد تعارض في ${totalConflictsCount} مواعيد (يرجى تعديلها)`
                  : `${totalConflictsCount} slot conflict(s) detected. Adjust before booking.`}
              </Text>
            </View>
            <Text
              style={[
                styles.validCountText,
                styles.tabular,
                {
                  color:
                    totalConflictsCount === 0
                      ? DREVO_COLORS.emeraldBright
                      : DREVO_COLORS.crimson,
                },
              ]}
            >
              {draftSlots.length - totalConflictsCount}/{draftSlots.length}{' '}
              {isRtl ? 'سليم' : 'Valid'}
            </Text>
          </View>

          {/* Draft Sessions Slots List */}
          <ScrollView
            style={styles.slotsScroll}
            contentContainerStyle={styles.slotsContent}
            showsVerticalScrollIndicator={false}
          >
            {draftSlots.map((slot) => {
              const conflict = conflictReport[slot.sessionNumber];
              const hasConflict = Boolean(conflict?.hasConflict);
              const dateOpt = AVAILABLE_DAYS.find((d) => d.date === slot.date);
              const zoneOpt = CAIRO_ZONES.find((z) => z.id === slot.pickupLocation);

              return (
                <View
                  key={slot.sessionNumber}
                  style={[
                    styles.slotCard,
                    hasConflict ? styles.slotCardConflict : styles.slotCardIdle,
                  ]}
                >
                  <View style={[styles.slotCardTop, rtlRow(isRtl)]}>
                    <View style={[styles.slotCardLeft, rtlRow(isRtl)]}>
                      <View style={styles.slotNumPill}>
                        <Text style={[styles.slotNumText, styles.tabular]}>
                          #{slot.sessionNumber}
                        </Text>
                      </View>
                      <Text style={[styles.slotFocusTitle, rtlText(isRtl)]} numberOfLines={1}>
                        {isRtl ? slot.targetFocusAr : slot.targetFocus}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.slotStateTag,
                        {
                          color: hasConflict
                            ? DREVO_COLORS.crimson
                            : DREVO_COLORS.emeraldBright,
                        },
                      ]}
                    >
                      {hasConflict
                        ? isRtl
                          ? 'يوجد تعارض'
                          : 'Conflict'
                        : isRtl
                        ? 'متاح ومؤكد'
                        : 'Available'}
                    </Text>
                  </View>

                  {hasConflict && conflict ? (
                    <View style={[styles.conflictBox, rtlRow(isRtl)]}>
                      <Text style={[styles.conflictMsg, rtlText(isRtl)]}>
                        {isRtl ? conflict.messageAr : conflict.messageEn}
                      </Text>
                      {conflict.suggestedAlternativeSlots?.[0] ? (
                        <TouchableOpacity accessibilityRole="button"
                          activeOpacity={0.85}
                          onPress={() => handleAutoFixConflict(slot.sessionNumber)}
                          style={styles.autoFixBtn}
                        >
                          <Text style={styles.autoFixBtnText}>
                            {isRtl ? 'تصحيح تلقائي' : 'Auto-Fix'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  ) : null}

                  <View style={{ gap: 8, paddingTop: 6 }}>
                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() =>
                        setPickerState({ sessionNumber: slot.sessionNumber, field: 'date' })
                      }
                      style={[styles.selectRow, rtlRow(isRtl)]}
                    >
                      <Text style={styles.selectLabel}>{isRtl ? 'التاريخ:' : 'Date:'}</Text>
                      <View style={[styles.selectValRow, rtlRow(isRtl)]}>
                        <Text style={styles.selectValText} numberOfLines={1}>
                          {dateOpt ? (isRtl ? dateOpt.dateAr : dateOpt.dateEn) : slot.date}
                        </Text>
                        <ChevronDown size={14} color={DREVO_COLORS.inkMuted} />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() =>
                        setPickerState({ sessionNumber: slot.sessionNumber, field: 'time' })
                      }
                      style={[styles.selectRow, rtlRow(isRtl)]}
                    >
                      <Text style={styles.selectLabel}>
                        {isRtl
                          ? `الموعد (${formatSessionDurationLabel(durationMinutes, true, true)}):`
                          : `Time (${formatSessionDurationLabel(durationMinutes, false, true)}):`}
                      </Text>
                      <View style={[styles.selectValRow, rtlRow(isRtl)]}>
                        <Text style={[styles.selectValText, styles.tabular]} numberOfLines={1}>
                          {slot.time}
                        </Text>
                        <ChevronDown size={14} color={DREVO_COLORS.inkMuted} />
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity accessibilityRole="button"
                      activeOpacity={0.8}
                      onPress={() =>
                        setPickerState({
                          sessionNumber: slot.sessionNumber,
                          field: 'pickupLocation',
                        })
                      }
                      style={[styles.selectRow, rtlRow(isRtl)]}
                    >
                      <Text style={styles.selectLabel}>
                        {isRtl ? 'منطقة الالتقاء:' : 'Pickup Zone:'}
                      </Text>
                      <View style={[styles.selectValRow, rtlRow(isRtl)]}>
                        <Text style={styles.selectValText} numberOfLines={1}>
                          {zoneOpt
                            ? isRtl
                              ? zoneOpt.labelAr
                              : zoneOpt.id
                            : slot.pickupLocation}
                        </Text>
                        <ChevronDown size={14} color={DREVO_COLORS.inkMuted} />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer */}
          <View style={[styles.footer, rtlRow(isRtl)]}>
            <TouchableOpacity accessibilityRole="button" activeOpacity={0.85} onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>{isRtl ? 'إلغاء' : 'Cancel'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              disabled={totalConflictsCount > 0 || isSubmitting}
              onPress={handleConfirmAtomicBooking}
              style={[
                styles.commitBtn,
                rtlRow(isRtl),
                (totalConflictsCount > 0 || isSubmitting) && {
                  backgroundColor: DREVO_COLORS.border,
                },
              ]}
            >
              <ShieldCheck
                size={16}
                color={
                  totalConflictsCount > 0 || isSubmitting
                    ? DREVO_COLORS.inkMuted
                    : '#FFFFFF'
                }
              />
              <Text
                style={[
                  styles.commitBtnText,
                  (totalConflictsCount > 0 || isSubmitting) && {
                    color: DREVO_COLORS.inkMuted,
                  },
                ]}
              >
                {isSubmitting
                  ? isRtl
                    ? 'جارٍ تأكيد الحجز...'
                    : 'Confirming your lessons...'
                  : isRtl
                  ? `تأكيد الحجز الذري (${draftSlots.length} حصص)`
                  : `Commit Atomic Booking (${draftSlots.length} Sessions)`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* Inline Picker Sub-Modal */}
      <DrevoModal
        visible={Boolean(pickerState && activePickerSlot)}
        onClose={() => setPickerState(null)}
        isRtl={isRtl}
        title={
          pickerState?.field === 'date'
            ? isRtl
              ? 'اختر التاريخ'
              : 'Select Date'
            : pickerState?.field === 'time'
            ? isRtl
              ? 'اختر الموعد'
              : 'Select Time Window'
            : isRtl
            ? 'اختر منطقة التدريب'
            : 'Select Pickup Zone'
        }
      >
        <View style={{ gap: 8 }}>
          {pickerState?.field === 'date' &&
            AVAILABLE_DAYS.map((d) => {
              const selected = activePickerSlot?.date === d.date;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={d.date}
                  activeOpacity={0.85}
                  onPress={() =>
                    handleUpdateSlot(pickerState.sessionNumber, 'date', d.date)
                  }
                  style={[
                    styles.pickerOption,
                    rtlRow(isRtl),
                    selected ? styles.pickerOptionOn : styles.pickerOptionOff,
                  ]}
                >
                  <Text style={styles.pickerOptionText}>
                    {isRtl ? d.dateAr : d.dateEn}
                  </Text>
                  {selected ? <Check size={16} color={DREVO_COLORS.cobalt} /> : null}
                </TouchableOpacity>
              );
            })}

          {pickerState?.field === 'time' &&
            timeWindows.map((t) => {
              const selected = activePickerSlot?.time === t;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={t}
                  activeOpacity={0.85}
                  onPress={() => handleUpdateSlot(pickerState.sessionNumber, 'time', t)}
                  style={[
                    styles.pickerOption,
                    rtlRow(isRtl),
                    selected ? styles.pickerOptionOn : styles.pickerOptionOff,
                  ]}
                >
                  <Text style={[styles.pickerOptionText, styles.tabular]}>{t}</Text>
                  {selected ? <Check size={16} color={DREVO_COLORS.cobalt} /> : null}
                </TouchableOpacity>
              );
            })}

          {pickerState?.field === 'pickupLocation' &&
            CAIRO_ZONES.map((z) => {
              const selected = activePickerSlot?.pickupLocation === z.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={z.id}
                  activeOpacity={0.85}
                  onPress={() =>
                    handleUpdateSlot(pickerState.sessionNumber, 'pickupLocation', z.id)
                  }
                  style={[
                    styles.pickerOption,
                    rtlRow(isRtl),
                    selected ? styles.pickerOptionOn : styles.pickerOptionOff,
                  ]}
                >
                  <Text style={styles.pickerOptionText}>
                    {isRtl ? z.labelAr : z.id}
                  </Text>
                  {selected ? <Check size={16} color={DREVO_COLORS.cobalt} /> : null}
                </TouchableOpacity>
              );
            })}
        </View>
      </DrevoModal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 18, 48, 0.6)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    maxHeight: '92%',
    backgroundColor: DREVO_COLORS.surface,
    borderTopLeftRadius: DREVO_RADII.sheetTop,
    borderTopRightRadius: DREVO_RADII.sheetTop,
    padding: 18,
    paddingBottom: Platform.OS === 'ios' ? 28 : 18,
    gap: 12,
    ...DREVO_SHADOWS.card,
  },
  header: {
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleRow: {
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
  },
  headerSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strategyCard: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  strategyLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  strategyGrid: {
    gap: 8,
  },
  strategyBtn: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 4,
  },
  strategyBtnOn: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  strategyBtnOff: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  strategyTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  strategyBtnTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  strategyBtnSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  conflictBanner: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  conflictBannerGood: {
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderColor: DREVO_COLORS.emeraldBorder,
  },
  conflictBannerWarn: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  conflictLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  conflictText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
  },
  validCountText: {
    fontSize: 11,
    fontWeight: '800',
    ...DREVO_TYPE.mono,
  },
  slotsScroll: {
    maxHeight: 340,
  },
  slotsContent: {
    gap: 10,
    paddingVertical: 4,
  },
  slotCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  slotCardConflict: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  slotCardIdle: {
    backgroundColor: DREVO_COLORS.canvas,
    borderColor: DREVO_COLORS.border,
  },
  slotCardTop: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  slotCardLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  slotNumPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  slotNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  slotFocusTitle: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  slotStateTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  conflictBox: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  conflictMsg: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.crimson,
  },
  autoFixBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.crimson,
  },
  autoFixBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  selectRow: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  selectValRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  selectValText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  footer: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 10,
  },
  cancelBtn: {
    minHeight: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  commitBtn: {
    flex: 1,
    minHeight: 46,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  commitBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  pickerOption: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerOptionOn: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pickerOptionOff: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  pickerOptionText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
});
