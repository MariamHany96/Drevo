import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { AppText, Icon } from '@components/index';
import { translate } from '@helpers/translate';
import { IconTile } from './IconTile';

/** What is being paid for. */
export function PackageSummary({ summary }: { summary: PaymentCheckout['summary'] }) {
  return (
    <div className="p-4 rounded-card bg-white border border-border space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <IconTile icon="calendarCheck" tone="soft" size="large" />
          <div className="min-w-0 space-y-0.5">
            <div className="uppercase text-[11px] tracking-wide"><AppText text={translate('payments.package')} size="caption" weight="bold" color="cobalt" lineHeight={22} /></div>
            <AppText text={summary.title} size="bodyXLarge" weight="extrabold" color="ink" lineHeight={21} headingLevel={4} />
            <div className="flex items-center gap-1.5 flex-wrap tabular-nums"><Icon name="car" size="small" color="cobalt" /><AppText text={<>{summary.hours} {translate('payments.hours')} ·{' '}{summary.coach} ({summary.car})</>} size="label" color="inkMuted" /></div>
          </div>
        </div>
        <div className="text-end shrink-0">
          <AppText text={summary.price} size="titleLarge" weight="extrabold" color="cobalt" lineHeight={26} mono />
          <AppText text={translate('payments.currency')} size="caption" weight="bold" color="inkMuted" lineHeight={24} />
        </div>
      </div>
      <div className="pt-2.5 border-t border-border flex flex-wrap items-center justify-between gap-2 tabular-nums">
        {summary.slot && <div className="flex items-center gap-1.5"><Icon name="clock" size="small" color="cobalt" /><AppText text={<>{summary.slot.date} · {summary.slot.time}</>} weight="semibold" color="inkSecondary" lineHeight={22} /></div>}
        <div className="flex items-center gap-1.5 min-w-0"><Icon name="mapPin" size="small" color="cobalt" /><div className="min-w-0"><AppText text={summary.place} weight="semibold" color="inkSecondary" lineHeight={22} numberOfLines={1} /></div></div>
      </div>
    </div>
  );
}
