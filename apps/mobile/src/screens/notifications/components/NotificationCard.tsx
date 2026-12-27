import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, Icon } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { useDirection } from '../../../hooks/useDirection';
import type { NotificationItem } from '../hooks/useNotifications';

export function NotificationCard({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  const { row } = useDirection();
  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.8} onPress={onPress} style={[row, styles.card, item.isRead ? styles.read : styles.unread]}>
      <View style={[styles.icon, { backgroundColor: item.isRead ? colors.surfaceMuted : colors.white }]}><Icon name={item.icon} size="large" color={item.color} /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={[row, { alignItems: 'center', gap: 8 }]}>
          <View style={{ flex: 1 }}><AppText text={item.title} size="label" weight="extrabold" color="ink" /></View>
          {!item.isRead ? <View style={styles.dot} /> : null}
        </View>
        <AppText text={item.text} weight="regular" color="inkSecondary" lineHeight={17} />
        <AppText text={item.when} size="micro" weight="regular" color="inkMuted" />
      </View>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 18, borderWidth: 1, gap: 12 },
  unread: { backgroundColor: colors.cobaltSoft, borderColor: colors.cobaltBorder },
  read: { backgroundColor: colors.white, borderColor: colors.border },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cobalt },
});
