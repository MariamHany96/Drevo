import { useEffect, useState } from 'react';
import { ApiService } from '../api/apiService';
import { CHAT_PLACES, CHAT_QUICK_ANSWERS } from '../data/chatPresets';
import { translate } from '../utils/translate';

export type ChatRole = 'student' | 'instructor' | 'center_driver' | 'center_manager';
type MessageType = 'text' | 'landmark_pickup' | 'arrival_notice' | 'gps_pin';
interface Message { id: string; senderRole: ChatRole | 'system'; senderName: string; messageText: string; messageType: MessageType; meetingPointName?: string; lat?: number; lng?: number; createdAt: string }

export interface BookingChatProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  currentRole: ChatRole;
  currentUserName: string;
  partnerName: string;
  partnerAvatar?: string;
  pickupLocation: string;
  recipientRole?: ChatRole;
  recipientId?: string;
  requestId?: string;
  driverId?: string;
  centerId?: string;
  studentId?: string;
}
/** What differs between the two apps. */
interface Device {
  isRtl: boolean;
  locate: () => Promise<{ lat: number; lng: number }>;
  onSent?: () => void;
  /** Calls back when a message arrives, and returns a function that stops it. */
  listen?: (onNews: (bookingId?: string) => void) => () => void;
}
const REFRESH_MS = 3000, SENT_NOTE_MS = 3000;
const isCoach = (role: string) => role === 'instructor' || role === 'center_driver';
const withoutRepeats = (list: Message[]) => {
  const seen = new Set<string>();
  return list.filter((m) => { if (!m?.id || seen.has(m.id)) return false; seen.add(m.id); return true; });
};

/** The chat between a student and a coach or centre about one booking. It asks for new messages every few seconds while it is open. */
export function useBookingChat(props: BookingChatProps, { isRtl, locate, onSent, listen }: Device) {
  const { isOpen, bookingId, currentRole, currentUserName, partnerName, pickupLocation, recipientRole, recipientId, requestId, driverId, centerId, studentId } = props;
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isGpsRefused, setIsGpsRefused] = useState(false);
  const [justSent, setJustSent] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const refresh = async () => {
    if (!bookingId) return;
    const list = await ApiService.getBookingMessages(bookingId);
    if (Array.isArray(list)) setMessages(withoutRepeats(list));
  };
  useEffect(() => {
    if (!isOpen || !bookingId) return;
    setSendError(null);
    setIsLoading(true);
    void refresh().finally(() => setIsLoading(false));
    const stop = listen?.((about) => { if (!about || about === bookingId) void refresh(); });
    const timer = setInterval(refresh, REFRESH_MS);
    return () => { stop?.(); clearInterval(timer); };
  }, [isOpen, bookingId]);

  const send = async (typed: string, messageType: MessageType = 'text', place?: { name: string; lat: number; lng: number }) => {
    const text = typed.trim();
    if (!text && !place?.name) return;
    setIsSending(true);
    setSendError(null);
    const sent = await ApiService.sendBookingMessage(bookingId, {
      senderRole: currentRole, senderName: currentUserName, messageText: text || place?.name || '', messageType, meetingPointName: place?.name, lat: place?.lat, lng: place?.lng,
      recipientRole, recipientId, requestId, driverId, centerId, studentId,
    });
    // A refusal is an answer too: only a saved message has an id.
    if (sent?.id) {
      onSent?.();
      setMessages((list) => withoutRepeats([...list, sent]));
      setDraft('');
      setJustSent(true);
      setTimeout(() => setJustSent(false), SENT_NOTE_MS);
    } else {
      setJustSent(false);
      setSendError(translate('chat.notSent', { reason: (isRtl ? sent?.errorAr : sent?.error) || translate('chat.tryAgain') }));
    }
    setIsSending(false);
  };
  const sendOwnPlace = async () => {
    setIsLocating(true);
    setIsGpsRefused(false);
    try {
      const { lat, lng } = await locate();
      if (currentRole === 'student' && bookingId) await ApiService.shareSessionLiveLocation(bookingId, { lat, lng, sharingEnabled: true, studentId, studentName: currentUserName, pickupLocation });
      await send(translate('chat.pinMessage', { lat: lat.toFixed(4), lng: lng.toFixed(4) }), 'gps_pin', { name: pickupLocation, lat, lng });
    } catch {
      setIsGpsRefused(true);
    } finally {
      setIsLocating(false);
    }
  };

  // A student sees the centre's coordinator, not the name of the person.
  const isWithCenter = currentRole === 'student' && recipientRole === 'center_manager';
  return {
    partner: isWithCenter ? translate('chat.coordinator') : partnerName,
    partnerRole: translate(currentRole !== 'student' ? 'chat.roleLearner' : isWithCenter ? 'chat.roleCoordinator' : 'chat.roleCoach'),
    messages: messages.map((m) => ({
      id: m.id, text: m.messageText,
      isMine: m.senderRole === currentRole || (isCoach(currentRole) && isCoach(m.senderRole)),
      sender: currentRole === 'student' && m.senderRole === 'center_manager' ? translate('chat.coordinator') : m.senderName,
      time: m.createdAt ? m.createdAt.slice(11, 16) : '',
      place: m.messageType === 'landmark_pickup' ? m.meetingPointName || m.messageText : null,
      pin: m.messageType === 'gps_pin' && typeof m.lat === 'number' && typeof m.lng === 'number'
        ? { lat: m.lat.toFixed(5), lng: m.lng.toFixed(5), url: `https://www.openstreetmap.org/?mlat=${m.lat}&mlon=${m.lng}#map=17/${m.lat}/${m.lng}` } : null,
    })),
    /** Changes with every answer of the server, also when nothing is new. */
    lastAnswer: messages,
    draft, setDraft, isLoading, isLocating, isGpsRefused, justSent, sendError,
    canSend: Boolean(draft.trim()) && !isSending,
    refresh: () => void refresh(),
    sendDraft: () => void send(draft),
    sendOwnPlace: () => void sendOwnPlace(),
    places: CHAT_PLACES.map((p) => {
      const name = isRtl ? p.nameAr : p.nameEn;
      return { name, send: () => void send(translate('chat.placeMessage', { place: name }), 'landmark_pickup', { name, lat: p.lat, lng: p.lng }) };
    }),
    quickAnswers: CHAT_QUICK_ANSWERS.map(({ text, type }) => ({ text: translate(text), send: () => void send(translate(text), type) })),
  };
}
export type BookingChat = ReturnType<typeof useBookingChat>;
export type ChatMessage = BookingChat['messages'][number];
