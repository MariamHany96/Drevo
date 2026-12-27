import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Button, ErrorState, Link, OTPInput, PhoneInput, ScreenContainer } from '../../components';
import { colors, radius } from '../../core/utils/designTokens';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../theme/drevoTheme';
import { AuthHeader } from './components/AuthHeader';
import { CodeNotice } from './components/CodeNotice';
import { useLogin } from './hooks/useLogin';

interface DrevoLoginScreenProps {
  onBack: () => void;
  onCreateNewAccount: () => void;
  onContinueAsGuest: () => void;
  onSuccess: (role: 'student' | 'instructor') => void;
}

export const DrevoLoginScreen = ({ onBack, onCreateNewAccount, onContinueAsGuest, onSuccess }: DrevoLoginScreenProps) => {
  const login = useLogin(onSuccess);
  const { row } = useDirection();
  const onPhoneStep = login.step === 'phone';

  return (
    <ScreenContainer>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <AuthHeader
            title={translate(onPhoneStep ? 'signIn.phoneTitle' : 'signIn.codeTitle')}
            text={onPhoneStep ? translate('signIn.phoneText') : translate('signIn.codeText', { phone: login.phone })}
            onBack={onPhoneStep ? onBack : login.editPhone}
          />

          <View style={styles.body}>
            <View style={[styles.card, DREVO_SHADOWS.card]}>
              {login.error ? (
                <ErrorState message={login.error}>
                  {login.hasNoAccount ? <Button variant="dangerOutline" size="small" text={translate('signIn.createAccountNow')} startIcon="userPlus" radius="medium" fullWidth onPress={onCreateNewAccount} /> : null}
                </ErrorState>
              ) : null}

              {onPhoneStep ? (
                <View style={styles.step}>
                  <PhoneInput label={translate('signIn.mobileNumber')} value={login.phone} onChange={login.changePhone} testId="login-phone-input" />
                  <Button size="large" height={52} paddingX={20} radius="medium" textSize="subtitle" glow fullWidth text={translate(login.isSending ? 'signIn.sendingCode' : 'signIn.sendCode')} startIcon="send" disabled={login.isSending} testId="login-send-otp-btn" onPress={login.sendCode} />
                </View>
              ) : (
                <View style={styles.step}>
                  <CodeNotice isLiveMessage={login.isLiveMessage} carrier={login.carrier} testCode={login.testCode} onUseTestCode={login.fillTestCode} liveText={translate('signIn.liveMessageText')} />
                  <OTPInput value={login.code} onChange={login.changeCode} testId="login-otp-digit" />
                  <View style={[row, styles.codeActions]}>
                    <Link text={translate('signIn.changeNumber')} color="inkMuted" weight="regular" underline onPress={login.editPhone} />
                    {login.canResend
                      ? <Link text={translate('signIn.resend')} startIcon="rotateCcw" onPress={login.sendCode} />
                      : <AppText text={translate('signIn.resendIn', { seconds: login.secondsLeft })} weight="regular" color="inkMuted" />}
                  </View>
                  <Button size="large" height={52} paddingX={20} radius="medium" textSize="subtitle" glow fullWidth text={translate(login.isVerifying ? 'signIn.verifying' : 'signIn.verify')} startIcon="checkCircle2" iconSize="large" disabled={login.isVerifying} testId="login-verify-btn" onPress={login.verify} />
                </View>
              )}
            </View>

            <View style={styles.footer}>
              <View style={[row, styles.centred]}>
                <AppText text={translate('signIn.newHere')} size="bodyXLarge" color="inkSecondary" />
                <Link text={translate('signIn.createAccount')} size="bodyXLarge" onPress={onCreateNewAccount} />
              </View>
              <Link text={translate('signIn.guest')} size="bodyLarge" weight="semibold" color="inkMuted" paddingX={16} paddingY={8} onPress={onContinueAsGuest} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { flexGrow: 1, paddingBottom: 32 },
  body: { flex: 1, marginTop: -64, paddingHorizontal: 20, justifyContent: 'space-between', zIndex: 4 },
  card: { backgroundColor: colors.white, borderRadius: radius.cardLg, padding: 24, gap: 18 },
  step: { gap: 16 },
  codeActions: { alignItems: 'center', justifyContent: 'space-between' },
  footer: { paddingTop: 24, alignItems: 'center', gap: 10 },
  centred: { alignItems: 'center' },
});
