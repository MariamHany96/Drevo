import React, { useState, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import { getNativeLocation, shareNativeContent, triggerHaptic } from '@platform/nativeBridge';
import { RESCUE_OPTIONS } from '@core/data/seedCatalog';
import { RescueServiceOption } from '@core/types';
import {
  AlertOctagon,
  Truck,
  Battery,
  Disc,
  Wrench,
  Fuel,
  PhoneCall,
  MapPin,
  Share2,
  CheckCircle2,
  Compass,
  Radio,
} from 'lucide-react';
import { Button, Card, DrevoLogo, ErrorBanner, TextInput } from '@shared/ui';
import markWhiteImg from '@assets/drevo/markWhite.png';
import rescuePatrolImg from '@assets/drevo/rescue.jpg';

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

export const RescueSosHome: React.FC<{ onOpenActiveModal: () => void }> = ({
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
  const [locationErrorMsg, setLocationErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (studentProfile.name && !requesterName) setRequesterName(studentProfile.name);
    if (studentProfile.phone && !requesterPhone) setRequesterPhone(studentProfile.phone);
  }, [studentProfile]);

  const getServiceIcon = (id: string) => {
    switch (id) {
      case 'towing_wensh':
        return <Truck className="w-5 h-5" />;
      case 'battery_jump':
        return <Battery className="w-5 h-5" />;
      case 'flat_tire':
        return <Disc className="w-5 h-5" />;
      case 'mobile_mechanic':
        return <Wrench className="w-5 h-5" />;
      case 'emergency_fuel':
        return <Fuel className="w-5 h-5" />;
      default:
        return <Truck className="w-5 h-5" />;
    }
  };

  const handleDetectLiveGps = async () => {
    setIsLocating(true);
    setLocationErrorMsg(null);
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

    const shared = await shareNativeContent({
      title: isRtl ? 'موقعي للطوارئ - دريفو' : 'Drevo Roadside Emergency GPS',
      text,
      url: mapsUrl,
    });
    if (!shared) {
      const anchor = document.createElement('a');
      anchor.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.click();
    }
  };

  const handleTriggerSOS = () => {
    triggerHaptic('heavy');
    const gpsInfo = gpsCoords
      ? { lat: gpsCoords.lat, lng: gpsCoords.lng, accuracyMeters: gpsCoords.accuracy }
      : { lat: 30.0195, lng: 31.4285, accuracyMeters: 15 };

    requestRescueService(selectedService.id as any, customLocation, gpsInfo);
    onOpenActiveModal();
  };

  return (
    <div className="space-y-4 pb-20 dm-animate-in max-w-lg mx-auto">
      {/* Drevo Rescue Cobalt Header */}
      <div className="yd-herohead relative overflow-hidden rounded-[24px] p-5 text-white space-y-2 yd-card-shadow">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <path d="M0 120 Q120 75 240 115 T400 95 L400 180 L0 180 Z" fill="#ffffff" fillOpacity=".07" />
          <path d="M0 145 Q150 105 300 135 T400 120" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.5" />
        </svg>
        <img
          aria-hidden="true"
          src={markWhiteImg}
          alt=""
          className="pointer-events-none absolute top-4 end-4 w-[84px] h-auto opacity-[0.13]"
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <DrevoLogo variant="light" size="xs" />
          <span className="text-xs font-bold text-[#DCE4FF]">
            {isRtl ? 'الإنقاذ ٢٤/٧' : '24/7 SOS'}
          </span>
        </div>
        <h2 className="relative z-10 text-[22px] leading-[28px] font-extrabold text-white tracking-[-0.015em]">
          {isRtl ? 'إنقاذ الطريق الفوري' : 'Roadside Rescue & SOS'}
        </h2>
        <p className="relative z-10 text-[14px] leading-[20px] text-[#DCE4FF]">
          {isRtl
            ? 'ونش إنقاذ، شحن بطارية، كاوتش وبنزين مع تتبع مباشر للموقع.'
            : 'Flatbed towing, battery jump, tire & fuel delivery with live GPS.'}
        </p>
      </div>

      {/* Active Rescue Floating Live Tracker Banner */}
      {activeRescue && (
        <button
          type="button"
          data-testid="active-rescue-banner"
          onClick={onOpenActiveModal}
          className="w-full text-start p-4 rounded-[20px] bg-[#B42318] text-white flex items-center justify-between gap-3 cursor-pointer hover:bg-[#961B12] transition-colors yd-card-shadow yd-press"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 rounded-[14px] bg-white/15 text-white shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-xs block uppercase tracking-wider">
                {isRtl ? 'ونش الإنقاذ في الطريق إليك!' : 'Rescue Vehicle En Route!'}
              </span>
              <span className="text-[11px] text-white/85 block truncate tabular-nums">
                {isRtl
                  ? `${activeRescue.driverName} · المسافة ~${activeRescue.currentDistanceKm || 5.2} كم · يصل خلال ${activeRescue.etaMinutes} دقائق`
                  : `${activeRescue.driverName} · Dist ~${activeRescue.currentDistanceKm || 5.2} km · ETA ${activeRescue.etaMinutes} mins`}
              </span>
            </div>
          </div>
          <span className="text-xs px-3 py-1.5 rounded-[12px] bg-white text-[#B42318] font-extrabold shrink-0">
            {isRtl ? 'تتبع الونش' : 'Track Live'}
          </span>
        </button>
      )}

      {/* SOS Emergency Dispatch Focal Hub */}
      <Card
        padding="lg"
        className="bg-[#FDECEA]/60 border-[#F5C2C0] rounded-[24px] yd-card-shadow text-center space-y-4 overflow-hidden"
      >
        <div className="relative h-24 -mx-5 -mt-5 mb-2 overflow-hidden">
          <img
            src={rescuePatrolImg}
            alt={isRtl ? 'دورية إنقاذ دريفو' : 'Drevo Roadside Rescue Patrol'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/85 via-[#0A1230]/40 to-transparent flex items-end justify-center pb-2.5">
            <div className="flex items-center gap-1.5 text-xs text-white font-extrabold uppercase tracking-wider">
              <AlertOctagon className="w-4 h-4 text-[#FFB547]" />
              <span>{isRtl ? 'دريفو إنقاذ · طوارئ الطرق ٢٤/٧' : 'DREVO RESCUE 24/7 SOS'}</span>
            </div>
          </div>
        </div>

        <div>
          <h2 className="text-xl font-black text-[#0A1230]">
            {isRtl ? 'هل تعرضت سيارتك لعطل مفاجئ؟' : 'Roadside Breakdown or Emergency?'}
          </h2>
          <p className="text-xs text-[#3D4466] mt-1 max-w-md mx-auto leading-relaxed">
            {isRtl
              ? 'طلب ونش إنقاذ هيدروليك معتمد، شحن بطارية، أو ميكانيكي طوارئ يصلك خلال أقل من ٢٠ دقيقة مع تتبع مباشر لموقع الونش.'
              : 'Immediate hydraulic flatbed dispatch in Cairo, Giza & Alex with real-time GPS vehicle tracker.'}
          </p>
        </div>

        {/* High-Contrast Tactile SOS Button */}
        <div className="py-2 flex justify-center">
          <button
            type="button"
            data-testid="dispatch-sos-btn"
            onClick={handleTriggerSOS}
            className="w-36 h-36 rounded-full bg-[#B42318] p-1.5 shadow-xl shadow-[#B42318]/25 hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer group"
          >
            <div className="w-full h-full rounded-full bg-[#961B12] border-2 border-white/40 flex flex-col items-center justify-center text-white">
              <span className="font-black text-3xl tracking-tight font-mono">
                {isRtl ? 'نجدة' : 'SOS'}
              </span>
              <span className="text-[10px] text-white/90 uppercase tracking-widest font-bold mt-0.5">
                {isRtl ? 'طلب إنقاذ فوري' : 'DISPATCH NOW'}
              </span>
            </div>
          </button>
        </div>

        {/* Selected Service Summary */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-[#F5C2C0] text-xs">
          <span className="text-[#5F6582]">
            {isRtl ? 'الخدمة المختارة:' : 'Selected Service:'}
          </span>
          <span className="font-extrabold text-[#B42318] font-mono tabular-nums">
            {isRtl ? selectedService.titleAr : selectedService.title} ({selectedService.basePriceEgp}{' '}
            {isRtl ? 'ج.م' : 'EGP'})
          </span>
        </div>
      </Card>

      {/* Live GPS Coordinates Card */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#0A1230]">
            <Radio className="w-4 h-4 text-[#B42318]" />
            <span>{isRtl ? 'موقع الاستغاثة الفعلي المباشر' : 'Live Device GPS Coordinates'}</span>
          </div>
          <Button
            size="sm"
            variant="primary"
            data-testid="detect-gps-btn"
            loading={isLocating}
            onClick={handleDetectLiveGps}
            leftIcon={<Compass className="w-3.5 h-3.5" />}
          >
            {isLocating
              ? isRtl
                ? 'جاري الرصد...'
                : 'Locating...'
              : isRtl
              ? 'تحديد موقعي الفعلي'
              : 'Detect My GPS'}
          </Button>
        </div>

        {gpsCoords && (
          <div className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 min-w-0">
              <span className="text-[11px] text-[#3D4466] block font-mono tabular-nums">
                {isRtl
                  ? `خط العرض: ${gpsCoords.lat} · خط الطول: ${gpsCoords.lng}`
                  : `LAT: ${gpsCoords.lat} · LNG: ${gpsCoords.lng}`}
              </span>
              <span className="text-[#0B8A4E] font-bold text-[11px] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {isRtl
                    ? `دقة الأقمار: ±${gpsCoords.accuracy} متراً`
                    : `Accuracy: ±${gpsCoords.accuracy}m`}
                </span>
              </span>
            </div>

            <Button
              size="xs"
              variant="emerald"
              onClick={handleShareGpsViaWhatsApp}
              leftIcon={<Share2 className="w-3.5 h-3.5" />}
            >
              {isRtl ? 'مشاركة واتساب' : 'WhatsApp GPS'}
            </Button>
          </div>
        )}

        {locationSuccessMsg && !gpsCoords && (
          <p className="text-xs text-[#0B8A4E] font-semibold">{locationSuccessMsg}</p>
        )}
        {locationErrorMsg && <ErrorBanner message={locationErrorMsg} />}

        {/* Highway Presets */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold text-[#3D4466] block">
            {isRtl
              ? 'أو اختر المحور / الطريق السريع الأقرب إليك:'
              : 'Or Select Nearest Egyptian Highway:'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PRESET_HIGHWAY_LOCATIONS.map((loc, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCustomLocation(loc.nameEn);
                  setCustomLocationAr(loc.nameAr);
                  setGpsCoords({ lat: loc.lat, lng: loc.lng, accuracy: 12 });
                }}
                className={`min-h-[44px] p-2.5 rounded-xl text-start text-xs border transition-all flex items-start gap-2 cursor-pointer dm-press ${
                  customLocation === loc.nameEn
                    ? 'bg-[#EBF0FF] border-[#0044FC] text-[#0A1230] font-semibold'
                    : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-white hover:border-[#C9CEDB]'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#B42318] shrink-0 mt-0.5" />
                <span className="line-clamp-2 leading-snug">
                  {isRtl ? loc.nameAr : loc.nameEn}
                </span>
              </button>
            ))}
          </div>
        </div>

        <TextInput
          label={isRtl ? 'تفاصيل العلامة المميزة للموقع:' : 'Detailed Location Landmark:'}
          value={isRtl ? customLocationAr : customLocation}
          onChange={(e) => {
            setCustomLocation(e.target.value);
            setCustomLocationAr(e.target.value);
          }}
          placeholder={
            isRtl
              ? 'مثال: أمام بنزينة شل أوت، مخرج التجمع'
              : 'e.g. In front of ChillOut station, exit 24'
          }
        />
      </Card>

      {/* Service Types Selector Cards */}
      <div className="space-y-2">
        <span className="text-xs font-extrabold text-[#0A1230] block">
          {isRtl ? 'اختر نوع المساعدة الطارئة المطلوبة:' : 'Select Breakdown Assistance Type:'}
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {EXTENDED_RESCUE_OPTIONS.map((opt) => {
            const isSelected = selectedService.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-testid={`rescue-service-card-${opt.id}`}
                onClick={() => setSelectedService(opt)}
                className={`p-4 rounded-[20px] border cursor-pointer transition-all flex flex-col justify-between text-start yd-press ${
                  isSelected
                    ? 'bg-[#FDECEA] border-[#B42318] ring-2 ring-[#F5C2C0]'
                    : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB] yd-card-subtle'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div
                    className={`p-2 rounded-xl ${
                      isSelected
                        ? 'bg-[#B42318] text-white'
                        : 'bg-[#EBF0FF] text-[#0044FC]'
                    }`}
                  >
                    {getServiceIcon(opt.id)}
                  </div>
                  <span className="font-mono tabular-nums font-extrabold text-xs text-[#0A1230]">
                    {opt.basePriceEgp} {isRtl ? 'ج.م' : 'EGP'}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-xs text-[#0A1230] leading-snug">
                    {isRtl ? opt.titleAr : opt.title}
                  </h4>
                  <span className="text-[11px] text-[#5F6582] block mt-1 tabular-nums">
                    {isRtl ? 'الوصول خلال ~' : 'ETA ~'}
                    {opt.estimatedEtaMins} {isRtl ? 'دقيقة' : 'mins'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Requester Contact Information */}
      <Card padding="md" className="space-y-3 text-xs border-[#E4E7EF]">
        <h4 className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
          <PhoneCall className="w-4 h-4 text-[#0B8A4E]" />
          <span>{isRtl ? 'بيانات الاتصال ومستلم النجدة:' : 'Contact & Dispatch Details:'}</span>
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <TextInput
            label={isRtl ? 'اسم صاحب الطلب:' : 'Requester Full Name:'}
            value={requesterName}
            onChange={(e) => setRequesterName(e.target.value)}
            placeholder={isRtl ? 'أدخل اسمك' : 'Your name'}
          />
          <TextInput
            type="tel"
            forceLtr
            label={isRtl ? 'رقم الهاتف للتواصل السريع:' : 'Mobile Phone Number:'}
            value={requesterPhone}
            onChange={(e) => setRequesterPhone(e.target.value)}
            placeholder="+20 100 000 0000"
          />
        </div>
      </Card>

      {/* Verified Egyptian Emergency Hotlines Directory */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <h4 className="text-xs font-extrabold text-[#0A1230] flex items-center gap-1.5">
          <PhoneCall className="w-4 h-4 text-[#0B8A4E]" />
          <span>
            {isRtl ? 'أرقام الطوارئ والنجدة الرسمية في مصر:' : 'Official Verified Emergency Hotlines:'}
          </span>
        </h4>

        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            { name: isRtl ? 'طوارئ دريفو' : 'Drevo Rescue 24/7', number: '19884', color: 'text-[#0044FC]' },
            { name: isRtl ? 'إدارة المرور والنجدة' : 'Traffic Police (Moroor)', number: '128', color: 'text-[#0A1230]' },
            { name: isRtl ? 'الإسعاف المصري' : 'Egyptian Ambulance', number: '123', color: 'text-[#B42318]' },
            { name: isRtl ? 'شرطة النجدة الموحدة' : 'Emergency Police Dispatch', number: '122', color: 'text-[#0B8A4E]' },
          ].map((hl, i) => (
            <a
              key={i}
              href={`tel:${hl.number}`}
              className="min-h-[44px] p-3 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] hover:border-[#0044FC] hover:bg-white flex items-center justify-between transition-colors cursor-pointer"
            >
              <div>
                <span className="text-[10px] text-[#5F6582] block">{hl.name}</span>
                <span className={`font-mono tabular-nums font-black text-sm ${hl.color}`} dir="ltr">
                  {hl.number}
                </span>
              </div>
              <PhoneCall className="w-3.5 h-3.5 text-[#5F6582]" />
            </a>
          ))}
        </div>
      </Card>
    </div>
  );
};
