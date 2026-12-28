import type { PaymentHistory } from '@core/client/usePaymentHistory';
import { AppText, Card } from '@components/index';
import { translate } from '@helpers/translate';

const COLOR = { muted: 'inkMuted', settled: 'emeraldBright', primary: 'cobalt' } as const;
const CURRENCY = { muted: 'text-ink-muted', settled: 'text-emerald-bright', primary: 'text-cobalt' };

/** What was paid, what the coach already earned, and what is kept. */
export function HistoryTotals({ totals }: { totals: PaymentHistory['totals'] }) {
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {totals.map(({ tone, title, amount, number, text }) => (
        <Card key={tone} padding="small" tone={tone}>
          <AppText text={title} size="micro" weight="bold" color={COLOR[tone]} lineHeight={22} />
          <div className="mt-0.5"><AppText text={<>{amount} <span className={`text-[10px] leading-[1.4286] font-sans font-semibold ${CURRENCY[tone]}`}>{translate('payments.currency')}</span></>} size="bodyLarge" weight="extrabold" color="ink" mono /></div>
          <div className="mt-0.5 tabular-nums"><AppText text={<>{number} {text}</>} size="micro" weight="regular" color={COLOR[tone]} lineHeight={22} /></div>
        </Card>
      ))}
    </div>
  );
}
