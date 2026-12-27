import { AppText, Icon } from '@components/index';
import { translate } from '@helpers/translate';
import type { NotificationItem } from '../hooks/useNotifications';

export function NotificationCard({ item, onPress }: { item: NotificationItem; onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className={`w-full text-start rounded-card border p-4 flex items-start gap-3 transition-colors cursor-pointer yd-press ${item.isRead ? 'bg-white border-border' : 'bg-unread border-cobalt-border'}`}>
      <span className={`w-10 h-10 rounded-button flex items-center justify-center shrink-0 ${item.isRead ? 'bg-surface-muted' : 'bg-cobalt-soft'}`}><Icon name="bell" size="large" color={item.isRead ? 'inkMuted' : 'cobalt'} /></span>
      <span className="flex-1 min-w-0 flex flex-col gap-1">
        <span className="flex items-center justify-between gap-2">
          <span className="min-w-0"><AppText text={item.title} size="bodyXLarge" weight="bold" color="ink" numberOfLines={1} /></span>
          {!item.isRead && <span role="img" aria-label={translate('notifications.unread')} className="w-2.5 h-2.5 rounded-full bg-cobalt shrink-0" />}
        </span>
        <AppText text={item.text} size="label" weight="regular" color="inkSecondary" lineHeight={17.875} />
        <AppText text={item.when} size="caption" weight="regular" color="inkMuted" lineHeight={22} direction="ltr" mono />
      </span>
    </button>
  );
}
