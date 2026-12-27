import logoWhite from '@assets/drevo/logoWhite.png';
import welcomePhoto from '@assets/drevo/welcome.jpg';
import { AppText, Button, Link, ScreenContainer } from '@components/index';
import { PREVIEW_FEATURES } from '@core/config';
import { translate } from '@helpers/translate';
import { isNativePlatform } from '@platform/nativeBridge';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import { LanguageButton } from './components/LanguageButton';
import { useWelcome, type WelcomeActions } from './hooks/useWelcome';

/** Darkens the top of the photo for the logo, and fades its bottom into the page. */
const PHOTO_SHADE = 'linear-gradient(180deg, rgba(10,18,48,0.55) 0%, rgba(10,18,48,0) 32%, rgba(255,255,255,0) 62%, #FFFFFF 100%)';

export const DrevoWelcomeScreen = (props: WelcomeActions) => {
  const { getStarted, openSignIn, browseAsGuest, openCentrePitch, openCentreSignIn } = useWelcome(props);
  return (
    <ScreenContainer background="white" entrance="fade">
      <div className="relative h-[52vh] min-h-[340px] max-h-[470px] w-full flex-none overflow-hidden bg-ink">
        <img src={welcomePhoto} alt={translate('signIn.welcomePhoto')} className="absolute inset-0 w-full h-full object-cover object-[50%_40%]" />
        <div aria-hidden="true" className="absolute inset-0" style={{ background: PHOTO_SHADE }} />
        <div className="absolute top-[max(1.5rem,env(safe-area-inset-top))] sm:top-[56px] inset-x-6 flex items-center justify-between">
          <img src={logoWhite} alt="Drevo" className="h-[34px] w-auto object-contain select-none" />
          <span className="rounded-capsule backdrop-blur-md"><LanguageButton vibrate testId="welcome-language-toggle-btn" /></span>
        </div>
      </div>

      <div className="flex-1 bg-white px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-between max-w-lg mx-auto w-full">
        <div className="yd-rise -mt-6 relative flex flex-col gap-3">
          <AppText text={translate('signIn.welcomeTitle')} size="display" weight="extrabold" color="ink" headingLevel={1} />
          <AppText text={translate('signIn.welcomeText')} size="subtitle" lineHeight={24} color="inkSecondary" />
        </div>

        <div className="flex flex-col gap-2 pt-6">
          <Button size="large" textSize="subtitle" text={translate('signIn.getStarted')} fullWidth testId="welcome-get-started-btn" onPress={getStarted} />
          <Button size="large" textSize="subtitle" variant="text" text={translate('signIn.haveAccount')} fullWidth testId="welcome-already-account-btn" onPress={openSignIn} />

          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
            <Link text={translate('signIn.welcomeGuest')} size="label" weight="semibold" color="inkMuted" paddingX={12} paddingY={8} lineHeight={18} testId="welcome-guest-btn" onPress={browseAsGuest} />
            {!isNativePlatform() && <PWAInstallButton variant="pill" />}
            {PREVIEW_FEATURES && <Button variant="dark" size="xsmall" height={36} radius="medium" paddingX={12} text={translate('signIn.centrePitch')} startIcon="presentation" iconColor="amberVivid" testId="welcome-center-demo-btn" onPress={openCentrePitch} />}
          </div>
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <Button variant="muted" size="xsmall" height={34} radius="medium" paddingX={12} text={translate('signIn.centreSignIn')} startIcon="building2" iconColor="cobalt" testId="welcome-open-center-btn" onPress={openCentreSignIn} />
          </div>
        </div>
      </div>
    </ScreenContainer>
  );
};
