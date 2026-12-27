import type { HeaderProps, ScreenContainerProps, TabsProps, TermsAndConditionsProps, TitleProps } from '@core/types/components';
import { translate } from '@helpers/translate';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

/** The frame of a whole screen. The direction follows the language of the page. */
export function ScreenContainer({ children, background = 'canvas', entrance = 'push', fitWindow = false, testId }: ScreenContainerProps) {
  return <div data-testid={testId} className={`w-full flex flex-col ${fitWindow ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'} ${{ push: 'yd-push', fade: 'yd-fade', none: '' }[entrance]} ${background === 'white' ? 'bg-white' : 'bg-canvas'}`}>{children}</div>;
}
export function Title({ title, subTitle }: TitleProps) {
  return <div className="flex flex-col gap-1"><AppText text={title} size="titleMedium" weight="extrabold" color="ink" headingLevel={2} />{subTitle && <AppText text={subTitle} size="label" color="inkMuted" />}</div>;
}
export function Header({ title, subtitle, onBack, end }: HeaderProps) {
  return (
    <header className="w-full min-h-[60px] px-4 py-2 bg-white border-b border-border flex items-center gap-3">
      {onBack && <IconButton icon="arrowBack" accessibilityLabel={translate('common.back')} variant="outline" onPress={onBack} />}
      <div className="flex-1 min-w-0"><AppText text={title} size="subtitle" weight="extrabold" color="ink" numberOfLines={1} headingLevel={1} />{subtitle && <AppText text={subtitle} color="inkMuted" numberOfLines={1} />}</div>
      {end}
    </header>
  );
}
export function Tabs<T extends string>({ tabs, activeTab, onChange, label }: TabsProps<T>) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 p-1 rounded-tile bg-surface-muted">
      {tabs.map((t) => {
        const active = t.value === activeTab;
        return (
          <button key={t.value} type="button" role="tab" aria-selected={active} onClick={() => onChange(t.value)} className={`flex-1 min-h-[44px] px-3 rounded-medium flex items-center justify-center gap-1.5 cursor-pointer ${active ? 'bg-white yd-card-subtle' : 'bg-transparent hover:bg-white/60'}`}>
            {t.icon && <Icon name={t.icon} size="small" color={active ? 'cobalt' : 'inkMuted'} />}
            <AppText text={t.text} weight="bold" color={active ? 'cobalt' : 'inkMuted'} />
          </button>
        );
      })}
    </div>
  );
}
/** Shows only the links that are set. */
export function TermsAndConditions({ termsUrl, privacyUrl }: TermsAndConditionsProps) {
  const look = 'min-h-[44px] inline-flex items-center underline text-cobalt hover:text-cobalt-deep';
  if (!termsUrl && !privacyUrl) return null;
  return (
    <div className="flex flex-wrap justify-center gap-4">
      {termsUrl && <a href={termsUrl} target="_blank" rel="noopener noreferrer" className={look}><AppText text={translate('common.termsOfUse')} weight="semibold" /></a>}
      {privacyUrl && <a href={privacyUrl} target="_blank" rel="noopener noreferrer" className={look}><AppText text={translate('common.privacyPolicy')} weight="semibold" /></a>}
    </div>
  );
}
