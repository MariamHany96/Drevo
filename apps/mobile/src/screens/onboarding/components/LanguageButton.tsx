import { Button } from '../../../components';
import { translate } from '../../../helpers/translate';
import { useLanguageSwitch } from '../../../hooks/useLanguageSwitch';

/** The name of the other language, on the coloured header or the welcome photo. */
export function LanguageButton({ vibrate }: { vibrate?: boolean }) {
  const switchLanguage = useLanguageSwitch(vibrate);
  return <Button variant="glass" text={translate('common.otherLanguage')} accessibilityLabel={translate('common.switchLanguage')} startIcon="globe" iconSize="large" height={44} radius="capsule" textSize="bodyLarge" paddingX={14} onPress={switchLanguage} />;
}
