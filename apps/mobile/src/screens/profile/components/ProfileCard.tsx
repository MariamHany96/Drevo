import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AppText, Avatar, Icon } from '../../../components';
import type { ProfileSummary } from '../../../core/client/profileSummary';
import { colors, fontWeight, radius } from '../../../core/utils/designTokens';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS, DREVO_TYPE } from '../../../theme/drevoTheme';

/** The student's name, number and progress. Opens the window to change them. */
export function ProfileCard({ summary, onPress }: { summary: ProfileSummary; onPress: () => void }) {
  const { row } = useDirection();
  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.86} onPress={onPress} style={[row, styles.card, DREVO_SHADOWS.card]}>
      <Avatar name={summary.avatarName} size="lg" verified={summary.isVerified} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText text={summary.name} size="titleMedium" weight="extrabold" color="ink" lineHeight={24} numberOfLines={1} />
        <AppText text={summary.phone} size="label" weight="regular" color="inkMuted" direction="ltr" numberOfLines={1} mono />
        <AppText text={<>{summary.details}<Text style={styles.hours}>{summary.hours}</Text></>} weight="semibold" color="inkMuted" numberOfLines={1} />
      </View>
      <View style={styles.edit}><Icon name="edit3" color="cobalt" /></View>
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border, borderRadius: radius.card, padding: 16, alignItems: 'center', gap: 14 },
  hours: { ...DREVO_TYPE.mono, color: colors.cobalt, fontWeight: fontWeight.bold },
  edit: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.cobaltSoft, alignItems: 'center', justifyContent: 'center' },
});
