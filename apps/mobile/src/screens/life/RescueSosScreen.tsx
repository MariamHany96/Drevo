import React, { useEffect, useState } from 'react';
import {
  Image,
  Linking,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertOctagon,
  Battery,
  CheckCircle2,
  Compass,
  Disc,
  Fuel,
  MapPin,
  PhoneCall,
  Radio,
  Share2,
  Truck,
  Wrench,
} from 'lucide-react-native';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { CobaltWaveHeader, DrevoButton, DrevoLogo, TextInputField } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import { RESCUE_OPTIONS } from '../../core/data/seedCatalog';
import type { RescueServiceOption } from '../../core/types';
import { getNativeLocation, triggerHaptic } from '../../services/nativeBridge';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

const EXTENDED_RESCUE_OPTIONS: RescueServiceOption[] = [
  ...RESCUE_OPTIONS,
  {
    id: 'emergency_fuel' as any,
    title: 'Emergency Fuel Delivery (10L)',
    titleAr: 'توصيل بنزين طوارئ (١٠ لتر ٩٥/٩٢)',
    description: 'Rapid 10-liter canister delivery for vehicles stalled empty on highways.',
    descriptionAr: 'توصيل جركن بنزين معتمد ١٠ لتر للمركبات المتوقفة بنفاد الوقود على الطرق السريعة.',
    basePriceEgp: 220,
    estimatedEtaMins: 14,
    iconName: 'fuel',
  },
];

const PRESET_HIGHWAY_LOCATIONS = [
  {
    nameEn: 'Cairo Ring Road near Cairo Festival City (New Cairo)',
    nameAr: 'الطريق الدائري بالقرب من كايرو فستيفال سيتي (التجمع)',
    lat: 30.0195,
    lng: 31.4285,
  },
  {
    nameEn: '26th of July Corridor / Mehwar (Sheikh Zayed exit)',
    nameAr: 'محور ٢٦ يوليو (مخرج الشيخ زايد وهايبر وان)',
    lat: 30.0521,
    lng: 30.9834,
  },
  {
    nameEn: 'Cairo - Suez Desert Highway (Madinaty interchange)',
    nameAr: 'طريق السويس الصحراوي (أمام كوبري مدينتي)',
    lat: 30.1294,
    lng: 31.6321,
  },
  {
    nameEn: 'Autostrad Highway near Maadi & Katameya',
    nameAr: 'الأوتوستراد بالقرب من صينية المعادي والقطامية',
    lat: 29.9654,
    lng: 31.2891,
  },
];

