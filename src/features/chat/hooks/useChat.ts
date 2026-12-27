import { useEffect, useRef } from 'react';
import { useBookingChat, type BookingChatProps } from '@core/client/useBookingChat';
import { useApp } from '@core/store/AppContext';
import { getNativeLocation } from '@platform/nativeBridge';

const listen = (onNews: (bookingId?: string) => void) => {
  const hear = (event: Event) => onNews((event as CustomEvent<{ bookingId?: string }>).detail?.bookingId);
  window.addEventListener('drivemate:chat-notification', hear);
  return () => window.removeEventListener('drivemate:chat-notification', hear);
};
/** How far from the end still counts as being at the end. */
const NEAR_END_PX = 40;

/** The chat of a booking in the browser. It moves to a new message, and otherwise stays where the reader is. */
export function useChat(props: BookingChatProps) {
  const { isRtl, instructorProfile } = useApp();
  const chat = useBookingChat(props, { isRtl, car: instructorProfile.vehicleModel, locate: getNativeLocation, listen });
  const listRef = useRef<HTMLDivElement>(null), isAtEnd = useRef(true), lastSeen = useRef<string>(undefined);
  const lastId = chat.messages.at(-1)?.id;
  // Every time the window opens, it starts at the end.
  useEffect(() => { isAtEnd.current = true; }, [props.isOpen]);
  // A message can grow after it was sent, so the end is looked for after every answer.
  useEffect(() => {
    const list = listRef.current;
    if (list && (isAtEnd.current || lastId !== lastSeen.current)) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
    lastSeen.current = lastId;
  }, [chat.lastAnswer]);
  const onScroll = () => { const list = listRef.current; if (list) isAtEnd.current = list.scrollHeight - list.clientHeight - list.scrollTop < NEAR_END_PX; };
  return { ...chat, isRtl, listRef, onScroll };
}
