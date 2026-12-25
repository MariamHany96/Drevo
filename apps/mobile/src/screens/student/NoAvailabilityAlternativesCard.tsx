import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Clock } from 'lucide-react-native';
import type { ShiftId } from '../../core/types';
import {
  SHIFT_MAP,
  type AlternateScheduleSuggestion,
  type UpcomingDateOption,
} from '../../core/booking/shiftSchedule';
import { DREVO_COLORS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';

export interface NoAvailabilityAlternativesCardProps {
  isRtl: boolean;
  selectedDateOption: UpcomingDateOption | null;
  selectedShift: ShiftId | 'all';
  fallbackMessageEn?: string;
  fallbackMessageAr?: string;
  sameDateOtherShifts: AlternateScheduleSuggestion[];
  otherDatesSameShift: AlternateScheduleSuggestion[];
  nearestOpenOptions: AlternateScheduleSuggestion[];
  onSwitchDateAndShift: (dateIso: string | 'all', shift: ShiftId | 'all') => void;
}

export const NoAvailabilityAlternativesCard: React.FC<NoAvailabilityAlternativesCardProps> = ({
  isRtl,
  selectedDateOption,
  selectedShift,
  fallbackMessageEn,
  fallbackMessageAr,
  sameDateOtherShifts,
  otherDatesSameShift,
  nearestOpenOptions,
  onSwitchDateAndShift,
}) => {
  const dateLabel = selectedDateOption
    ? isRtl
      ? selectedDateOption.displayLabelAr
      : selectedDateOption.displayLabelEn
    : isRtl
    ? 'أي يوم'
    : 'any date';

  const shiftLabel =
    selectedShift !== 'all'
      ? isRtl
        ? SHIFT_MAP[selectedShift].labelAr
        : SHIFT_MAP[selectedShift].labelEn
      : isRtl
      ? 'أي فترة'
      : 'any time block';

  const summaryMessage = isRtl
    ? fallbackMessageAr ||
      `لا يتوفر سائقون في ${dateLabel} خلال ${shiftLabel}. اختر إحدى الفترات البديلة المتاحة بالأسفل:`
    : fallbackMessageEn ||
      `No drivers match ${dateLabel} during ${shiftLabel}. Choose an available alternative time block below:`;

  return (
    <View style={styles.card}>
      <View style={[styles.headerRow, rtlRow(isRtl)]}>
        <View style={styles.iconBox}>
          <Clock size={20} color={DREVO_COLORS.amberIcon} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, rtlText(isRtl)]}>
            {isRtl ? 'لا يوجد سائقون متاحون في هذا التوقيت' : 'No Drivers Available in This Time Block'}
          </Text>
          <Text style={[styles.summary, rtlText(isRtl)]}>{summaryMessage}</Text>
        </View>
      </View>

      {sameDateOtherShifts.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
            {isRtl
              ? `متاح في نفس اليوم (${dateLabel}) في هذه الفترات:`
              : `Available on ${dateLabel} in alternative time blocks:`}
          </Text>
          <View style={[styles.pillWrap, rtlRow(isRtl)]}>
            {sameDateOtherShifts.map((alt) => {
              const def = SHIFT_MAP[alt.shiftId];
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={`same-${alt.dateOption.isoDate}-${alt.shiftId}`}
                  activeOpacity={0.85}
                  onPress={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                  style={[styles.altBtnGreen, rtlRow(isRtl)]}
                >
                  <Text style={styles.altBtnGreenText}>{isRtl ? def.labelAr : def.labelEn}</Text>
                  <Text style={[styles.altCountGreen, { fontVariant: ['tabular-nums'] as const }]}>
                    · {alt.count} {isRtl ? 'متاح' : 'open'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {otherDatesSameShift.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
            {isRtl
              ? `نفس الفترة (${shiftLabel}) متاحة في الأيام التالية:`
              : `${shiftLabel} is open on these upcoming dates:`}
          </Text>
          <View style={[styles.pillWrap, rtlRow(isRtl)]}>
            {otherDatesSameShift.map((alt) => (
              <TouchableOpacity accessibilityRole="button"
                key={`day-${alt.dateOption.isoDate}-${alt.shiftId}`}
                activeOpacity={0.85}
                onPress={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                style={[styles.altBtnBlue, rtlRow(isRtl)]}
              >
                <Text style={styles.altBtnBlueText}>
                  {isRtl ? alt.dateOption.displayLabelAr : alt.dateOption.displayLabelEn}
                </Text>
                <Text style={[styles.altCountBlue, DREVO_TYPE.tabular]}>
                  · {alt.count} {isRtl ? 'متاح' : 'open'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {sameDateOtherShifts.length === 0 &&
        otherDatesSameShift.length === 0 &&
        nearestOpenOptions.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
              {isRtl
                ? 'أقرب مواعيد متاحة مع السائقين المسجلين:'
                : 'Suggested alternative time blocks with registered drivers:'}
            </Text>
            <View style={[styles.pillWrap, rtlRow(isRtl)]}>
              {nearestOpenOptions.map((alt) => {
                const def = SHIFT_MAP[alt.shiftId];
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={`near-${alt.dateOption.isoDate}-${alt.shiftId}`}
                    activeOpacity={0.85}
                    onPress={() => onSwitchDateAndShift(alt.dateOption.isoDate, alt.shiftId)}
                    style={[styles.altBtnBlue, rtlRow(isRtl)]}
                  >
                    <Text style={styles.altBtnBlueText}>
                      {isRtl ? alt.dateOption.displayLabelAr : alt.dateOption.displayLabelEn} ·{' '}
                      {isRtl ? def.shortLabelAr : def.shortLabelEn}
                    </Text>
                    <Text style={[styles.altCountBlue, DREVO_TYPE.tabular]}>
                      · {alt.count} {isRtl ? 'متاح' : 'open'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 14,
  },
  headerRow: {
    alignItems: 'flex-start',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: '#F5DFA8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  summary: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  section: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.line,
    gap: 8,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSoft,
  },
  pillWrap: {
    flexWrap: 'wrap',
    gap: 8,
  },
  altBtnGreen: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    borderWidth: 1,
    borderColor: '#A6E2C4',
    alignItems: 'center',
    gap: 6,
  },
  altBtnGreenText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  altCountGreen: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
    opacity: 0.85,
  },
  altBtnBlue: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    gap: 6,
  },
  altBtnBlueText: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  altCountBlue: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    opacity: 0.85,
  },
});
