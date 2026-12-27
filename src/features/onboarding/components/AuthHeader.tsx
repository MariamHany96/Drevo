import { AppText, DrevoLogo, IconButton } from '@components/index';
import { translate } from '@helpers/translate';
import markWhite from '@assets/drevo/markWhite.png';
import { LanguageButton } from './LanguageButton';

/** The blue header of the sign-in screens: back, logo, language, and what this step is about. */
export function AuthHeader({ title, text, onBack }: { title: string; text: string; onBack: () => void }) {
  return (
    <div className="yd-authhead text-white px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[92px] relative rounded-b-[32px] overflow-hidden shrink-0 min-h-[300px] flex flex-col gap-[22px]">
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 390 300" preserveAspectRatio="none" fill="none">
        <path d="M-40 250C80 190 220 170 430 120V320H-40Z" fill="#FFFFFF" fillOpacity=".07" />
        <path d="M-40 110C90 70 240 40 430 -20V-40H-40Z" fill="#001E8C" fillOpacity=".22" />
        <path d="M250 -20C300 80 360 170 440 240" stroke="#FFFFFF" strokeOpacity=".35" strokeWidth="1.2" />
      </svg>
      <img aria-hidden="true" src={markWhite} alt="" className="pointer-events-none absolute top-[116px] -end-[10px] w-[120px] h-auto opacity-[0.14]" />
      <div className="relative z-10 max-w-lg mx-auto w-full flex flex-col gap-[22px]">
        <div className="flex items-center gap-3">
          <IconButton icon="arrowBack" iconSize={22} variant="glass" accessibilityLabel={translate('common.back')} onPress={onBack} />
          {/* On very narrow screens the logo gives way, so the language button stays whole. */}
          <DrevoLogo variant="light" size="md" className="!shrink min-w-0 [&>img]:min-w-0" />
          <span className="flex-1" />
          <LanguageButton />
        </div>
        <div className="flex flex-col gap-2 max-w-[300px]">
          <AppText text={title} size="heading" weight="extrabold" color="white" headingLevel={1} />
          <AppText text={text} size="bodyXLarge" color="onCobalt" />
        </div>
      </div>
    </div>
  );
}
