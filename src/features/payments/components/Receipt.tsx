import type { ReactNode } from 'react';
import type { PaymentCheckout } from '@core/client/usePaymentCheckout';
import { AppText, Icon } from '@components/index';
import { translate } from '@helpers/translate';
import { MapComponent } from '@shared/ui';

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 py-3">
    <div className="shrink-0 whitespace-nowrap"><AppText text={label} size="label" color="inkMuted" lineHeight={22} /></div>
    {children}
  </div>
);

/** The payment went through. */
export function Receipt({ receipt, isRtl }: { receipt: NonNullable<PaymentCheckout['receipt']>; isRtl: boolean }) {
  const [before, middle, after] = translate('payments.bookedText', { amount: '|', lessons: '|' }).split('|');
  return (
    <div className="flex-1 overflow-y-auto space-y-4 p-5">
      <div className="p-5 rounded-card bg-white border border-border text-center space-y-2.5 yd-card-subtle">
        <div className="w-14 h-14 mx-auto rounded-full bg-emerald-soft flex items-center justify-center yd-pop"><Icon name="checkCircle2" size={28} color="emerald" /></div>
        <div className="text-[20px] tracking-[-0.015em]"><AppText text={translate('payments.booked')} size="title" weight="extrabold" color="ink" headingLevel={4} /></div>
        <div className="tabular-nums"><AppText text={<>{before.trimEnd()}{' '}<strong className="font-extrabold text-cobalt">{receipt.amount}{` ${translate('payments.currency')}`}</strong>{' '}{middle.trimStart()}{receipt.lessons}{after}</>} size="label" color="inkMuted" lineHeight={19} /></div>
      </div>

      <div className="px-4 py-1 rounded-card bg-white border border-border divide-y divide-surface-muted">
        <Row label={translate('payments.receiptReference')}><AppText text={receipt.reference} size="label" weight="bold" color="ink" align="end" direction="ltr" lineHeight={22} mono /></Row>
        <Row label={translate('payments.receiptCoach')}><AppText text={receipt.coach} size="bodyLarge" weight="bold" color="ink" align="end" lineHeight={22} /></Row>
        {receipt.slot && <Row label={translate('payments.receiptLesson')}><div className="tabular-nums"><AppText text={<>{receipt.slot.date} · {receipt.slot.time}</>} size="label" weight="bold" color="ink" align="end" lineHeight={22} /></div></Row>}
        <Row label={translate('payments.receiptMethod')}><AppText text={receipt.method} size="label" weight="bold" color="ink" align="end" lineHeight={22} /></Row>
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="shrink-0 whitespace-nowrap"><AppText text={translate('payments.receiptProtection')} size="label" color="inkMuted" lineHeight={22} /></div>
          <div className="flex items-center gap-1.5"><Icon name="shieldCheck" color="emerald" /><AppText text={translate('payments.paidPerLesson')} size="label" weight="bold" color="emerald" align="end" lineHeight={22} /></div>
        </div>
      </div>

      {receipt.map && (
        <div className="p-4 rounded-card bg-white border border-border space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0"><Icon name="mapPin" color="cobalt" /><AppText text={translate('payments.pickup')} size="label" weight="bold" color="ink" lineHeight={22} /></div>
            <div className="min-w-0"><AppText text={receipt.map.address} weight="semibold" color="inkMuted" lineHeight={22} numberOfLines={1} /></div>
          </div>
          <MapComponent {...receipt.map} heightClassName="h-[155px]" zoom={14} isRtl={isRtl} />
        </div>
      )}

      <div className="p-3.5 rounded-tile bg-cobalt-soft border border-cobalt-border flex items-start gap-2.5">
        <span className="shrink-0 mt-0.5"><Icon name="clock" color="cobalt" /></span>
        <AppText text={translate('payments.policy')} color="inkSecondary" lineHeight={18} />
      </div>
    </div>
  );
}
