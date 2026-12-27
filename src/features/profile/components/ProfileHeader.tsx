import { AppText, Button, DrevoLogo } from '@components/index';
import { translate } from '@helpers/translate';
import markWhite from '@assets/drevo/markWhite.png';

/** The blue top of the profile. The card below lies over its edge. */
export function ProfileHeader({ onSwitchLanguage }: { onSwitchLanguage: () => void }) {
  return (
    <div className="yd-herohead text-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-14 relative rounded-b-[28px] overflow-hidden shrink-0">
      <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 390 200" preserveAspectRatio="none" fill="none">
        <path d="M-40 175C90 125 230 105 430 55V220H-40Z" fill="#FFFFFF" fillOpacity=".07" />
        <path d="M230 -20C290 65 350 140 440 190" stroke="#FFFFFF" strokeOpacity=".26" strokeWidth="1.2" />
      </svg>
      <img aria-hidden="true" src={markWhite} alt="" className="pointer-events-none absolute top-14 end-5 w-[84px] h-auto opacity-[0.13]" />
      <div className="relative z-10 max-w-lg mx-auto space-y-3">
        <div className="flex items-center justify-between gap-2">
          <DrevoLogo variant="light" size="xs" />
          <Button variant="glassSoft" size="xsmall" height={36} radius="full" paddingX={12} text={translate('profile.otherLanguage')} onPress={onSwitchLanguage} />
        </div>
        <div className="space-y-0.5">
          <AppText text={translate('profile.title')} size="heading" weight="extrabold" color="white" headingLevel={1} />
          <AppText text={translate('profile.text')} size="bodyLarge" color="onCobalt" />
        </div>
      </div>
    </div>
  );
}
