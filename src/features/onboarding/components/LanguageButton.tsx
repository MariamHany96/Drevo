import { Button } from '@components/index';
import { translate } from '@helpers/translate';
import { useLanguageSwitch } from '@hooks/useLanguageSwitch';

/** The name of the other language, on the coloured header or the welcome photo. */
export function LanguageButton({ vibrate, testId }: { vibrate?: boolean; testId?: string }) {
  const switchLanguage = useLanguageSwitch(vibrate);
  return <Button variant="glass" text={translate('common.otherLanguage')} accessibilityLabel={translate('common.switchLanguage')} startIcon="globe" iconSize="large" height={44} radius="capsule" textSize="bodyLarge" paddingX={14} testId={testId} onPress={switchLanguage} />;
}
