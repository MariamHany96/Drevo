import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, EmptyState, ErrorState, IconButton, Loader, SuccessStrip, TextInput } from '../../components';
import type { BookingChatProps } from '../../core/client/useBookingChat';
import { colors, radius } from '../../core/utils/designTokens';
import { seeThrough } from '../../helpers/seeThrough';
import { translate } from '../../helpers/translate';
import { useDirection } from '../../hooks/useDirection';
import { DREVO_SHADOWS } from '../../theme/drevoTheme';
import { ChatHeader } from './components/ChatHeader';
import { MessageBubble } from './components/MessageBubble';
import { PlacesBar } from './components/PlacesBar';
import { QuickAnswers } from './components/QuickAnswers';
import { useChat } from './hooks/useChat';

/** The chat about one booking, in a window. */
export function BookingMeetingPointChatModal(props: BookingChatProps) {
  const chat = useChat(props), { row } = useDirection();
  if (!props.isOpen) return null;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={props.onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel={translate('common.close')} style={StyleSheet.absoluteFill} onPress={props.onClose} />
        <View accessibilityViewIsModal style={styles.card}>
          <ChatHeader name={chat.partner} role={chat.partnerRole} avatar={props.partnerAvatar} place={props.pickupLocation} onRefresh={chat.refresh} onClose={props.onClose} />
          {chat.justSent ? <SuccessStrip text={translate('chat.sent')} /> : null}
          <PlacesBar chat={chat} />

          <ScrollView ref={chat.scrollRef} style={styles.messages} contentContainerStyle={styles.messagesInside} showsVerticalScrollIndicator={false}>
            {chat.messages.length > 0 ? chat.messages.map((message) => <MessageBubble key={message.id} message={message} />)
              : chat.isLoading ? <View style={styles.loading}><Loader /><AppText text={translate('chat.loading')} size="caption" weight="regular" color="inkMuted" align="center" lineHeight={17} /></View>
              : <EmptyState look="plain" icon="car" title={translate('chat.emptyTitle')} description={translate('chat.emptyText')} />}
          </ScrollView>

          <QuickAnswers answers={chat.quickAnswers} />
          {chat.sendError ? <View style={styles.notSent}><ErrorState look="compact" message={chat.sendError} /></View> : null}
          <View style={[row, styles.writing, { borderTopColor: chat.sendError ? colors.surface : colors.border }]}>
            <View style={{ flex: 1 }}><TextInput look="chat" value={chat.draft} onChange={chat.setDraft} onSubmit={chat.sendDraft} placeholder={translate('chat.placeholder')} /></View>
            <IconButton variant="primary" icon="send" iconSize="medium" iconTurns radius="tile" disabled={!chat.canSend} accessibilityLabel={translate('chat.send')} onPress={chat.sendDraft} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 12, backgroundColor: seeThrough('ink', 70) },
  card: { height: '86%', maxHeight: 680, backgroundColor: colors.surface, borderRadius: radius.cardLg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, ...DREVO_SHADOWS.card },
  messages: { flex: 1, backgroundColor: colors.surfaceMuted },
  messagesInside: { padding: 16, gap: 12, flexGrow: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 },
  writing: { padding: 12, paddingBottom: Platform.OS === 'ios' ? 20 : 12, backgroundColor: colors.surface, borderTopWidth: 1, alignItems: 'center', gap: 8 },
  notSent: { paddingHorizontal: 12, paddingTop: 12, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
});
