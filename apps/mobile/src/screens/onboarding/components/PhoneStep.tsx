import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, ErrorState, Link, OTPInput, PhoneInput, ScreenContainer, TextInput } from '../../../components';
import type { PhoneRegistration } from '../../../core/client/usePhoneRegistration';
import { colors, radius } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';
import { AuthHeader } from './AuthHeader';
import { CodeNotice } from './CodeNotice';

interface PhoneStepProps {
  person: PhoneRegistration;
  /** Whose registration it is. */
  flow: 'student' | 'coach';
  title: string;
  nameExample: string;
  phoneText: string;
  onBack?: () => void;
  /** Above the name. */
  before?: ReactNode;
  /** Under the button. */
  after?: ReactNode;
  /** Under the white card. */
  footer?: ReactNode;
}
export const PRIMARY = { size: 'large', height: 52, paddingX: 20, textSize: 'subtitle', glow: true, fullWidth: true } as const;

/** Name and phone number, then the texted code. Students and coaches start the same way. */
export function PhoneStep({ person, flow, title, nameExample, phoneText, onBack, before, after, footer }: PhoneStepProps) {
  const onDetails = person.step === 'details';
  return (
    <ScreenContainer testId={`${flow}-onboarding-${onDetails ? 'register' : 'otp'}`}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <AuthHeader textWidth={300} title={onDetails ? title : translate('register.codeTitle')} text={onDetails ? translate('register.detailsText') : translate('register.codeText', { phone: phoneText })} onBack={onDetails ? () => onBack?.() : person.editDetails} />
          <View style={styles.body}>
            <View style={[styles.card, DREVO_SHADOWS.card]}>
              {onDetails ? (
                <View style={{ gap: 18 }}>
                  {before}
                  {person.detailsError ? <ErrorState look="line" message={person.detailsError} /> : null}
                  <TextInput look={flow} labelSize="bodyLarge" label={translate('register.fullName')} value={person.fullName} onChange={person.changeName} placeholder={nameExample} testId="student-name-input" />
                  <PhoneInput look="registration" label={translate('register.mobileNumber')} value={person.phone} onChange={person.changePhone} testId="phone-input" />
                  <Button {...PRIMARY} text={translate(person.isSending ? 'register.sendingCode' : 'register.continue')} disabled={person.isSending} testId="send-otp-btn" onPress={person.sendCode} />
                  {after}
                </View>
              ) : (
                <View style={{ gap: 16 }}>
                  <CodeNotice isLiveMessage={person.isLiveMessage} carrier={person.carrier} testCode={person.testCode} onUseTestCode={person.fillTestCode} liveText={translate('register.liveMessageText')} isTight />
                  {person.codeError ? <ErrorState look="centred" message={person.codeError} testId="otp-error-msg" /> : null}
                  <OTPInput size="medium" value={person.code} onChange={person.changeCode} testId="otp-digit" />
                  <View style={{ alignItems: 'center' }}>
                    {person.canResend
                      ? <Button variant="text" size="xsmall" height={44} textSize="bodyXLarge" iconSize="medium" paddingX={16} text={translate('register.resend')} startIcon="rotateCcw" onPress={person.sendCode} />
                      : <AppText text={translate('register.resendIn', { seconds: person.secondsLeft })} size="label" color="inkMuted" />}
                  </View>
                  <Button {...PRIMARY} text={translate(person.isVerifying ? 'register.verifying' : 'register.verify')} disabled={person.isVerifying} testId="verify-otp-btn" onPress={person.verify} />
                </View>
              )}
            </View>
            {onDetails ? footer : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

/** Under the student's form: the way to sign in, and to look around first. */
export function PhoneStepFooter({ onSignIn, onGuest }: { onSignIn: () => void; onGuest?: () => void }) {
  const { row } = useDirection();
  return (
    <View style={{ paddingTop: 24, alignItems: 'center', gap: 8 }}>
      <View style={[row, { alignItems: 'center' }]}>
        <AppText text={translate('register.haveAccount')} size="bodyXLarge" color="inkSecondary" />
        <Link text={translate('register.signIn')} size="bodyXLarge" onPress={onSignIn} />
      </View>
      {onGuest ? <Link text={translate('signIn.guest')} size="bodyLarge" weight="semibold" color="inkMuted" paddingX={16} paddingY={6} testId="register-guest-btn" onPress={onGuest} /> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  body: { flex: 1, marginTop: -64, paddingHorizontal: 20, justifyContent: 'space-between', zIndex: 4 },
  card: { backgroundColor: colors.white, borderRadius: radius.cardLg, borderWidth: 1, borderColor: colors.border, padding: 24 },
});
