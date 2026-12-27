import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import { SHIFT_DEFINITIONS } from '../../../core/booking/shiftSchedule';
import type { ShiftId, TransmissionType } from '../../../core/types';
import type { IconName } from '../../../core/types/components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';

/** Two halves of one row: a student or a coach. */
export function AccountTypeChoice({ value, onChange }: { value: 'student' | 'coach'; onChange: (next: 'student' | 'coach') => void }) {
  const { row } = useDirection();
  const options = [{ id: 'student', text: translate('register.student'), icon: 'graduationCap' }, { id: 'coach', text: translate('register.coach'), icon: 'car' }] as const;
  return (
    <View style={{ gap: 8 }}>
      <AppText text={translate('register.accountType')} size="label" weight="bold" color="ink" />
      <View style={[row, { gap: 8 }]}>
        {options.map((o) => {
          const active = o.id === value, color = active ? 'cobalt' : 'inkSecondary';
          return (
            <TouchableOpacity key={o.id} testID={`register-account-toggle-${o.id}`} accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={0.82} onPress={() => onChange(o.id)} style={[row, styles.half, active ? styles.chosen : { backgroundColor: colors.canvas, borderColor: colors.border }]}>
              <Icon name={o.icon} color={color} />
              <AppText text={o.text} size="bodyLarge" weight="bold" color={color} />
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

/** A wide card with a title, a line of explanation and a tick. */
export function ExperienceCard({ title, text, isChosen, onPress }: { title: string; text: string; isChosen: boolean; onPress: () => void }) {
  const { row } = useDirection();
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityState={{ selected: isChosen }} activeOpacity={0.82} onPress={onPress} style={[row, styles.experience, isChosen ? styles.chosen : { backgroundColor: colors.white, borderColor: colors.border }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText text={title} size="bodyXLarge" weight="bold" color={isChosen ? 'cobalt' : 'ink'} />
        <AppText text={text} size="label" color={isChosen ? 'cobalt' : 'inkMuted'} opacity={isChosen ? 82 : undefined} />
      </View>
      {isChosen ? <View style={styles.tick}><Icon name="check" size={15} strokeWidth={2.5} color="white" /></View> : null}
    </TouchableOpacity>
  );
}

const GEARS: Array<{ id: TransmissionType; title: 'register.automatic' | 'register.manual'; icon: IconName }> = [{ id: 'automatic', title: 'register.automatic', icon: 'gauge' }, { id: 'manual', title: 'register.manual', icon: 'settings2' }];
interface TransmissionChoiceProps { value: TransmissionType; onChange: (next: TransmissionType) => void; texts: { automatic: string; manual: string }; testId?: string; /** A soft shadow and a blue icon frame on the chosen card, as students see it. */ isRaised?: boolean }
/** Automatic or manual. The explanation differs for students and coaches. */
export function TransmissionChoice({ value, onChange, texts, testId, isRaised }: TransmissionChoiceProps) {
  const { row } = useDirection();
  return (
    <>
      {GEARS.map((g) => {
        const active = g.id === value, raised = active && isRaised;
        return (
          <TouchableOpacity key={g.id} testID={testId && `${testId}-${g.id}`} accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={0.82} onPress={() => onChange(g.id)}
            style={[row, styles.gear, active ? styles.chosen : { backgroundColor: colors.unselected, borderColor: colors.unselectedBorder }, raised && DREVO_SHADOWS.cardSubtle]}>
            <View style={[styles.gearIcon, raised && { borderColor: 'rgba(0,68,252,0.25)' }]}><Icon name={g.icon} size="xlarge" color={active ? 'cobalt' : 'inkSecondary'} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText text={translate(g.title)} size="subtitle" weight="extrabold" color={active ? 'cobalt' : 'ink'} />
              <AppText text={texts[g.id === 'manual' ? 'manual' : 'automatic']} lineHeight={17} color={active ? 'cobalt' : 'inkMuted'} opacity={active ? 85 : undefined} />
            </View>
            <View style={[styles.radio, active && { backgroundColor: colors.cobalt, borderColor: colors.cobalt }]}>{active ? <Icon name="check" size="small" strokeWidth={2.6} color="white" /> : null}</View>
          </TouchableOpacity>
        );
      })}
    </>
  );
}

const SHIFT_ICON: Record<ShiftId, IconName> = { morning: 'sun', evening: 'sunset', night: 'moon' };
export function ShiftChoice({ chosen, onToggle }: { chosen: ShiftId[]; onToggle: (shift: ShiftId) => void }) {
  const { isRtl, row } = useDirection();
  return (
    <View style={[row, { gap: 8 }]}>
      {SHIFT_DEFINITIONS.map((s) => {
        const active = chosen.includes(s.id);
        return (
          <TouchableOpacity key={s.id} accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={0.82} onPress={() => onToggle(s.id)} style={[styles.shift, active ? styles.chosen : { backgroundColor: colors.white, borderColor: colors.borderStrong }]}>
            <View style={[row, { alignItems: 'center', justifyContent: 'space-between', gap: 4 }]}><AppText text={isRtl ? s.shortLabelAr : s.shortLabelEn} weight="bold" color={active ? 'cobalt' : 'ink'} /><Icon name={SHIFT_ICON[s.id]} color={active ? 'cobalt' : 'ink'} /></View>
            <AppText text={isRtl ? s.rangeAr : s.rangeEn} size="micro" weight="semibold" color={active ? 'cobalt' : 'inkMuted'} direction="content" />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  chosen: { backgroundColor: colors.selected, borderColor: colors.cobalt },
  half: { flex: 1, minHeight: 46, paddingHorizontal: 12, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  experience: { minHeight: 62, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 16, borderWidth: 2, alignItems: 'center', gap: 12 },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.cobalt, alignItems: 'center', justifyContent: 'center' },
  gear: { minHeight: 72, padding: 16, borderRadius: 18, borderWidth: 2, alignItems: 'center', gap: 14 },
  gearIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  shift: { flex: 1, minHeight: 68, padding: 10, borderRadius: 16, borderWidth: 1, justifyContent: 'space-between' },
});
