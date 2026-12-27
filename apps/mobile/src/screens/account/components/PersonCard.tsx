import { View } from 'react-native';
import { AppText, Avatar } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { useDirection } from '../../../hooks/useDirection';

export function PersonCard({ name, phone, isVerified }: { name: string; phone: string; isVerified?: boolean }) {
  const { row } = useDirection();
  return (
    <View style={[row, { padding: 14, borderRadius: 20, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 12 }]}>
      <Avatar name={name} size="md" verified={isVerified} />
      <View style={{ flex: 1, gap: 2 }}>
        <AppText text={name} size="bodyLarge" weight="extrabold" color="ink" numberOfLines={1} />
        <AppText text={phone} size="caption" weight="regular" color="inkMuted" direction="content" numberOfLines={1} mono />
      </View>
    </View>
  );
}
