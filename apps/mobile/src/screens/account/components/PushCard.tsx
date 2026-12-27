import { StyleSheet, View } from 'react-native';
import { AppText, Button, Icon } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import type { AccountSheet } from '../hooks/useAccountSheet';

/** Notifications of this phone: on or off, and a test. */
export function PushCard({ push }: { push: AccountSheet['push'] }) {
  const { row } = useDirection();
  return (
    <View style={styles.card}>
      <View style={[row, { alignItems: 'center', justifyContent: 'space-between' }]}>
        <View style={[row, { alignItems: 'center', gap: 6 }]}><Icon name="bellRing" size={15} color="cobalt" /><AppText text={translate('account.push')} weight="extrabold" color="ink" direction="content" /></View>
        <View style={[styles.status, push.isAllowed && { backgroundColor: colors.emeraldSoftAlt, borderColor: colors.emeraldBorder }]}><AppText text={push.status} size="micro" weight="bold" color={push.isAllowed ? 'emeraldBright' : 'inkMuted'} direction="content" /></View>
      </View>
      <AppText text={translate('account.pushText')} size="caption" weight="regular" color="inkSecondary" lineHeight={16} />
      <View style={[row, { gap: 8, flexWrap: 'wrap' }]}>
        <Button look="raised" size="xsmall" text={translate('account.pushEnableShort')} loading={push.busy === 'enable'} disabled={push.busy === 'test'} onPress={push.enable} />
        <Button look="raised" size="xsmall" variant="outline" text={translate('account.pushTestShort')} startIcon="send" iconSize="tiny" loading={push.busy === 'test'} disabled={push.busy === 'enable'} onPress={push.sendTest} />
      </View>
      {push.message ? <AppText text={push.message} size="caption" weight="bold" color="cobalt" /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  card: { padding: 14, borderRadius: 20, backgroundColor: colors.cobaltSoft, borderWidth: 1, borderColor: colors.cobaltBorder, gap: 8 },
  status: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
});
