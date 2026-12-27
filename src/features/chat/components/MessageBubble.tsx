import type { ChatMessage } from '@core/client/useBookingChat';
import { AppText, Icon, Link } from '@components/index';
import { translate } from '@helpers/translate';

/** The usual height of small words, a hair lower: with more, the messages further down move by a pixel. */
const LINE = 14.66;

/** One message: blue and on the far side when it is the reader's own. */
export function MessageBubble({ message: { isMine, sender, time, text, isRead, place, pin } }: { message: ChatMessage }) {
  return (
    <div className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
      <div className={`max-w-[85%] rounded-tile p-3 shadow-2xs space-y-1 ${isMine ? 'bg-cobalt text-white rounded-ee-xs' : 'bg-white text-ink border border-border rounded-es-xs'}`}>
        <div className="flex items-center justify-between gap-2 opacity-80 border-b border-black/10 pb-1">
          <AppText text={sender} size="micro" weight="bold" />
          <AppText text={time} size="micro" weight="regular" direction="ltr" mono />
        </div>
        {place && (
          <div className={`p-2 rounded-medium flex items-center gap-1.5 ${isMine ? 'bg-white/15' : 'bg-emerald-soft-alt text-emerald-bright border border-emerald-bright/20'}`}>
            <Icon name="mapPin" size="small" color="crimson" /><AppText text={place} size="caption" lineHeight={LINE} weight="bold" />
          </div>
        )}
        {pin && (
          <div className={`p-2.5 rounded-medium space-y-1.5 ${isMine ? 'bg-white/15' : 'bg-cobalt-soft text-cobalt border border-cobalt-border'}`}>
            <div className="flex items-center gap-1.5"><Icon name="navigation" size="small" /><AppText text={translate('chat.pin')} size="caption" lineHeight={LINE} weight="bold" /></div>
            <div className="opacity-95"><AppText text={<>{pin.lat}, {pin.lng}</>} size="caption" lineHeight={LINE} weight="semibold" direction="ltr" mono /></div>
            <div className="flex"><Link url={pin.url} text={translate('chat.openMap')} size="caption" lineHeight={LINE} color={isMine ? 'white' : 'cobalt'} underline /></div>
          </div>
        )}
        <div className="break-words"><AppText text={text} weight="regular" lineHeight={19.5} /></div>
        {isMine && <div className="flex justify-end pt-0.5 opacity-70"><Icon name={isRead ? 'checkCheck' : 'check'} size="tiny" color="mint" label={translate(isRead ? 'chat.read' : 'chat.delivered')} /></div>}
      </div>
    </div>
  );
}
