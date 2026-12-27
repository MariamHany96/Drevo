import type { FormEvent } from 'react';
import type { BookingChatProps } from '@core/client/useBookingChat';
import { AppText, EmptyState, ErrorState, IconButton, Loader, SuccessStrip, TextInput } from '@components/index';
import { translate } from '@helpers/translate';
import { ChatHeader } from './components/ChatHeader';
import { MessageBubble } from './components/MessageBubble';
import { PlacesBar } from './components/PlacesBar';
import { QuickAnswers } from './components/QuickAnswers';
import { useChat } from './hooks/useChat';

/** The chat about one booking, in a window. */
export function BookingMeetingPointChatModal(props: BookingChatProps) {
  const chat = useChat(props);
  if (!props.isOpen) return null;
  const submit = (event: FormEvent) => { event.preventDefault(); chat.sendDraft(); };

  return (
    <div dir={chat.isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-ink/70 backdrop-blur-xs">
      <div role="dialog" aria-modal="true" aria-label={translate('chat.title', { name: chat.partner })} className="relative w-full max-w-lg bg-white rounded-card-lg shadow-2xl flex flex-col h-[640px] max-h-[90vh] overflow-hidden border border-border dm-animate-in">
        <ChatHeader name={chat.partner} role={chat.partnerRole} avatar={props.partnerAvatar} place={props.pickupLocation} isRefreshing={chat.isLoading && chat.messages.length > 0} onRefresh={chat.refresh} onClose={props.onClose} />
        {chat.justSent && <SuccessStrip text={translate('chat.sent')} testId="chat-notification-sent-badge" />}
        <PlacesBar chat={chat} />

        <div role="log" ref={chat.listRef} onScroll={chat.onScroll} className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface-muted/65">
          {chat.messages.length > 0 ? chat.messages.map((message) => <MessageBubble key={message.id} message={message} />)
            : chat.isLoading ? <div className="flex flex-col items-center justify-center h-full gap-2"><Loader size="medium" color="cobalt" /><AppText text={translate('chat.loading')} weight="regular" color="inkMuted" /></div>
            : <EmptyState look="plain" icon="car" title={translate('chat.emptyTitle')} description={translate('chat.emptyText')} />}
          {/* Room under the last message. */}
          <div />
        </div>

        <QuickAnswers answers={chat.quickAnswers} />
        {chat.sendError && <div className="px-3 pt-3 bg-white border-t border-border shrink-0"><ErrorState look="compact" message={chat.sendError} /></div>}
        <form onSubmit={submit} className={`p-3 bg-white flex items-center gap-2 shrink-0 ${chat.sendError ? '' : 'border-t border-border'}`}>
          <div className="flex-1"><TextInput look="chat" value={chat.draft} onChange={chat.setDraft} placeholder={translate('chat.placeholder')} testId="chat-message-input" /></div>
          <IconButton submits variant="primary" icon="send" iconSize="medium" iconTurns radius="tile" disabled={!chat.canSend} accessibilityLabel={translate('chat.send')} testId="chat-send-btn" />
        </form>
      </div>
    </div>
  );
}
