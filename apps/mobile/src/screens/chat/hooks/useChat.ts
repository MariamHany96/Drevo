import { useEffect, useRef, type ComponentRef } from 'react';
import type { ScrollView } from 'react-native';
import { useApp } from '../../../context/MobileAppContext';
import { useBookingChat, type BookingChatProps } from '../../../core/client/useBookingChat';
import { getNativeLocation, triggerHaptic } from '../../../services/nativeBridge';

/** The chat of a booking on the phone. It moves to the last message when there is a new one. */
export function useChat(props: BookingChatProps) {
  const { isRtl, instructorProfile } = useApp();
  const chat = useBookingChat(props, { isRtl, car: instructorProfile.vehicleModel, locate: getNativeLocation, onSent: () => triggerHaptic('light') });
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null), count = chat.messages.length;
  useEffect(() => {
    if (count > 0) setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
  }, [count]);
  return { ...chat, scrollRef };
}
