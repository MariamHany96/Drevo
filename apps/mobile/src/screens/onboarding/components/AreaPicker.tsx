import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, ErrorText, Icon } from '../../../components';
import { CANONICAL_EGYPT_REGIONS } from '../../../core/booking/areaMatcher';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';

interface AreaPickerProps { chosen: string[]; onToggle: (area: string) => void; error?: string | null; testIds?: { button: string; menu: string; option: string } }

/** A list that opens under the field. Several areas can be chosen, and each can be taken away again from the field itself. */
export function AreaPicker({ chosen, onToggle, error, testIds }: AreaPickerProps) {
  const { isRtl, row } = useDirection();
  const [isOpen, setIsOpen] = useState(false);
  const nameOf = (area: string) => { const region = CANONICAL_EGYPT_REGIONS.find((r) => r.en === area); return region ? (isRtl ? region.ar : region.en) : area; };
  return (
    <>
      <TouchableOpacity testID={testIds?.button} accessibilityRole="button" accessibilityLabel={translate('register.chooseAreas')} accessibilityState={{ expanded: isOpen }} activeOpacity={0.85} onPress={() => setIsOpen((v) => !v)}
        style={[row, styles.field, isOpen && { borderColor: colors.cobalt }, error ? { borderColor: colors.crimson } : undefined]}>
        <View style={[row, styles.tags]}>
          {chosen.length === 0
            ? <View style={[row, { alignItems: 'center', gap: 6 }]}><Icon name="mapPin" color="inkMuted" /><AppText text={translate('register.chooseAreas')} size="bodyLarge" color="inkMuted" /></View>
            : chosen.map((area) => (
              <View key={area} style={[row, styles.tag]}>
                <AppText text={nameOf(area)} weight="bold" color="cobalt" />
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`${translate('register.removeArea')}: ${nameOf(area)}`} hitSlop={8} onPress={() => onToggle(area)} style={styles.remove}><Icon name="close" size="tiny" color="cobalt" /></TouchableOpacity>
              </View>
            ))}
        </View>
        <Icon name="chevronDown" size="xlarge" color={isOpen ? 'cobalt' : 'inkMuted'} />
      </TouchableOpacity>
      {isOpen ? (
        <View testID={testIds?.menu} style={[styles.menu, DREVO_SHADOWS.card]}>
          {CANONICAL_EGYPT_REGIONS.map((region) => {
            const active = chosen.includes(region.en);
            return (
              <TouchableOpacity key={region.key} testID={testIds && `${testIds.option}-${region.key}`} accessibilityRole="button" accessibilityState={{ selected: active }} activeOpacity={0.8} onPress={() => { onToggle(region.en); setIsOpen(false); }}
                style={[row, styles.option, active && { backgroundColor: colors.selected, borderColor: colors.cobalt }]}>
                <View style={[row, { alignItems: 'center', gap: 8 }]}><Icon name="mapPin" color={active ? 'cobalt' : 'inkMuted'} /><AppText text={isRtl ? region.ar : region.en} size="label" weight="bold" color={active ? 'cobalt' : 'ink'} /></View>
                <View style={[styles.box, active && { backgroundColor: colors.cobalt, borderColor: colors.cobalt }]}>{active ? <Icon name="check" size="small" strokeWidth={2.6} color="white" /> : null}</View>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}
      {error ? <ErrorText text={error} /> : null}
    </>
  );
}
const styles = StyleSheet.create({
  field: { minHeight: 54, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  tags: { flex: 1, flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.selected, borderWidth: 1, borderColor: colors.cobalt, alignItems: 'center', gap: 4 },
  remove: { width: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  menu: { marginTop: 4, padding: 8, borderRadius: 16, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.borderStrong, gap: 4 },
  option: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, borderWidth: 1, borderColor: 'transparent', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  box: { width: 20, height: 20, borderRadius: 6, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
});