export const RescueSosScreen: React.FC<{ onOpenActiveModal: () => void }> = ({
  onOpenActiveModal,
}) => {
  const { activeRescue, requestRescueService, language, studentProfile } = useApp();
  const isRtl = language === 'ar';

  const [selectedService, setSelectedService] = useState<RescueServiceOption>(
    EXTENDED_RESCUE_OPTIONS[0]
  );
  const [customLocation, setCustomLocation] = useState(
    'Ring Road Near Cairo Festival City (New Cairo Exit)'
  );
  const [customLocationAr, setCustomLocationAr] = useState(
    'الطريق الدائري بالقرب من كايرو فستيفال سيتي (مخرج التجمع الخامس)'
  );
  const [requesterName, setRequesterName] = useState(studentProfile.name || '');
  const [requesterPhone, setRequesterPhone] = useState(studentProfile.phone || '');

  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [locationSuccessMsg, setLocationSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (studentProfile.name && !requesterName) setRequesterName(studentProfile.name);
    if (studentProfile.phone && !requesterPhone) setRequesterPhone(studentProfile.phone);
  }, [studentProfile]);

  const getServiceIcon = (id: string, color: string) => {
    switch (id) {
      case 'towing_wensh':
        return <Truck size={20} color={color} />;
      case 'battery_jump':
        return <Battery size={20} color={color} />;
      case 'flat_tire':
        return <Disc size={20} color={color} />;
      case 'mobile_mechanic':
        return <Wrench size={20} color={color} />;
      case 'emergency_fuel':
        return <Fuel size={20} color={color} />;
      default:
        return <Truck size={20} color={color} />;
    }
  };

  const handleDetectLiveGps = async () => {
    setIsLocating(true);
    setLocationSuccessMsg(null);

    try {
      const coords = await getNativeLocation();
      setGpsCoords({
        lat: Number(coords.lat.toFixed(5)),
        lng: Number(coords.lng.toFixed(5)),
        accuracy: coords.accuracyMeters,
      });
      setIsLocating(false);
      triggerHaptic('success');
      setLocationSuccessMsg(
        isRtl
          ? `تم تحديد موقعك بدقة (دائرة أمان ±${coords.accuracyMeters} متراً)`
          : `Live GPS locked (Accuracy ±${coords.accuracyMeters}m)`
      );
    } catch {
      setIsLocating(false);
      setGpsCoords({ lat: 30.0195, lng: 31.4285, accuracy: 18 });
      setLocationSuccessMsg(
        isRtl
          ? 'تم استخدام إحداثيات موقع الطريق الدائري بالقاهرة كمرجع إنقاذ'
          : 'Using Cairo Ring Road coordinates as rescue reference'
      );
    }
  };

  const handleShareGpsViaWhatsApp = async () => {
    const lat = gpsCoords?.lat || 30.0195;
    const lng = gpsCoords?.lng || 31.4285;
    const mapsUrl = `https://maps.google.com/?q=${lat},${lng}`;
    const text = isRtl
      ? `🚨 نجدة طوارئ دريفو:\nأحتاج مساعدة على الطريق (${selectedService.titleAr}).\nموقعي الحالي:\n${mapsUrl}\nالاسم: ${requesterName || 'متدرب'}\nرقم الهاتف: ${requesterPhone || 'غير مسجل'}`
      : `🚨 Drevo Roadside Emergency:\nRequesting (${selectedService.title}).\nMy live GPS location:\n${mapsUrl}\nName: ${requesterName || 'Driver'}\nPhone: ${requesterPhone || 'Unspecified'}`;

    try {
      await Share.share({ message: text });
    } catch {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      void Linking.openURL(waUrl);
    }
  };

  const handleTriggerSOS = () => {
    triggerHaptic('warning');
    const gpsInfo = gpsCoords
      ? { lat: gpsCoords.lat, lng: gpsCoords.lng, accuracyMeters: gpsCoords.accuracy }
      : { lat: 30.0195, lng: 31.4285, accuracyMeters: 15 };

    requestRescueService(selectedService.id as any, customLocation, gpsInfo);
    onOpenActiveModal();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Drevo Rescue Wave Hero */}
      <CobaltWaveHeader variant="hero" isRtl={isRtl} style={styles.heroHeader}>
        <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
          <DrevoLogo variant="light" size="xs" />
          <Text style={styles.badgeText}>{isRtl ? 'الإنقاذ ٢٤/٧' : '24/7 SOS'}</Text>
        </View>

        <Text style={[styles.heroTitle, rtlText(isRtl)]}>
          {isRtl ? 'إنقاذ الطريق الفوري' : 'Roadside Rescue & SOS'}
        </Text>
        <Text style={[styles.heroSubtitle, rtlText(isRtl)]}>
          {isRtl
            ? 'ونش إنقاذ، شحن بطارية، كاوتش وبنزين مع تتبع مباشر للموقع.'
            : 'Flatbed towing, battery jump, tire & fuel delivery with live GPS.'}
        </Text>
      </CobaltWaveHeader>

      <View style={styles.bodyWrap}>
        {/* Active Rescue Floating Live Tracker Banner */}
        {activeRescue && (
          <TouchableOpacity accessibilityRole="button"
            activeOpacity={0.88}
            onPress={onOpenActiveModal}
            style={[styles.activeBanner, rtlRow(isRtl)]}
          >
            <View style={[styles.bannerLeft, rtlRow(isRtl)]}>
              <View style={styles.bannerIconWrap}>
                <Truck size={22} color="#FFFFFF" />
              </View>
              <View style={styles.bannerInfo}>
                <Text style={[styles.bannerTitle, rtlText(isRtl)]}>
                  {isRtl ? 'ونش الإنقاذ في الطريق إليك!' : 'Rescue Vehicle En Route!'}
                </Text>
                <Text style={[styles.bannerSub, rtlText(isRtl)]} numberOfLines={1}>
                  {isRtl
                    ? `${activeRescue.driverName} · المسافة ~${activeRescue.currentDistanceKm || 5.2} كم · يصل خلال ${activeRescue.etaMinutes} دقائق`
                    : `${activeRescue.driverName} · Dist ~${activeRescue.currentDistanceKm || 5.2} km · ETA ${activeRescue.etaMinutes} mins`}
                </Text>
              </View>
            </View>
            <View style={styles.trackPill}>
              <Text style={styles.trackPillText}>
                {isRtl ? 'تتبع الونش' : 'Track Live'}
              </Text>
            </View>
          </TouchableOpacity>
        )}

        {/* SOS Emergency Dispatch Focal Hub */}
        <View style={styles.hubCard}>
          <View style={styles.hubImageWrap}>
            <Image
              source={DREVO_ASSETS.rescue}
              style={styles.hubImg}
              resizeMode="cover"
            />
            <View style={styles.hubImgOverlay}>
              <View style={[styles.hubBadge, rtlRow(isRtl)]}>
                <AlertOctagon size={14} color={DREVO_COLORS.amber} />
                <Text style={styles.hubBadgeText}>
                  {isRtl ? 'دريفو إنقاذ · طوارئ الطرق ٢٤/٧' : 'DREVO RESCUE 24/7 SOS'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.hubContent}>
            <Text style={styles.hubTitle}>
              {isRtl ? 'هل تعرضت سيارتك لعطل مفاجئ؟' : 'Roadside Breakdown or Emergency?'}
            </Text>
            <Text style={styles.hubDesc}>
              {isRtl
                ? 'طلب ونش إنقاذ هيدروليك معتمد، شحن بطارية، أو ميكانيكي طوارئ يصلك خلال أقل من ٢٠ دقيقة مع تتبع مباشر لموقع الونش.'
                : 'Immediate hydraulic flatbed dispatch in Cairo, Giza & Alex with real-time GPS vehicle tracker.'}
            </Text>

            {/* High-Contrast Tactile SOS Button */}
            <View style={styles.sosButtonWrap}>
              <TouchableOpacity accessibilityRole="button"
                onPress={handleTriggerSOS}
                activeOpacity={0.85}
                style={styles.sosOuterBtn}
              >
                <View style={styles.sosInnerBtn}>
                  <Text style={styles.sosText}>{isRtl ? 'نجدة' : 'SOS'}</Text>
                  <Text style={styles.sosSub}>
                    {isRtl ? 'طلب إنقاذ فوري' : 'DISPATCH NOW'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Selected Service Summary */}
            <View style={[styles.selectedPill, rtlRow(isRtl)]}>
              <Text style={styles.selectedPillLabel}>
                {isRtl ? 'الخدمة المختارة:' : 'Selected Service:'}
              </Text>
              <Text style={styles.selectedPillVal}>
                {isRtl ? selectedService.titleAr : selectedService.title} (
                {selectedService.basePriceEgp} {isRtl ? 'ج.م' : 'EGP'})
              </Text>
            </View>
          </View>
        </View>

        {/* Live GPS Coordinates Card */}
        <View style={styles.sectionCard}>
          <View style={[styles.sectionHeaderRow, rtlRow(isRtl)]}>
            <View style={[styles.radioWrap, rtlRow(isRtl)]}>
              <Radio size={16} color={DREVO_COLORS.crimson} />
              <Text style={styles.sectionHeaderTitle}>
                {isRtl ? 'موقع الاستغاثة الفعلي المباشر' : 'Live Device GPS Coordinates'}
              </Text>
            </View>
            <DrevoButton
              size="sm"
              variant="primary"
              loading={isLocating}
              onPress={handleDetectLiveGps}
              leftIcon={<Compass size={14} color="#FFFFFF" />}
              isRtl={isRtl}
            >
              {isLocating
                ? isRtl
                  ? 'جاري الرصد...'
                  : 'Locating...'
                : isRtl
                ? 'تحديد موقعي الفعلي'
                : 'Detect My GPS'}
            </DrevoButton>
          </View>

          {gpsCoords && (
            <View style={[styles.gpsLockedCard, rtlRow(isRtl)]}>
              <View style={styles.gpsInfoWrap}>
                <Text style={styles.gpsCoordsText}>
                  {isRtl
                    ? `خط العرض: ${gpsCoords.lat} · خط الطول: ${gpsCoords.lng}`
                    : `LAT: ${gpsCoords.lat} · LNG: ${gpsCoords.lng}`}
                </Text>
                <View style={[styles.gpsAccRow, rtlRow(isRtl)]}>
                  <CheckCircle2 size={13} color={DREVO_COLORS.emeraldBright} />
                  <Text style={styles.gpsAccText}>
                    {isRtl
                      ? `دقة الأقمار: ±${gpsCoords.accuracy} متراً`
                      : `Accuracy: ±${gpsCoords.accuracy}m`}
                  </Text>
                </View>
              </View>

              <DrevoButton
                size="xs"
                variant="emerald"
                onPress={handleShareGpsViaWhatsApp}
                leftIcon={<Share2 size={13} color="#FFFFFF" />}
                isRtl={isRtl}
              >
                {isRtl ? 'مشاركة واتساب' : 'WhatsApp GPS'}
              </DrevoButton>
            </View>
          )}

          {locationSuccessMsg && !gpsCoords && (
            <Text style={styles.locSuccessText}>{locationSuccessMsg}</Text>
          )}

          {/* Highway Presets */}
          <View style={styles.presetsWrap}>
            <Text style={[styles.presetsLabel, rtlText(isRtl)]}>
              {isRtl
                ? 'أو اختر المحور / الطريق السريع الأقرب إليك:'
                : 'Or Select Nearest Egyptian Highway:'}
            </Text>
            <View style={styles.presetsGrid}>
              {PRESET_HIGHWAY_LOCATIONS.map((loc, idx) => {
                const isSelected = customLocation === loc.nameEn;
                return (
                  <TouchableOpacity accessibilityRole="button"
                    key={idx}
                    onPress={() => {
                      setCustomLocation(loc.nameEn);
                      setCustomLocationAr(loc.nameAr);
                      setGpsCoords({ lat: loc.lat, lng: loc.lng, accuracy: 12 });
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.presetCard,
                      isSelected && styles.presetCardActive,
                      rtlRow(isRtl),
                    ]}
                  >
                    <MapPin size={14} color={DREVO_COLORS.crimson} style={styles.pinIcon} />
                    <Text
                      style={[
                        styles.presetText,
                        isSelected && styles.presetTextActive,
                        rtlText(isRtl),
                      ]}
                      numberOfLines={2}
                    >
                      {isRtl ? loc.nameAr : loc.nameEn}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TextInputField
            label={isRtl ? 'تفاصيل العلامة المميزة للموقع:' : 'Detailed Location Landmark:'}
            value={isRtl ? customLocationAr : customLocation}
            onChangeText={(text) => {
              setCustomLocation(text);
              setCustomLocationAr(text);
            }}
            placeholder={
              isRtl
                ? 'مثال: أمام بنزينة شل أوت، مخرج التجمع'
                : 'e.g. In front of ChillOut station, exit 24'
            }
            isRtl={isRtl}
          />
        </View>

        {/* Service Types Selector Cards */}
        <View style={styles.servicesWrap}>
          <Text style={[styles.servicesTitle, rtlText(isRtl)]}>
            {isRtl ? 'اختر نوع المساعدة الطارئة المطلوبة:' : 'Select Breakdown Assistance Type:'}
          </Text>

          <View style={styles.servicesGrid}>
            {EXTENDED_RESCUE_OPTIONS.map((opt) => {
              const isSelected = selectedService.id === opt.id;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={opt.id}
                  onPress={() => setSelectedService(opt)}
                  activeOpacity={0.82}
                  style={[
                    styles.serviceCard,
                    isSelected && styles.serviceCardSelected,
                  ]}
                >
                  <View style={[styles.serviceCardTop, rtlRow(isRtl)]}>
                    <View
                      style={[
                        styles.serviceIconWrap,
                        isSelected ? styles.serviceIconSelected : styles.serviceIconUnselected,
                      ]}
                    >
                      {getServiceIcon(
                        opt.id,
                        isSelected ? '#FFFFFF' : DREVO_COLORS.cobalt
                      )}
                    </View>
                    <Text style={styles.servicePrice}>
                      {opt.basePriceEgp} {isRtl ? 'ج.م' : 'EGP'}
                    </Text>
                  </View>

                  <View style={styles.serviceCardBottom}>
                    <Text style={[styles.serviceTitle, rtlText(isRtl)]}>
                      {isRtl ? opt.titleAr : opt.title}
                    </Text>
                    <Text style={[styles.serviceEta, rtlText(isRtl)]}>
                      {isRtl ? 'الوصول خلال ~' : 'ETA ~'}
                      {opt.estimatedEtaMins} {isRtl ? 'دقيقة' : 'mins'}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Requester Contact Information */}
        <View style={styles.sectionCard}>
          <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
            <PhoneCall size={16} color={DREVO_COLORS.emeraldBright} />
            <Text style={styles.sectionHeaderTitle}>
              {isRtl ? 'بيانات الاتصال ومستلم النجدة:' : 'Contact & Dispatch Details:'}
            </Text>
          </View>

          <View style={styles.contactInputs}>
            <TextInputField
              label={isRtl ? 'اسم صاحب الطلب:' : 'Requester Full Name:'}
              value={requesterName}
              onChangeText={setRequesterName}
              placeholder={isRtl ? 'أدخل اسمك' : 'Your name'}
              isRtl={isRtl}
            />
            <TextInputField
              label={isRtl ? 'رقم الهاتف للتواصل السريع:' : 'Mobile Phone Number:'}
              value={requesterPhone}
              onChangeText={setRequesterPhone}
              placeholder="+20 100 000 0000"
              keyboardType="phone-pad"
              ltrValue
              isRtl={isRtl}
            />
          </View>
        </View>

        {/* Emergency Hotlines Directory */}
        <View style={styles.sectionCard}>
          <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
            <PhoneCall size={16} color={DREVO_COLORS.emeraldBright} />
            <Text style={styles.sectionHeaderTitle}>
              {isRtl
                ? 'أرقام الطوارئ والنجدة الرسمية في مصر:'
                : 'Official Verified Emergency Hotlines:'}
            </Text>
          </View>

          <View style={styles.hotlinesGrid}>
            {[
              {
                name: isRtl ? 'طوارئ دريفو' : 'Drevo Rescue 24/7',
                number: '19884',
                color: DREVO_COLORS.cobalt,
              },
              {
                name: isRtl ? 'إدارة المرور والنجدة' : 'Traffic Police (Moroor)',
                number: '128',
                color: DREVO_COLORS.ink,
              },
              {
                name: isRtl ? 'الإسعاف المصري' : 'Egyptian Ambulance',
                number: '123',
                color: DREVO_COLORS.crimson,
              },
              {
                name: isRtl ? 'شرطة النجدة الموحدة' : 'Emergency Police Dispatch',
                number: '122',
                color: DREVO_COLORS.emeraldBright,
              },
            ].map((hl, i) => (
              <TouchableOpacity accessibilityRole="button"
                key={i}
                onPress={() => void Linking.openURL(`tel:${hl.number}`)}
                activeOpacity={0.8}
                style={[styles.hotlineCard, rtlRow(isRtl)]}
              >
                <View style={styles.hotlineTextWrap}>
                  <Text style={[styles.hotlineName, rtlText(isRtl)]}>{hl.name}</Text>
                  <Text style={[styles.hotlineNumber, { color: hl.color }]}>{hl.number}</Text>
                </View>
                <PhoneCall size={14} color={DREVO_COLORS.inkMuted} />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: DREVO_COLORS.canvas,
  },
  contentContainer: {
    paddingBottom: 100,
  },
  heroHeader: {
    marginBottom: -16,
  },
  headerTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#DCE4FF',
  },
  heroTitle: {
    ...DREVO_TYPE.h1,
    color: '#FFFFFF',
    marginTop: 4,
  },
  heroSubtitle: {
    ...DREVO_TYPE.body,
    color: '#DCE4FF',
    marginTop: 4,
  },
  bodyWrap: {
    paddingHorizontal: 16,
    gap: 14,
  },
  activeBanner: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: DREVO_COLORS.crimson,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...DREVO_SHADOWS.card,
  },
  bannerLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  bannerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerInfo: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  bannerSub: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
  },
  trackPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  trackPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.crimson,
  },
  hubCard: {
    borderRadius: 24,
    backgroundColor: 'rgba(253, 236, 234, 0.75)',
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.crimsonBorder,
    overflow: 'hidden',
    ...DREVO_SHADOWS.card,
  },
  hubImageWrap: {
    height: 100,
    position: 'relative',
  },
  hubImg: {
    width: '100%',
    height: '100%',
  },
  hubImgOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 18, 48, 0.65)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 8,
  },
  hubBadge: {
    alignItems: 'center',
    gap: 6,
  },
  hubBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  hubContent: {
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  hubTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  hubDesc: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  sosButtonWrap: {
    paddingVertical: 8,
    alignItems: 'center',
  },
  sosOuterBtn: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: DREVO_COLORS.crimson,
    padding: 6,
    ...DREVO_SHADOWS.fab,
  },
  sosInnerBtn: {
    flex: 1,
    borderRadius: 62,
    backgroundColor: DREVO_COLORS.crimsonDeep,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  sosSub: {
    fontSize: 9,
    fontWeight: '800',
    color: 'rgba(255,255,255,0.92)',
    letterSpacing: 1,
    marginTop: 2,
  },
  selectedPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    gap: 6,
  },
  selectedPillLabel: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  selectedPillVal: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.crimson,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  sectionHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  radioWrap: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  gpsLockedCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gpsInfoWrap: {
    flex: 1,
    gap: 2,
  },
  gpsCoordsText: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  gpsAccRow: {
    alignItems: 'center',
    gap: 4,
  },
  gpsAccText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  locSuccessText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.emeraldBright,
  },
  presetsWrap: {
    gap: 6,
  },
  presetsLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  presetsGrid: {
    gap: 6,
  },
  presetCard: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  presetCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  pinIcon: {
    marginTop: 2,
  },
  presetText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  presetTextActive: {
    color: DREVO_COLORS.ink,
    fontWeight: '700',
  },
  servicesWrap: {
    gap: 10,
  },
  servicesTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  servicesGrid: {
    gap: 10,
  },
  serviceCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  serviceCardSelected: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimson,
  },
  serviceCardTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  serviceIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceIconSelected: {
    backgroundColor: DREVO_COLORS.crimson,
  },
  serviceIconUnselected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
  },
  servicePrice: {
    fontSize: 13,
    fontWeight: '900',
    color: DREVO_COLORS.ink,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  serviceCardBottom: {
    gap: 2,
  },
  serviceTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  serviceEta: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  sectionTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  contactInputs: {
    gap: 10,
  },
  hotlinesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hotlineCard: {
    width: '48%',
    minHeight: 52,
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  hotlineTextWrap: {
    flex: 1,
    gap: 2,
  },
  hotlineName: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  hotlineNumber: {
    fontSize: 13,
    fontWeight: '900',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
});
