import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import type { IconName } from '../../../core/types/components';
import { colors } from '../../../core/utils/designTokens';
import { useDirection } from '../../../hooks/useDirection';

interface AccountCardProps { icon: IconName; title: string; text: string; onPress: () => void; look?: 'light' | 'dark'; /** A yellow label at the end. */ badge?: string }

/** A wide card that starts something: a new account, or the demo for centres. */
export function AccountCard({ icon, title, text, onPress, look = 'light', badge }: AccountCardProps) {
  const { row } = useDirection();
  const isDark = look === 'dark';
  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={isDark ? 0.85 : 0.8} onPress={onPress} style={[row, styles.card, isDark ? { backgroundColor: colors.ink } : styles.light]}>
      <View style={[row, styles.start]}>
        <View style={[styles.tile, { backgroundColor: isDark ? colors.cobalt : colors.surfaceMuted }]}><Icon name={icon} size="large" color={isDark ? 'white' : 'inkMuted'} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <AppText text={title} size={isDark ? 'body' : 'label'} weight="extrabold" color={isDark ? 'white' : 'ink'} />
          <AppText text={text} size="caption" weight="regular" color={isDark ? 'white' : 'inkMuted'} opacity={isDark ? 75 : undefined} numberOfLines={1} />
        </View>
      </View>
      {badge ? <View style={styles.badge}><AppText text={badge} size="micro" weight="extrabold" color="ink" direction="content" /></View> : null}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 20, alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  light: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.border },
  start: { flex: 1, alignItems: 'center', gap: 12 },
  tile: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: colors.amber },
});
