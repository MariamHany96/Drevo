import { View } from 'react-native';
import { BottomSheet, Button, EmptyState } from '../../components';
import { translate } from '../../helpers/translate';
import { NotificationCard } from './components/NotificationCard';
import { useNotifications, type NotificationsRole } from './hooks/useNotifications';

/** The notifications of a student or a coach. */
export function NotificationsSheet({ isOpen, onClose, role }: { isOpen: boolean; onClose: () => void; role?: NotificationsRole }) {
  const { items, unread, markAllRead, markRead } = useNotifications(role);
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={translate('notifications.titleMobile')} subtitle={unread > 0 ? translate('notifications.unreadCount', { number: unread }) : translate('notifications.noneUnread')}
      headerEnd={unread > 0 ? <Button look="raised" size="xsmall" variant="secondary" text={translate('notifications.markAllShort')} onPress={markAllRead} /> : undefined}>
      {items.length === 0 ? <EmptyState look="page" icon="bell" title={translate('notifications.emptyTitleMobile')} description={translate('notifications.emptyTextMobile')} /> : (
        <View style={{ gap: 10 }}>{items.map((item) => <NotificationCard key={item.id} item={item} onPress={() => markRead(item.id)} />)}</View>
      )}
    </BottomSheet>
  );
}
