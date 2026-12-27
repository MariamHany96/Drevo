import { StyleSheet, Text, View } from 'react-native';
import { AppText, Button, Icon } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

interface CodeNoticeProps { isLiveMessage: boolean; carrier: string; testCode: string; onUseTestCode: () => void; /** The words under a real message differ a little between sign-in and registration. */ liveText: string; /** No space between the two lines, as in registration. */ isTight?: boolean }

/** Says where the code went. The test code shows only on a developer's own computer, where no message is sent. */
export function CodeNotice({ isLiveMessage, carrier, testCode, onUseTestCode, liveText, isTight }: CodeNoticeProps) {
  const { row } = useDirection();
  if (isLiveMessage) return (
    <View style={[styles.notice, row, { backgroundColor: colors.emerald, alignItems: 'flex-start', gap: 10 }]}>
      <Icon name="smartphone" color="white" />
      <View style={{ flex: 1, gap: isTight ? 0 : 2 }}>
        <AppText text={`${carrier || translate('signIn.mobileCarrier')} · ${translate('signIn.liveMessage')}`} weight="bold" color="white" />
        <AppText text={liveText} size="caption" weight="regular" color="white" opacity={90} />
      </View>
    </View>
  );
  if (!testCode) return null;
  return (
    <View style={[styles.notice, row, { backgroundColor: colors.ink, alignItems: 'center', gap: 8 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <AppText text={carrier || translate('signIn.testMode')} size="micro" weight="regular" color="white" opacity={65} />
        <AppText weight="regular" color="white" text={<>{translate('signIn.testCode')}<Text style={styles.code}>{testCode}</Text></>} />
      </View>
      <Button variant="accent" size="xsmall" text={translate('signIn.useCode')} height={0} radius="medium" paddingX={12} onPress={onUseTestCode} />
    </View>
  );
}
const styles = StyleSheet.create({
  notice: { padding: 14, borderRadius: 16 },
  code: { color: colors.amber, fontWeight: '800' },
});
