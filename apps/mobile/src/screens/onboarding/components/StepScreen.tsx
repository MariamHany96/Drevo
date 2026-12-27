import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, getTopSafeOffset, IconButton, ScreenContainer } from '../../../components';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { LanguageButton } from './LanguageButton';
import { PRIMARY } from './PhoneStep';

interface StepScreenProps {
  title: string;
  text: string;
  onBack: () => void;
  withLanguage?: boolean;
  children: ReactNode;
  actionText: string;
  onAction: () => void;
  isBusy?: boolean;
  testId: string;
  actionTestId: string;
}

/** A white registration step: the way back on top, the form in the middle, and one button that stays at the bottom. */
export function StepScreen({ title, text, onBack, withLanguage, children, actionText, onAction, isBusy, testId, actionTestId }: StepScreenProps) {
  const { row } = useDirection();
  return (
    <ScreenContainer background="white" testId={testId}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[row, styles.header, { paddingTop: getTopSafeOffset() + 10 }]}>
          <IconButton icon="arrowBack" iconSize={22} variant="outline" accessibilityLabel={translate('common.back')} onPress={onBack} />
          {withLanguage ? <LanguageButton onWhite /> : null}
        </View>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.middle} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={{ gap: 6 }}>
            <AppText text={title} size="heading" weight="extrabold" color="ink" headingLevel={1} />
            <AppText text={text} size="bodyXLarge" lineHeight={22} color="inkSecondary" />
          </View>
          {children}
        </ScrollView>
        <View style={styles.footer}><Button {...PRIMARY} text={actionText} disabled={isBusy} testId={actionTestId} onPress={onAction} /></View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

/** A heading inside a step, with its choices below. `note` is on the other side. */
export function StepSection({ title, note, gap = 8, children }: { title: string; note?: string; gap?: number; children: ReactNode }) {
  const { row } = useDirection();
  return (
    <View style={{ gap }}>
      <View style={[row, { alignItems: 'center', justifyContent: 'space-between' }]}>
        <AppText text={title} size="bodyLarge" weight="bold" color="ink" />
        {note ? <AppText text={note} size="caption" weight="bold" color="cobalt" /> : null}
      </View>
      {children}
    </View>
  );
}
const styles = StyleSheet.create({
  header: { backgroundColor: colors.white, paddingHorizontal: 20, paddingBottom: 12, alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  middle: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 24, gap: 20 },
  footer: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
});
