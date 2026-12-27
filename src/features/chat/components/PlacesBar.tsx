import type { BookingChat } from '@core/client/useBookingChat';
import { AppText, Button, Chip, ErrorState, Icon } from '@components/index';
import { translate } from '@helpers/translate';

/** Sends a well-known place, or where the person is now. */
export function PlacesBar({ chat }: { chat: BookingChat }) {
  return (
    <div className="px-3 py-2 bg-canvas border-b border-border shrink-0">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-1 uppercase [&>svg]:shrink"><Icon name="building2" size="tiny" color="cobalt" /><AppText text={translate('chat.places')} size="micro" weight="bold" color="inkMuted" tracking="wide" lineHeight={22} /></div>
        <Button variant="soft" size="xsmall" height={36} paddingX={10} radius="badge" textWeight="semibold" startIcon="navigation" iconSpins={chat.isLocating} disabled={chat.isLocating} disabledOpacity={60} text={translate(chat.isLocating ? 'chat.locating' : 'chat.shareGps')} onPress={chat.sendOwnPlace} />
      </div>
      {chat.isGpsRefused && <div className="mb-1.5"><ErrorState look="compact" message={translate('chat.gpsRefused')} /></div>}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -my-1">
        {chat.places.map((place) => <Chip key={place.name} look="suggestion" size="medium" icon="mapPin" iconColor="crimson" text={place.name} onPress={place.send} />)}
      </div>
    </div>
  );
}
