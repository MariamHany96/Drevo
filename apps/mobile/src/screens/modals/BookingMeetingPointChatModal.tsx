import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Building2,
  Car,
  CheckCheck,
  MapPin,
  Navigation,
  RefreshCw,
  Send,
  Sparkles,
  X,
} from 'lucide-react-native';
import { ApiService } from '../../core/api/apiService';
import { getNativeLocation, openExternalUrl, triggerHaptic } from '../../services/nativeBridge';
import { Avatar } from '../../components/Avatar';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface BookingMeetingPointChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingId: string;
  currentRole: 'student' | 'instructor' | 'center_driver' | 'center_manager';
  currentUserName: string;
  partnerName: string;
  partnerAvatar?: string;
  pickupLocation: string;
  recipientRole?: 'student' | 'instructor' | 'center_driver' | 'center_manager';
  recipientId?: string;
  requestId?: string;
  driverId?: string;
  centerId?: string;
  studentId?: string;
  isRtl?: boolean;
}

interface MessageItem {
  id: string;
  bookingId: string;
  senderRole: 'student' | 'instructor' | 'center_driver' | 'center_manager' | 'system';
  senderName: string;
  messageText: string;
  messageType: 'text' | 'landmark_pickup' | 'arrival_notice' | 'gps_pin';
  meetingPointName?: string;
  lat?: number;
  lng?: number;
  status: 'sent' | 'delivered' | 'read';
  createdAt: string;
}

const CAIRO_LANDMARK_PRESETS = [
  {
    nameAr: 'فندق دوسيت ثري دي - بوابة ٢',
    nameEn: 'Dusit Thani Hotel - Gate 2',
    lat: 30.0195,
    lng: 31.4285,
  },
  {
    nameAr: 'سيتي ستارز - بوابة ٤ (عمر بن الخطاب)',
    nameEn: 'City Stars - Gate 4',
    lat: 30.0732,
    lng: 31.3458,
  },
  {
    nameAr: 'محطة مترو الأهرام - الكوربة',
    nameEn: 'Al-Ahram Metro Station - Korba',
    lat: 30.0911,
    lng: 31.3262,
  },
  {
    nameAr: 'مول العرب - بوابة ٣ (محور ٢٦ يوليو)',
    nameEn: 'Mall of Arabia - Gate 3',
    lat: 30.0074,
    lng: 30.9734,
  },
  {
    nameAr: 'شارع التسعين أمام كازيون ماركت',
    nameEn: '90th St in front of Kazyon',
    lat: 30.0245,
    lng: 31.439,
  },
];

const QUICK_EGYPTIAN_TEMPLATES = [
  {
    textAr: 'وصلت عند نقطة اللقاء ومشغل الانتظار',
    textEn: 'Arrived at meeting point with hazards on',
  },
  {
    textAr: 'أنا في الطريق وهكون عندك خلال ٥ دقائق',
    textEn: 'On my way, arriving in 5 minutes',
  },
  {
    textAr: 'السيارة نيسان صني فضي رقم (أ ب ج ٤٩٢١)',
    textEn: 'Silver Nissan Sunny plate (A B G 4921)',
  },
  {
    textAr: 'أنا واقف أمام البوابة لابس تيشرت كحلي',
    textEn: 'Waiting at the gate wearing navy t-shirt',
  },
];

