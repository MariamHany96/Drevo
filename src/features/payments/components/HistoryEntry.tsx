import type { PaymentHistory } from '@core/client/usePaymentHistory';
import { AppText, Badge, Button, Card } from '@components/index';
import { translate } from '@helpers/translate';

/** One movement of money, with the code that proves it. */
export function HistoryEntry({ entry }: { entry: PaymentHistory['entries'][number] }) {
  return (
    <Card padding="small">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge size="small" {...entry.badge} />
            {entry.lesson && <span className="px-2 py-0.5 rounded-md bg-surface-muted"><AppText text={entry.lesson} size="micro" weight="bold" color="inkSecondary" lineHeight={22} mono /></span>}
          </div>
          <div className="shrink-0"><AppText text={<>{entry.amount} <span className="text-[10px] leading-[1.3333] font-sans font-semibold text-ink-muted">{translate('payments.currency')}</span></>} weight="extrabold" color={entry.isPaidOut ? 'emeraldBright' : 'ink'} direction="ltr" mono /></div>
        </div>
        <AppText text={entry.text} weight="regular" color="inkSecondary" lineHeight={19.5} />
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          <AppText text={entry.time} size="micro" weight="regular" color="inkMuted" direction="ltr" lineHeight={22} mono />
          <Button variant="code" text={entry.code} tooltip={translate('payments.copyCode')} endIcon={entry.isCopied ? 'check' : 'copy'} iconColor={entry.isCopied ? 'emeraldBright' : undefined} onPress={entry.copy} />
        </div>
      </div>
    </Card>
  );
}
