import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { AppText, Icon } from '@components/index';
import { translate } from '@helpers/translate';
import { IconTile } from './IconTile';

const TONE = { instapay: 'filled', paymob_card: 'blue', vodafone_cash: 'red', fawry: 'amber' } as const;

/** The ways to pay that are set up on the server. */
export function MethodPicker({ methods }: { methods: PaymentCheckout['methods'] }) {
  return (
    <div className="space-y-2.5">
      <AppText text={translate('payments.choose')} size="bodyXLarge" weight="bold" color="ink" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {methods.map((m) => (
          <button key={m.id} type="button" data-testid={`payment-method-${m.id}`} aria-pressed={m.isChosen} onClick={m.choose}
            className={`min-h-[68px] p-3.5 rounded-tile text-start flex items-center gap-3 transition-all cursor-pointer yd-press border-2 ${m.isChosen ? 'bg-cobalt-soft border-cobalt ring-2 ring-cobalt/12' : 'bg-white border-border hover:border-border-strong'}`}>
            <IconTile icon={m.icon} tone={TONE[m.id]} size="medium" />
            <span className="flex-1 min-w-0">
              <AppText text={m.title} size="bodyLarge" weight="bold" color="ink" />
              <AppText text={m.text} color="inkMuted" numberOfLines={1} />
            </span>
            {m.isChosen && <span className="w-6 h-6 rounded-full bg-cobalt text-white flex items-center justify-center shrink-0"><Icon name="check" size="small" strokeWidth={2.5} /></span>}
          </button>
        ))}
      </div>
    </div>
  );
}
