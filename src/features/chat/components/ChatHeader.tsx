import { AppText, Avatar, Badge, Icon, IconButton } from '@components/index';
import { translate } from '@helpers/translate';

interface ChatHeaderProps { name: string; role: string; avatar?: string; place: string; isLoading: boolean; onRefresh: () => void; onClose: () => void }

/** Who the chat is with, and where they meet. */
export function ChatHeader({ name, role, avatar, place, isLoading, onRefresh, onClose }: ChatHeaderProps) {
  return (
    <header className="p-4 dm-herohead text-white flex items-center justify-between shrink-0 shadow-md">
      <div className="flex items-center gap-3">
        <Avatar src={avatar} name={name} size="md" verified />
        <div>
          <div className="flex items-center gap-2"><AppText text={name} size="bodyLarge" weight="extrabold" color="white" headingLevel={3} /><Badge text={role} tone="glass" /></div>
          <div className="flex items-center gap-1 mt-0.5 max-w-[220px] overflow-hidden whitespace-nowrap"><Icon name="mapPin" size="tiny" color="mint" /><AppText text={place} size="caption" weight="regular" color="white" opacity={80} lineHeight={22} /></div>
        </div>
      </div>
      <div className="flex items-center gap-1">
        <IconButton variant="onColor" radius="medium" size={32} icon="refreshCw" iconSize="medium" iconSpins={isLoading} tooltip accessibilityLabel={translate('chat.refresh')} onPress={onRefresh} />
        <IconButton variant="onColor" radius="medium" size={36} icon="close" iconSize="xlarge" accessibilityLabel={translate('common.close')} onPress={onClose} />
      </div>
    </header>
  );
}
