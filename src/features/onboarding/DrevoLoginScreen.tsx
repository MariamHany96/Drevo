import { AppText, Button, ErrorState, Link, OTPInput, PhoneInput, ScreenContainer } from '@components/index';
import { translate } from '@helpers/translate';
import { isNativePlatform } from '@platform/nativeBridge';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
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
  const onPhoneStep = login.step === 'phone';

  return (
    <ScreenContainer>
      <AuthHeader
        title={translate(onPhoneStep ? 'signIn.phoneTitle' : 'signIn.codeTitle')}
        text={onPhoneStep ? translate('signIn.phoneText') : translate('signIn.codeText', { phone: login.phone })}
        onBack={onPhoneStep ? onBack : login.editPhone}
      />

      <div className="flex-1 -mt-16 px-5 pb-8 flex flex-col justify-between max-w-lg mx-auto w-full relative z-10">
        <div className="bg-white rounded-[24px] p-6 yd-card-shadow space-y-[18px]">
          {login.error && (
            <ErrorState message={login.error}>
              {login.hasNoAccount && <Button variant="dangerOutline" text={translate('signIn.createAccountNow')} startIcon="userPlus" size="xsmall" height={40} radius="medium" fullWidth testId="login-create-account-btn" onPress={onCreateNewAccount} />}
            </ErrorState>
          )}

          {onPhoneStep ? (
            <>
              <PhoneInput label={translate('signIn.mobileNumber')} value={login.phone} onChange={login.changePhone} testId="login-phone-input" />
              <Button size="large" text={translate(login.isSending ? 'signIn.sendingCode' : 'signIn.sendCode')} startIcon="send" disabled={login.isSending} radius="medium" textSize="subtitle" glow fullWidth testId="login-send-otp-btn" onPress={login.sendCode} />
            </>
          ) : (
            <div className="space-y-4">
              <CodeNotice isLiveMessage={login.isLiveMessage} carrier={login.carrier} testCode={login.testCode} onUseTestCode={login.fillTestCode} liveText={translate('signIn.liveMessageText')} testIds={{ notice: 'login-server-otp-display', button: 'login-autofill-otp-btn' }} />
              <OTPInput value={login.code} onChange={login.changeCode} testId="login-otp-digit" />
              <div className="flex items-center justify-between">
                <Link text={translate('signIn.changeNumber')} color="inkMuted" weight="regular" underline onPress={login.editPhone} />
                {login.canResend
                  ? <Link text={translate('signIn.resend')} startIcon="rotateCcw" onPress={login.sendCode} />
                  : <span className="font-mono tabular-nums"><AppText text={translate('signIn.resendIn', { seconds: login.secondsLeft })} weight="regular" color="inkMuted" /></span>}
              </div>
              <Button size="large" text={translate(login.isVerifying ? 'signIn.verifying' : 'signIn.verify')} startIcon="checkCircle2" iconSize="xlarge" disabled={login.isVerifying} radius="medium" textSize="subtitle" glow fullWidth testId="login-verify-btn" onPress={login.verify} />
            </div>
          )}
        </div>

        <div className="pt-6 text-center space-y-2.5">
          <AppText size="bodyXLarge" color="inkSecondary" align="center" text={<>{translate('signIn.newHere')}<Link text={translate('signIn.createAccount')} size="bodyXLarge" paddingX={4} onPress={onCreateNewAccount} /></>} />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link text={translate('signIn.guest')} size="bodyLarge" weight="semibold" color="inkMuted" paddingX={16} paddingY={8} lineHeight={20} testId="login-guest-btn" onPress={onContinueAsGuest} />
            {!isNativePlatform() && <PWAInstallButton variant="pill" />}
          </div>
        </div>
      </div>
    </ScreenContainer>
  );
};
