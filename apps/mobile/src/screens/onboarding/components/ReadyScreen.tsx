import { StyleSheet, View } from 'react-native';
import { AppText, Button, ErrorState, Icon, ScreenContainer } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { PRIMARY } from './PhoneStep';

interface ReadyScreenProps { title: string; text: string; actionText: string; onAction: () => void; isBusy?: boolean; error?: string | null; testId: string; actionTestId: string }

/** The end of a registration. */
export function ReadyScreen({ title, text, actionText, onAction, isBusy, error, testId, actionTestId }: ReadyScreenProps) {
  return (
    <ScreenContainer background="white" testId={testId}>
      <View style={styles.middle}>
        <View style={styles.circle}><Icon name="check" size={48} strokeWidth={2.4} color="emerald" /></View>
        <AppText text={title} size="heading" weight="extrabold" color="ink" tracking="normal" headingLevel={1} />
        <View style={{ maxWidth: 310 }}><AppText text={text} size="subtitle" lineHeight={24} color="inkSecondary" /></View>
      </View>
      <View style={styles.footer}>
        {error ? <ErrorState look="line" message={error} /> : null}
        <Button {...PRIMARY} text={actionText} disabled={isBusy} testId={actionTestId} onPress={onAction} />
      </View>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32, gap: 16 },
  circle: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.emeraldSoft, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 24, paddingBottom: 32, gap: 12 },
});
