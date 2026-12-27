import { Button } from '../../../components';
import { translate } from '../../../helpers/translate';
import { useLanguageSwitch } from '../../../hooks/useLanguageSwitch';

/** The name of the other language, on the coloured header or the welcome photo. */
export function LanguageButton({ vibrate, onWhite }: { vibrate?: boolean; onWhite?: boolean }) {
  const switchLanguage = useLanguageSwitch(vibrate);
  if (onWhite) return <Button variant="quiet" size="xsmall" text={translate('common.otherLanguage')} accessibilityLabel={translate('common.switchLanguage')} startIcon="globe" iconSize="medium" iconColor="cobalt" height={40} radius="full" textSize="label" paddingX={14} onPress={switchLanguage} />;
  return <Button variant="glass" text={translate('common.otherLanguage')} accessibilityLabel={translate('common.switchLanguage')} startIcon="globe" iconSize="large" height={44} radius="capsule" textSize="bodyLarge" paddingX={14} onPress={switchLanguage} />;
}
