import { StyleSheet, View } from 'react-native';
import { AppText, Avatar, Badge, Icon, IconButton } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

interface ChatHeaderProps { name: string; role: string; avatar?: string; place: string; onRefresh: () => void; onClose: () => void }

/** Who the chat is with, and where they meet. */
export function ChatHeader({ name, role, avatar, place, onRefresh, onClose }: ChatHeaderProps) {
  const { row } = useDirection();
  return (
    <View style={[row, styles.header]}>
      <View style={[row, styles.partner]}>
        <Avatar src={avatar} name={name} size="md" verified />
        <View style={styles.words}>
          <View style={[row, styles.name]}><AppText text={name} size="bodyLarge" weight="extrabold" color="white" numberOfLines={1} headingLevel={3} /><Badge text={role} tone="glass" /></View>
          <View style={[row, styles.place]}><Icon name="mapPin" size="tiny" color="mint" /><View style={{ flex: 1 }}><AppText text={place} size="caption" weight="regular" color="white" opacity={85} numberOfLines={1} /></View></View>
        </View>
      </View>
      <View style={[row, styles.buttons]}>
        <IconButton variant="onColor" radius="medium" size={36} icon="refreshCw" iconSize="medium" accessibilityLabel={translate('chat.refresh')} onPress={onRefresh} />
        <IconButton variant="onColor" radius="medium" size={36} icon="close" accessibilityLabel={translate('common.close')} onPress={onClose} />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  header: { padding: 16, backgroundColor: colors.cobalt, alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  partner: { flex: 1, minWidth: 0, alignItems: 'center', gap: 12 },
  words: { flex: 1, minWidth: 0 },
  name: { alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  place: { alignItems: 'center', gap: 4, marginTop: 4 },
  buttons: { alignItems: 'center', gap: 4 },
});
