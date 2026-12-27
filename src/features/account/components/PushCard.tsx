import { AppText, Button, Icon } from '@components/index';
import { translate } from '@helpers/translate';
import type { AccountSheet } from '../hooks/useAccountSheet';

/** Notifications of this browser: on or off, and a test. */
export function PushCard({ push }: { push: AccountSheet['push'] }) {
  return (
    <div className="p-4 rounded-card bg-cobalt-soft border border-cobalt-border space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5"><Icon name="bellRing" size="small" color="cobalt" /><AppText text={translate('account.push')} weight="extrabold" color="ink" /></span>
        <span className={`px-2.5 py-0.5 rounded-full ${push.isAllowed ? 'bg-emerald-soft-alt' : 'bg-white border border-border'}`}><AppText text={push.status} size="micro" weight="bold" color={push.isAllowed ? 'emeraldBright' : 'inkMuted'} lineHeight={22} /></span>
      </div>
      <AppText text={translate('account.pushText')} size="caption" weight="regular" color="inkSecondary" lineHeight={17.875} />
      <div className="flex items-center gap-2 flex-wrap">
        <Button look="raised" size="xsmall" text={translate('account.pushEnable')} loading={push.busy === 'enable'} disabled={push.busy === 'test'} onPress={push.enable} />
        <Button look="raised" size="xsmall" variant="outline" text={translate('account.pushTest')} startIcon="send" iconSize="tiny" loading={push.busy === 'test'} disabled={push.busy === 'enable'} onPress={push.sendTest} />
      </div>
      {push.message && <div role="status"><AppText text={push.message} size="caption" weight="semibold" color="cobalt" lineHeight={22} /></div>}
    </div>
  );
}
