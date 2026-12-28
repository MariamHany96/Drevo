import { AppText, Icon, IconButton } from '@components/index';
import { translate } from '@helpers/translate';
import { IconTile } from './IconTile';

/** The title, and how far the booking is. */
export function CheckoutHeader({ isPaid, isTestMode, onClose }: { isPaid: boolean; isTestMode: boolean; onClose: () => void }) {
  return (
    <header className="bg-white px-5 pt-4 pb-3 border-b border-border shrink-0 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <IconTile icon="shieldCheck" tone="filled" size="large" glow />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <AppText text={translate(isPaid ? 'payments.titlePaid' : 'payments.title')} size="subtitle" weight="extrabold" color="ink" headingLevel={3} />
              <div className="flex items-center gap-1 whitespace-nowrap"><Icon name="lock" size="tiny" color="cobalt" /><AppText text={translate(isTestMode ? 'payments.testMode' : 'payments.secure')} size="caption" weight="bold" color="cobalt" lineHeight={22} /></div>
            </div>
            <AppText text={translate('payments.protected')} color="inkMuted" lineHeight={17} />
          </div>
        </div>
        <IconButton variant="canvas" icon="close" iconSize="xlarge" accessibilityLabel={translate('common.close')} onPress={onClose} testId="payment-close-btn" />
      </div>
      <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
        {['bg-cobalt', 'bg-cobalt', isPaid ? 'bg-emerald' : 'bg-border'].map((color, i) => <div key={i} className={`h-1.5 rounded-full ${color}`} />)}
      </div>
    </header>
  );
}
