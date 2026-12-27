import { useEffect, useRef } from 'react';
import { useBookingChat, type BookingChatProps } from '@core/client/useBookingChat';
import { useApp } from '@core/store/AppContext';
import { getNativeLocation } from '@platform/nativeBridge';

const listen = (onNews: (bookingId?: string) => void) => {
  const hear = (event: Event) => onNews((event as CustomEvent<{ bookingId?: string }>).detail?.bookingId);
  window.addEventListener('drivemate:chat-notification', hear);
  return () => window.removeEventListener('drivemate:chat-notification', hear);
};
/** The chat of a booking in the browser. It keeps the last message in view. */
export function useChat(props: BookingChatProps) {
  const { isRtl } = useApp();
  const chat = useBookingChat(props, { isRtl, locate: getNativeLocation, listen });
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat.lastAnswer]);
  return { ...chat, isRtl, endRef };
}
