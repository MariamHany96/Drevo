import { AppText, Button, EmptyState, IconButton, Link, Switch } from '@components/index';
import { translate } from '@helpers/translate';
import { NotificationCard } from './components/NotificationCard';
import { useNotifications, type NotificationsRole } from './hooks/useNotifications';

interface NotificationsProps { isOpen: boolean; onClose: () => void; roleFilter?: NotificationsRole; onOpenCoachOrSession?: () => void }

/** The notifications of a student or a coach, over the whole page. */
export function DrevoNotificationsOverlay({ isOpen, onClose, roleFilter = 'student', onOpenCoachOrSession }: NotificationsProps) {
  const { items, hasUnread, isPushOn, pushText, togglePush, markAllRead, clearAll, openItem } = useNotifications(roleFilter, onOpenCoachOrSession);
  if (!isOpen) return null;

  return (
    <div data-testid="drevo-notifications-screen" role="dialog" aria-modal="true" aria-label={translate('notifications.title')} className="fixed inset-0 z-50 bg-canvas flex flex-col yd-push">
      <header className="px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center gap-3 shrink-0 max-w-lg mx-auto w-full">
        <IconButton icon="arrowBack" iconSize="xlarge" variant="bordered" accessibilityLabel={translate('common.back')} onPress={onClose} testId="notifications-back-btn" />
        <div className="flex-1 min-w-0"><AppText text={translate('notifications.title')} size="titleLarge" weight="extrabold" color="ink" numberOfLines={1} headingLevel={1} /></div>
        {hasUnread && <span className="shrink-0 whitespace-nowrap"><Link text={translate('notifications.markAll')} startIcon="checkCheck" iconSize="medium" paddingX={8} paddingY={14} onPress={markAllRead} testId="notifications-mark-all-read-btn" /></span>}
        <span className="hidden sm:flex"><IconButton icon="close" iconSize="medium" iconColor="inkMuted" variant="bordered" accessibilityLabel={translate('notifications.close')} onPress={onClose} /></span>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-8 max-w-lg mx-auto w-full flex flex-col gap-3">
        <div className="bg-white border border-border rounded-card px-4 py-3 flex items-center gap-3.5 shrink-0">
          <div className="flex-1 min-w-0">
            <AppText text={translate('notifications.push')} size="bodyXLarge" weight="bold" color="ink" />
            <AppText text={pushText} size="label" color="inkMuted" />
          </div>
          <Switch size="large" label={translate('notifications.pushLabel')} value={isPushOn} onChange={togglePush} testId="notifications-push-switch" />
        </div>

        {items.length === 0 ? <EmptyState look="page" icon="bell" title={translate('notifications.emptyTitle')} description={translate('notifications.emptyText')} /> : (
          <div className="flex flex-col gap-2.5">
            {items.map((item) => <NotificationCard key={item.id} item={item} onPress={() => openItem(item.id, item.isRead)} />)}
            <Button variant="clear" size="xsmall" height={44} fullWidth text={translate('notifications.clearAll')} startIcon="trash2" onPress={clearAll} testId="notifications-clear-all-btn" />
          </div>
        )}
      </div>
    </div>
  );
}
