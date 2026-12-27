import { AppText, Button, Icon } from '@components/index';
import { translate } from '@helpers/translate';

interface CodeNoticeProps { isLiveMessage: boolean; carrier: string; testCode: string; onUseTestCode: () => void; /** The words under a real message differ a little between sign-in and registration. */ liveText: string; testIds?: { notice: string; button: string } }

/** Says where the code went. The test code shows only on a developer's own computer, where no message is sent. */
export function CodeNotice({ isLiveMessage, carrier, testCode, onUseTestCode, liveText, testIds }: CodeNoticeProps) {
  if (isLiveMessage) return (
    <div className="p-3.5 rounded-2xl bg-emerald flex items-start gap-2.5 text-white">
      <span className="mt-0.5"><Icon name="smartphone" /></span>
      <div>
        <AppText text={`${carrier || translate('signIn.mobileCarrier')} · ${translate('signIn.liveMessage')}`} weight="bold" color="white" />
        <AppText text={liveText} size="caption" lineHeight={16} color="white" opacity={90} weight="regular" />
      </div>
    </div>
  );
  if (!testCode) return null;
  return (
    <div data-testid={testIds?.notice} className="p-3.5 rounded-2xl bg-ink flex items-center justify-between gap-2 text-white">
      <div className="min-w-0">
        <AppText text={carrier || translate('signIn.testMode')} size="micro" weight="regular" color="white" opacity={65} />
        <AppText weight="regular" color="white" text={<>{translate('signIn.testCode')}<strong dir="ltr" className="font-mono text-amber font-extrabold">{testCode}</strong></>} />
      </div>
      <Button variant="accent" size="xsmall" text={translate('signIn.useCode')} height={0} radius="medium" textSize="caption" paddingX={12} testId={testIds?.button} onPress={onUseTestCode} />
    </div>
  );
}
