import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  MapPin,
  Navigation,
  Car,
  CheckCheck,
  Building2,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { ApiService } from '@core/api/apiService';
import { Avatar } from '@shared/ui';
import { getNativeLocation } from '@platform/nativeBridge';
import { errorText } from '@core/utils/errorText';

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
  { nameAr: 'فندق دوسيت ثري دي - بوابة ٢', nameEn: 'Dusit Thani Hotel - Gate 2', lat: 30.0195, lng: 31.4285 },
  { nameAr: 'سيتي ستارز - بوابة ٤ (عمر بن الخطاب)', nameEn: 'City Stars - Gate 4', lat: 30.0732, lng: 31.3458 },
  { nameAr: 'محطة مترو الأهرام - الكوربة', nameEn: 'Al-Ahram Metro Station - Korba', lat: 30.0911, lng: 31.3262 },
  { nameAr: 'مول العرب - بوابة ٣ (محور ٢٦ يوليو)', nameEn: 'Mall of Arabia - Gate 3', lat: 30.0074, lng: 30.9734 },
  { nameAr: 'شارع التسعين أمام كازيون ماركت', nameEn: '90th St in front of Kazyon', lat: 30.0245, lng: 31.4390 },
];

const QUICK_EGYPTIAN_TEMPLATES = [
  { textAr: 'وصلت عند نقطة اللقاء ومشغل الانتظار', textEn: 'Arrived at meeting point with hazards on' },
  { textAr: 'أنا في الطريق وهكون عندك خلال ٥ دقائق', textEn: 'On my way, arriving in 5 minutes' },
  { textAr: 'السيارة نيسان صني فضي رقم (أ ب ج ٤٩٢١)', textEn: 'Silver Nissan Sunny plate (A B G 4921)' },
  { textAr: 'أنا واقف أمام البوابة لابس تيشرت كحلي', textEn: 'Waiting at the gate wearing navy t-shirt' },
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
    } catch (err) {
      console.warn('Failed to fetch messages:', errorText(err));
    }
  };

  useEffect(() => {
    if (isOpen && bookingId) {
      setLoading(true);
      fetchMessages().finally(() => setLoading(false));

      const onLiveChatEvent = (ev: Event) => {
        const customEv = ev as CustomEvent<{ bookingId?: string }>;
        if (!customEv.detail?.bookingId || customEv.detail.bookingId === bookingId) {
          fetchMessages();
        }
      };
      window.addEventListener('drivemate:chat-notification', onLiveChatEvent);

      // Backup poll every 3 seconds for real-time interaction
      const interval = setInterval(fetchMessages, 3000);
      return () => {
        window.removeEventListener('drivemate:chat-notification', onLiveChatEvent);
        clearInterval(interval);
      };
    }
  }, [isOpen, bookingId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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
        setMessages((prev) => dedupeMessages([...prev, sent as MessageItem]));
        setInputText('');
        setNotifyFeedback(true);
        setTimeout(() => setNotifyFeedback(false), 3000);
      }
    } catch (err) {
      console.error('Failed to send message:', errorText(err));
    } finally {
      setSending(false);
    }
  };

  const handleSendPresetLandmark = (preset: typeof CAIRO_LANDMARK_PRESETS[0]) => {
    const text = isRtl
      ? `تم تحديد نقطة اللقاء: ${preset.nameAr}`
      : `Meeting point selected: ${preset.nameEn}`;
    handleSendMessage(text, 'landmark_pickup', isRtl ? preset.nameAr : preset.nameEn, preset.lat, preset.lng);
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
          ? 'يرجى السماح بالوصول إلى الموقع الجغرافي من المتصفح لإرسال إحداثياتك الحقيقية.'
          : 'Please grant browser/device GPS location permission to share your live coordinates.'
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
    <div dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-[#0A1230]/70 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl flex flex-col h-[640px] max-h-[90vh] overflow-hidden border border-[#E4E7EF] dm-animate-in">
        {/* Header */}
        <div className="p-4 dm-herohead text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-3">
            <Avatar
              src={partnerAvatar}
              name={displayedHeaderPartnerName}
              size="md"
              verified
            />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-sm">{displayedHeaderPartnerName}</h3>
                <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white/15 text-white border border-white/25">
                  {partnerRoleBadge}
                </span>
              </div>
              <p className="text-[11px] text-white/80 flex items-center gap-1 mt-0.5 truncate max-w-[220px]">
                <MapPin className="w-3 h-3 text-[#6EE7B7] shrink-0" />
                <span>{pickupLocation}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={fetchMessages}
              title={isRtl ? 'تحديث الرسائل' : 'Refresh'}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Instant Notification Status Bar */}
        {notifyFeedback && (
          <div
            data-testid="chat-notification-sent-badge"
            className="px-3 py-1.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-[11px] font-bold flex items-center justify-center gap-1.5 shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {isRtl
                ? 'تم إرسال الرسالة وإشعار الطرف الآخر فوراً ✓'
                : 'Delivered with instant notification ✓'}
            </span>
          </div>
        )}

        {/* Quick Landmarks Bar */}
        <div className="px-3 py-2 bg-[#F6F7FA] border-b border-[#E4E7EF] shrink-0">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-bold text-[#5F6582] uppercase tracking-wider flex items-center gap-1">
              <Building2 className="w-3 h-3 text-[#0044FC]" />
              <span>{isRtl ? 'نقاط التقاء ومعالم شهيرة بالقاهرة:' : 'Popular Cairo Landmarks:'}</span>
            </span>
            <button
              type="button"
              onClick={handleSendGpsPin}
              disabled={sharingGps}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#EBF0FF] text-xs font-semibold text-[#0044FC] hover:bg-[#D6E0FF] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Navigation className={`w-3.5 h-3.5 ${sharingGps ? 'animate-spin' : ''}`} />
              <span>
                {sharingGps
                  ? isRtl ? 'جاري تحديد الموقع...' : 'Locating...'
                  : isRtl ? 'إرسال اللوكيشن المباشر' : 'Share Live GPS'}
              </span>
            </button>
          </div>
          {gpsError && (
            <div className="mb-1.5 px-2.5 py-1.5 rounded-lg bg-[#FDECEA] border border-[#B42318]/20 text-[11px] font-medium text-[#B42318]">
              {gpsError}
            </div>
          )}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-[11px]">
            {CAIRO_LANDMARK_PRESETS.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => handleSendPresetLandmark(preset)}
                className="px-2.5 py-1 rounded-xl bg-white border border-[#E4E7EF] text-[#3D4466] hover:border-[#0044FC] hover:text-[#0044FC] hover:bg-[#EBF0FF] font-medium whitespace-nowrap shadow-2xs transition-all dm-press cursor-pointer shrink-0 inline-flex items-center gap-1"
              >
                <MapPin className="w-3 h-3 text-[#B42318] shrink-0" />
                <span>{isRtl ? preset.nameAr : preset.nameEn}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Message Stream */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#F0F2F7]/65 text-xs">
          {loading && messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#5F6582] gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[#0044FC]" />
              <span>{isRtl ? 'جاري تحميل محادثة نقطة اللقاء...' : 'Loading coordination chat...'}</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-[#5F6582] text-center px-6">
              <Car className="w-10 h-10 text-[#C9CEDB] mb-2" />
              <p className="font-bold text-[#0A1230]">
                {isRtl ? 'ابدأ التنسيق لتحديد نقطة اللقاء بدقة' : 'Coordinate your meeting point'}
              </p>
              <p className="text-[11px] text-[#5F6582] mt-1">
                {isRtl
                  ? 'شارك معالم الوصول لتسهيل العثور على السيارة وتفادي زحام الشارع.'
                  : 'Share landmarks or GPS to easily find the car and bypass traffic.'}
              </p>
            </div>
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
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3 shadow-2xs space-y-1 ${
                      isMe
                        ? 'bg-[#0044FC] text-white rounded-ee-xs'
                        : 'bg-white text-[#0A1230] border border-[#E4E7EF] rounded-es-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] opacity-80 border-b border-black/10 pb-1">
                      <span className="font-bold">{safeSenderName}</span>
                      <span dir="ltr" className="font-mono tabular-nums">
                        {msg.createdAt ? msg.createdAt.slice(11, 16) : ''}
                      </span>
                    </div>

                    {msg.messageType === 'landmark_pickup' && (
                      <div
                        className={`p-2 rounded-xl text-[11px] font-bold flex items-center gap-1.5 ${
                          isMe ? 'bg-white/15 text-white' : 'bg-[#E6F6EE] text-[#0B8A4E] border border-[#0B8A4E]/20'
                        }`}
                      >
                        <MapPin className="w-3.5 h-3.5 text-[#B42318] shrink-0" />
                        <span>{msg.meetingPointName || msg.messageText}</span>
                      </div>
                    )}

                    {msg.messageType === 'gps_pin' && typeof msg.lat === 'number' && typeof msg.lng === 'number' && (
                      <div
                        className={`p-2.5 rounded-xl text-[11px] font-semibold space-y-1.5 ${
                          isMe ? 'bg-white/15 text-white' : 'bg-[#EBF0FF] text-[#0044FC] border border-[#D6E0FF]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <Navigation className="w-3.5 h-3.5 shrink-0" />
                          <span>{isRtl ? 'إحداثيات موقع حية' : 'Live GPS Location'}</span>
                        </div>
                        <span dir="ltr" className="block font-mono tabular-nums text-[11px] opacity-95">
                          {msg.lat.toFixed(5)}, {msg.lng.toFixed(5)}
                        </span>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${msg.lat}&mlon=${msg.lng}#map=17/${msg.lat}/${msg.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-block underline font-bold text-[11px] ${
                            isMe ? 'text-white/90 hover:text-white' : 'text-[#0044FC] hover:text-[#0030B8]'
                          }`}
                        >
                          {isRtl ? 'فتح الموقع على الخريطة ←' : 'Open on Map →'}
                        </a>
                      </div>
                    )}

                    <p className="leading-relaxed text-xs break-words">{msg.messageText}</p>

                    <div className="flex items-center justify-end gap-1 text-[9px] opacity-70 pt-0.5">
                      <CheckCheck className="w-3 h-3 text-[#6EE7B7]" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Egyptian phrases */}
        <div className="px-3 py-1.5 bg-[#F6F7FA] border-t border-[#E4E7EF] shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-[10px]">
            <span className="text-[#5F6582] font-bold shrink-0">{isRtl ? 'ردود سريعة:' : 'Quick:'}</span>
            {QUICK_EGYPTIAN_TEMPLATES.map((tmpl, idx) => (
              <button
                key={idx}
                onClick={() =>
                  handleSendMessage(
                    isRtl ? tmpl.textAr : tmpl.textEn,
                    idx === 0 || idx === 2 ? 'arrival_notice' : 'text'
                  )
                }
                className="px-2.5 py-1 rounded-lg bg-white border border-[#E4E7EF] text-[#3D4466] hover:bg-[#EBF0FF] hover:text-[#0044FC] whitespace-nowrap transition-colors cursor-pointer shrink-0"
              >
                {isRtl ? tmpl.textAr : tmpl.textEn}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputText);
          }}
          className="p-3 bg-white border-t border-[#E4E7EF] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            data-testid="chat-message-input"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={
              isRtl
                ? 'اكتب رسالتك لتحديد نقطة اللقاء أو موقع الانتظار...'
                : 'Type message to coordinate pickup point...'
            }
            className="flex-1 px-3.5 py-2.5 bg-[#F6F7FA] border border-[#E4E7EF] rounded-2xl text-xs text-[#0A1230] focus:outline-none focus:border-[#0044FC] focus:bg-white transition-all"
          />

          <button
            type="submit"
            data-testid="chat-send-btn"
            disabled={!inputText.trim() || sending}
            className="min-w-[44px] min-h-[44px] p-2.5 rounded-2xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold shadow-sm dm-press transition-all cursor-pointer disabled:bg-[#E4E7EF] disabled:text-[#5F6582] disabled:cursor-not-allowed shrink-0 flex items-center justify-center"
          >
            <Send className="w-4 h-4 rtl:-scale-x-100" />
          </button>
        </form>
      </div>
    </div>
  );
};
