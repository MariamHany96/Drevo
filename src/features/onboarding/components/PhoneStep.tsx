import type { ReactNode } from 'react';
import { AppText, Button, ErrorState, Link, OTPInput, PhoneInput, ScreenContainer, TextInput } from '@components/index';
import type { PhoneRegistration } from '@core/client/usePhoneRegistration';
import { translate } from '@helpers/translate';
import { AuthHeader } from './AuthHeader';
import { CodeNotice } from './CodeNotice';

interface PhoneStepProps {
  person: PhoneRegistration;
  /** Whose registration it is. The two forms look slightly different. */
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
const PRIMARY = { size: 'large', textSize: 'subtitle', disabledOpacity: 55, glow: true, fullWidth: true } as const;

/** Name and phone number, then the texted code. Students and coaches start the same way. */
export function PhoneStep({ person, flow, title, nameExample, phoneText, onBack, before, after, footer }: PhoneStepProps) {
  const onDetails = person.step === 'details';
  return (
    <ScreenContainer entrance="none" testId={`${flow}-onboarding-${onDetails ? 'register' : 'otp'}`}>
      <AuthHeader title={onDetails ? title : translate('register.codeTitle')} text={onDetails ? translate('register.detailsText') : translate('register.codeText', { phone: phoneText })} onBack={onDetails ? () => onBack?.() : person.editDetails} />
      <div className="flex-1 -mt-16 px-5 pb-8 flex flex-col justify-between max-w-lg mx-auto w-full relative z-10">
        <div className="bg-white rounded-[24px] border border-border p-6 yd-card-shadow space-y-[18px]">
          {onDetails ? (
            <>
              {before}
              {person.detailsError && <ErrorState look="line" message={person.detailsError} />}
              <TextInput look={flow} labelSize="bodyLarge" label={translate('register.fullName')} value={person.fullName} onChange={person.changeName} placeholder={nameExample} testId="student-name-input" />
              <PhoneInput look="registration" label={translate('register.mobileNumber')} value={person.phone} onChange={person.changePhone} testId="phone-input" />
              <Button {...PRIMARY} text={translate(person.isSending ? 'register.sendingCode' : 'register.continue')} disabled={person.isSending} testId="send-otp-btn" onPress={person.sendCode} />
              {after}
            </>
          ) : (
            <div className="space-y-4">
              <CodeNotice isLiveMessage={person.isLiveMessage} carrier={person.carrier} testCode={person.testCode} onUseTestCode={person.fillTestCode} liveText={translate('register.liveMessageText')} testIds={{ notice: 'server-otp-display', button: 'autofill-sandbox-otp-btn' }} />
              {person.codeError && <ErrorState look="centred" message={person.codeError} testId="otp-error-msg" />}
              <OTPInput size="medium" value={person.code} onChange={person.changeCode} testId="otp-digit" />
              <div className="flex items-center justify-center">
                {person.canResend
                  ? <Button variant="text" size="xsmall" height={44} textSize="bodyXLarge" iconSize="medium" paddingX={16} text={translate('register.resend')} startIcon="rotateCcw" onPress={person.sendCode} />
                  : <span className="font-mono tabular-nums"><AppText text={translate('register.resendIn', { seconds: person.secondsLeft })} size="label" color="inkMuted" /></span>}
              </div>
              <Button {...PRIMARY} text={translate(person.isVerifying ? 'register.verifying' : 'register.verify')} disabled={person.isVerifying} testId="verify-otp-btn" onPress={person.verify} />
            </div>
          )}
        </div>
        {onDetails && footer}
      </div>
    </ScreenContainer>
  );
}

/** Under the student's form: the way to sign in, and to look around first. */
export function PhoneStepFooter({ onSignIn, onGuest }: { onSignIn: () => void; onGuest?: () => void }) {
  return (
    <div className="pt-6 text-center space-y-2">
      <AppText size="bodyXLarge" color="inkSecondary" align="center" text={<>{translate('register.haveAccount')}<Link text={translate('register.signIn')} size="bodyXLarge" paddingX={4} onPress={onSignIn} /></>} />
      {onGuest && <div><Link text={translate('signIn.guest')} size="bodyLarge" weight="semibold" color="inkMuted" paddingX={16} paddingY={6} lineHeight={20} testId="register-guest-btn" onPress={onGuest} /></div>}
    </div>
  );
}