export const BookingMeetingPointChatModal: React.FC<BookingMeetingPointChatModalProps> = ({
  isOpen,
  onClose,
  bookingId,
  currentRole,
  currentUserName,
  partnerName,
  partnerAvatar,
  pickupLocation,
  recipientRole,
  recipientId,
  requestId,
  driverId,
  centerId,
  studentId,
  isRtl = true,
}) => {
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sharingGps, setSharingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [notifyFeedback, setNotifyFeedback] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const dedupeMessages = (list: MessageItem[]) => {
    const seen = new Set<string>();
    const out: MessageItem[] = [];
    for (const m of list) {
      if (!m?.id || seen.has(m.id)) continue;
      seen.add(m.id);
      out.push(m);
    }
    return out;
  };

  const fetchMessages = async () => {
    if (!bookingId) return;
    try {
      const data = await ApiService.getBookingMessages(bookingId);
      if (data && Array.isArray(data)) {
        setMessages(dedupeMessages(data as MessageItem[]));
      }
    } catch {
      // ignore transient chat fetch error
    }
  };

  useEffect(() => {
    if (isOpen && bookingId) {
      setLoading(true);
      fetchMessages().finally(() => setLoading(false));
      const interval = setInterval(fetchMessages, 3000);
      return () => clearInterval(interval);
    }
  }, [isOpen, bookingId]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  if (!isOpen) return null;

  const isDriverSideRole = (r: string) => r === 'instructor' || r === 'center_driver';
  const isSenderMe = (msgRole: MessageItem['senderRole']) => {
    if (msgRole === currentRole) return true;
    if (isDriverSideRole(currentRole) && isDriverSideRole(msgRole)) return true;
    return false;
  };

  const handleSendMessage = async (
    textToSend: string,
    type: 'text' | 'landmark_pickup' | 'arrival_notice' | 'gps_pin' = 'text',
    landmarkName?: string,
    lat?: number,
    lng?: number
  ) => {
    const trimmed = textToSend.trim();
    if (!trimmed && !landmarkName) return;

    setSending(true);
    try {
      const sent = await ApiService.sendBookingMessage(bookingId, {
        senderRole: currentRole,
        senderName: currentUserName,
        messageText: trimmed || landmarkName || '',
        messageType: type,
        meetingPointName: landmarkName,
        lat,
        lng,
        recipientRole,
        recipientId,
        requestId,
        driverId,
        centerId,
        studentId,
      });

      if (sent) {
        triggerHaptic('light');
        setMessages((prev) => dedupeMessages([...prev, sent as MessageItem]));
        setInputText('');
        setNotifyFeedback(true);
        setTimeout(() => setNotifyFeedback(false), 3000);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSendPresetLandmark = (preset: (typeof CAIRO_LANDMARK_PRESETS)[0]) => {
    const text = isRtl
      ? `تم تحديد نقطة اللقاء: ${preset.nameAr}`
      : `Meeting point selected: ${preset.nameEn}`;
    handleSendMessage(
      text,
      'landmark_pickup',
      isRtl ? preset.nameAr : preset.nameEn,
      preset.lat,
      preset.lng
    );
  };

  const handleSendGpsPin = async () => {
    setSharingGps(true);
    setGpsError(null);
    try {
      const coords = await getNativeLocation();
      const text = isRtl
        ? `أرسلت إحداثيات موقعي المباشر (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
        : `Shared live GPS coordinates (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`;

      if (currentRole === 'student' && bookingId) {
        await ApiService.shareSessionLiveLocation(bookingId, {
          lat: coords.lat,
          lng: coords.lng,
          sharingEnabled: true,
          studentId,
          studentName: currentUserName,
          pickupLocation,
        });
      }

      await handleSendMessage(text, 'gps_pin', pickupLocation, coords.lat, coords.lng);
    } catch {
      setGpsError(
        isRtl
          ? 'يرجى السماح بالوصول إلى الموقع الجغرافي لإرسال إحداثياتك الحية.'
          : 'Please grant device GPS location permission to share your live coordinates.'
      );
    } finally {
      setSharingGps(false);
    }
  };

  const partnerRoleBadge = (() => {
    if (currentRole === 'student') {
      if (recipientRole === 'center_manager') {
        return isRtl ? 'منسق الحجز والتدريب' : 'Booking Coordinator';
      }
      return isRtl ? 'مدرب معتمد' : 'Certified Coach';
    }
    return isRtl ? 'متدرب' : 'Learner';
  })();

  const displayedHeaderPartnerName =
    currentRole === 'student' && recipientRole === 'center_manager'
      ? isRtl
        ? 'منسق التدريب'
        : 'Booking Coordinator'
      : partnerName;

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          {/* Cobalt Header */}
          <View style={[styles.header, rtlRow(isRtl)]}>
            <View style={[styles.headerLeft, rtlRow(isRtl)]}>
              <Avatar src={partnerAvatar} name={displayedHeaderPartnerName} size="md" verified />
              <View style={styles.headerMeta}>
                <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
                  <Text style={[styles.partnerTitle, rtlText(isRtl)]} numberOfLines={1}>
                    {displayedHeaderPartnerName}
                  </Text>
                  <View style={styles.rolePill}>
                    <Text style={styles.rolePillText}>{partnerRoleBadge}</Text>
                  </View>
                </View>
                <View style={[styles.pickupRow, rtlRow(isRtl)]}>
                  <MapPin size={12} color="#6EE7B7" />
                  <Text style={[styles.pickupText, rtlText(isRtl)]} numberOfLines={1}>
                    {pickupLocation}
                  </Text>
                </View>
              </View>
            </View>

            <View style={[styles.headerActions, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={fetchMessages}
                style={styles.headerIconBtn}
              >
                <RefreshCw size={16} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={onClose}
                style={styles.headerIconBtn}
              >
                <X size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>

          {notifyFeedback ? (
            <View style={[styles.notifyBar, rtlRow(isRtl)]}>
              <Sparkles size={14} color={DREVO_COLORS.emeraldBright} />
              <Text style={styles.notifyBarText}>
                {isRtl
                  ? 'تم إرسال الرسالة وإشعار الطرف الآخر فوراً ✓'
                  : 'Delivered with instant notification ✓'}
              </Text>
            </View>
          ) : null}

          {/* Quick Landmarks & Live GPS Bar */}
          <View style={styles.landmarksBar}>
            <View style={[styles.landmarksHeader, rtlRow(isRtl)]}>
              <View style={[styles.landmarksLabelRow, rtlRow(isRtl)]}>
                <Building2 size={12} color={DREVO_COLORS.cobalt} />
                <Text style={[styles.landmarksLabel, rtlText(isRtl)]}>
                  {isRtl ? 'نقاط التقاء ومعالم شهيرة بالقاهرة:' : 'Popular Cairo Landmarks:'}
                </Text>
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                disabled={sharingGps}
                onPress={handleSendGpsPin}
                style={[styles.gpsShareBtn, rtlRow(isRtl), sharingGps && { opacity: 0.6 }]}
              >
                <Navigation size={13} color={DREVO_COLORS.cobalt} />
                <Text style={styles.gpsShareText}>
                  {sharingGps
                    ? isRtl
                      ? 'جاري تحديد الموقع...'
                      : 'Locating...'
                    : isRtl
                    ? 'إرسال اللوكيشن المباشر'
                    : 'Share Live GPS'}
                </Text>
              </TouchableOpacity>
            </View>

            {gpsError ? (
              <View style={styles.gpsErrorBox}>
                <Text style={[styles.gpsErrorText, rtlText(isRtl)]}>{gpsError}</Text>
              </View>
            ) : null}

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.chipsRow, rtlRow(isRtl)]}
            >
              {CAIRO_LANDMARK_PRESETS.map((preset, idx) => (
                <TouchableOpacity accessibilityRole="button"
                  key={idx}
                  activeOpacity={0.85}
                  onPress={() => handleSendPresetLandmark(preset)}
                  style={[styles.landmarkChip, rtlRow(isRtl)]}
                >
                  <MapPin size={12} color={DREVO_COLORS.crimson} />
                  <Text style={styles.landmarkChipText}>
                    {isRtl ? preset.nameAr : preset.nameEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Message Stream */}
          <ScrollView
            ref={scrollRef}
            style={styles.stream}
            contentContainerStyle={styles.streamContent}
            showsVerticalScrollIndicator={false}
          >
            {loading && messages.length === 0 ? (
              <View style={styles.emptyCenter}>
                <ActivityIndicator size="small" color={DREVO_COLORS.cobalt} />
                <Text style={styles.emptySub}>
                  {isRtl ? 'جاري تحميل محادثة نقطة اللقاء...' : 'Loading coordination chat...'}
                </Text>
              </View>
            ) : messages.length === 0 ? (
              <View style={styles.emptyCenter}>
                <Car size={38} color={DREVO_COLORS.borderStrong} />
                <Text style={styles.emptyTitle}>
                  {isRtl ? 'ابدأ التنسيق لتحديد نقطة اللقاء بدقة' : 'Coordinate your meeting point'}
                </Text>
                <Text style={styles.emptySub}>
                  {isRtl
                    ? 'شارك معالم الوصول لتسهيل العثور على السيارة وتفادي زحام الشارع.'
                    : 'Share landmarks or GPS to easily find the car and bypass traffic.'}
                </Text>
              </View>
            ) : (
              messages.map((msg) => {
                const isMe = isSenderMe(msg.senderRole);
                const safeSenderName =
                  currentRole === 'student' && msg.senderRole === 'center_manager'
                    ? isRtl
                      ? 'منسق التدريب'
                      : 'Booking Coordinator'
                    : msg.senderName;

                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubbleRow,
                      {
                        alignItems: isMe
                          ? isRtl
                            ? 'flex-start'
                            : 'flex-end'
                          : isRtl
                          ? 'flex-end'
                          : 'flex-start',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isMe ? styles.bubbleMe : styles.bubblePartner,
                      ]}
                    >
                      <View
                        style={[
                          styles.bubbleMeta,
                          rtlRow(isRtl),
                          {
                            borderBottomColor: isMe
                              ? 'rgba(255,255,255,0.16)'
                              : 'rgba(10,18,48,0.08)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.bubbleSender,
                            { color: isMe ? 'rgba(255,255,255,0.9)' : DREVO_COLORS.inkSecondary },
                          ]}
                        >
                          {safeSenderName}
                        </Text>
                        <Text
                          style={[
                            styles.bubbleTime,
                            styles.tabular,
                            { color: isMe ? 'rgba(255,255,255,0.8)' : DREVO_COLORS.inkMuted },
                          ]}
                        >
                          {msg.createdAt ? msg.createdAt.slice(11, 16) : ''}
                        </Text>
                      </View>

                      {msg.messageType === 'landmark_pickup' ? (
                        <View
                          style={[
                            styles.landmarkMsgBox,
                            rtlRow(isRtl),
                            isMe
                              ? { backgroundColor: 'rgba(255,255,255,0.16)' }
                              : {
                                  backgroundColor: DREVO_COLORS.emeraldSoftAlt,
                                  borderWidth: 1,
                                  borderColor: DREVO_COLORS.emeraldBorder,
                                },
                          ]}
                        >
                          <MapPin
                            size={14}
                            color={isMe ? '#FFFFFF' : DREVO_COLORS.crimson}
                          />
                          <Text
                            style={[
                              styles.landmarkMsgText,
                              { color: isMe ? '#FFFFFF' : DREVO_COLORS.emeraldBright },
                            ]}
                          >
                            {msg.meetingPointName || msg.messageText}
                          </Text>
                        </View>
                      ) : null}

                      {msg.messageType === 'gps_pin' &&
                      typeof msg.lat === 'number' &&
                      typeof msg.lng === 'number' ? (
                        <View
                          style={[
                            styles.gpsMsgBox,
                            isMe
                              ? { backgroundColor: 'rgba(255,255,255,0.16)' }
                              : {
                                  backgroundColor: DREVO_COLORS.cobaltSoft,
                                  borderWidth: 1,
                                  borderColor: DREVO_COLORS.cobaltBorder,
                                },
                          ]}
                        >
                          <View style={[styles.gpsMsgHeader, rtlRow(isRtl)]}>
                            <Navigation
                              size={13}
                              color={isMe ? '#FFFFFF' : DREVO_COLORS.cobalt}
                            />
                            <Text
                              style={[
                                styles.gpsMsgTitle,
                                { color: isMe ? '#FFFFFF' : DREVO_COLORS.cobalt },
                              ]}
                            >
                              {isRtl ? 'إحداثيات موقع حية' : 'Live GPS Location'}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.gpsMsgCoords,
                              styles.tabular,
                              { color: isMe ? '#FFFFFF' : DREVO_COLORS.cobalt },
                            ]}
                          >
                            {msg.lat.toFixed(5)}, {msg.lng.toFixed(5)}
                          </Text>
                          <TouchableOpacity accessibilityRole="button"
                            onPress={() =>
                              openExternalUrl(
                                `https://www.openstreetmap.org/?mlat=${msg.lat}&mlon=${msg.lng}#map=17/${msg.lat}/${msg.lng}`
                              )
                            }
                          >
                            <Text
                              style={[
                                styles.gpsOpenLink,
                                { color: isMe ? '#FFFFFF' : DREVO_COLORS.cobalt },
                              ]}
                            >
                              {isRtl ? 'فتح الموقع على الخريطة ←' : 'Open on Map →'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}

                      <Text
                        style={[
                          styles.bubbleBody,
                          rtlText(isRtl),
                          { color: isMe ? '#FFFFFF' : DREVO_COLORS.ink },
                        ]}
                      >
                        {msg.messageText}
                      </Text>

                      <View style={styles.checkRow}>
                        <CheckCheck size={12} color="#6EE7B7" />
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Quick Egyptian Templates */}
          <View style={styles.templatesBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[styles.templatesContent, rtlRow(isRtl)]}
            >
              <Text style={styles.templatesLabel}>{isRtl ? 'ردود سريعة:' : 'Quick:'}</Text>
              {QUICK_EGYPTIAN_TEMPLATES.map((tmpl, idx) => (
                <TouchableOpacity accessibilityRole="button"
                  key={idx}
                  activeOpacity={0.8}
                  onPress={() =>
                    handleSendMessage(
                      isRtl ? tmpl.textAr : tmpl.textEn,
                      idx === 0 || idx === 2 ? 'arrival_notice' : 'text'
                    )
                  }
                  style={styles.templateChip}
                >
                  <Text style={styles.templateChipText}>
                    {isRtl ? tmpl.textAr : tmpl.textEn}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Input Bar */}
          <View style={[styles.inputBar, rtlRow(isRtl)]}>
            <TextInput
              value={inputText}
              onChangeText={setInputText}
              placeholder={
                isRtl
                  ? 'اكتب رسالتك لتحديد نقطة اللقاء أو موقع الانتظار...'
                  : 'Type message to coordinate pickup point...'
              }
              placeholderTextColor="#6B7189"
              style={[styles.composerInput, rtlText(isRtl)]}
              returnKeyType="send"
              onSubmitEditing={() => handleSendMessage(inputText)}
            />
            <TouchableOpacity accessibilityRole="button"
              activeOpacity={0.85}
              disabled={!inputText.trim() || sending}
              onPress={() => handleSendMessage(inputText)}
              style={[
                styles.sendBtn,
                (!inputText.trim() || sending) && { backgroundColor: DREVO_COLORS.border },
              ]}
            >
              <View style={rtlFlip(isRtl)}>
                <Send
                  size={16}
                  color={!inputText.trim() || sending ? DREVO_COLORS.inkMuted : '#FFFFFF'}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 12,
    backgroundColor: 'rgba(10, 18, 48, 0.70)',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  card: {
    height: '86%',
    maxHeight: 680,
    backgroundColor: DREVO_COLORS.surface,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    ...DREVO_SHADOWS.card,
  },
  header: {
    padding: 16,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  headerMeta: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  partnerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pickupRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  pickupText: {
    flex: 1,
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
  },
  headerActions: {
    alignItems: 'center',
    gap: 4,
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifyBar: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  notifyBarText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  landmarksBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: DREVO_COLORS.canvas,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    gap: 6,
  },
  landmarksHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  landmarksLabelRow: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 4,
  },
  landmarksLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  gpsShareBtn: {
    minHeight: 34,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    gap: 6,
  },
  gpsShareText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  gpsErrorBox: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  gpsErrorText: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.crimson,
  },
  chipsRow: {
    gap: 6,
    paddingBottom: 2,
  },
  landmarkChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 5,
  },
  landmarkChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  stream: {
    flex: 1,
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  streamContent: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
    lineHeight: 17,
  },
  bubbleRow: {
    width: '100%',
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: 16,
    padding: 12,
    gap: 6,
    ...DREVO_SHADOWS.soft,
  },
  bubbleMe: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  bubblePartner: {
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  bubbleMeta: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 4,
    borderBottomWidth: 1,
  },
  bubbleSender: {
    fontSize: 10,
    fontWeight: '700',
  },
  bubbleTime: {
    fontSize: 10,
    ...DREVO_TYPE.mono,
  },
  landmarkMsgBox: {
    padding: 8,
    borderRadius: 10,
    alignItems: 'center',
    gap: 6,
  },
  landmarkMsgText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
  },
  gpsMsgBox: {
    padding: 10,
    borderRadius: 10,
    gap: 4,
  },
  gpsMsgHeader: {
    alignItems: 'center',
    gap: 6,
  },
  gpsMsgTitle: {
    fontSize: 11,
    fontWeight: '700',
  },
  gpsMsgCoords: {
    fontSize: 11,
    ...DREVO_TYPE.mono,
  },
  gpsOpenLink: {
    fontSize: 11,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  bubbleBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  checkRow: {
    alignItems: 'flex-end',
  },
  templatesBar: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: DREVO_COLORS.canvas,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  templatesContent: {
    alignItems: 'center',
    gap: 6,
  },
  templatesLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  templateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  templateChipText: {
    fontSize: 10,
    color: DREVO_COLORS.inkSecondary,
    fontWeight: '600',
  },
  inputBar: {
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 20 : 12,
    backgroundColor: DREVO_COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    fontSize: 12,
    color: DREVO_COLORS.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
