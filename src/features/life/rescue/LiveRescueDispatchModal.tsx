import React, { useState, useEffect } from 'react';
import { useApp } from '@core/store/AppContext';
import {
  Truck,
  Phone,
  MapPin,
  CheckCircle2,
  AlertOctagon,
  Share2,
  Radio,
  Play,
  Pause,
} from 'lucide-react';
import { Button, Modal } from '@shared/ui';

interface Props {
  onClose: () => void;
}

export const LiveRescueDispatchModal: React.FC<Props> = ({ onClose }) => {
  const { activeRescue, cancelRescue, completeRescue, language } = useApp();
  const isRtl = language === 'ar';

  const [missionStep, setMissionStep] = useState<number>(2);
  const [liveDistanceKm, setLiveDistanceKm] = useState<number>(
    activeRescue?.currentDistanceKm || 7.8
  );
  const [simulatedEta, setSimulatedEta] = useState<number>(activeRescue?.etaMinutes || 14);
  const [isAutoMoving, setIsAutoMoving] = useState<boolean>(true);

  useEffect(() => {
    if (!isAutoMoving || missionStep !== 2) return;

    const timer = setInterval(() => {
      setLiveDistanceKm((prev) => {
        if (prev <= 0.6) {
          setMissionStep(3);
          return 0.2;
        }
        return Number((prev - 0.4).toFixed(1));
      });

      setSimulatedEta((prev) => (prev > 2 ? prev - 1 : 2));
    }, 6000);

    return () => clearInterval(timer);
  }, [isAutoMoving, missionStep]);

  if (!activeRescue) return null;

  const serviceNames: Record<string, string> = {
    towing_wensh: isRtl ? 'ونش إنقاذ مسطحة هيدروليكية' : 'Hydraulic Flatbed Towing (Wensh)',
    battery_jump: isRtl ? 'شحن / تبديل بطارية فوري' : 'Battery Jumpstart / Delivery',
    flat_tire: isRtl ? 'تغيير الإطار الاحتياطي (الاستبن)' : 'Emergency Spare Tire Swap',
    mobile_mechanic: isRtl ? 'ميكانيكي طوارئ متنقل' : 'Mobile Diagnostic Mechanic',
    emergency_fuel: isRtl ? 'توصيل بنزين طوارئ (١٠ لتر)' : 'Emergency Fuel Delivery (10L)',
  };

  const stepsMeta = [
    {
      titleEn: 'Request Logged',
      titleAr: 'تم تسجيل الاستغاثة',
      descEn: 'Drevo 24/7 Operations notified Cairo Central Patrol.',
      descAr: 'تم إخطار غرفة عمليات دريفو المركزية وتأكيد البلاغ.',
    },
    {
      titleEn: 'Patrol Assigned',
      titleAr: 'تم تعيين الونش',
      descEn: 'Capt. Mohamed "Abu Ali" confirmed dispatch with heavy flatbed.',
      descAr: 'الكابتن محمد أبو علي استلم البلاغ وبدأ تجهيز الونش الهيدروليك.',
    },
    {
      titleEn: 'Vehicle En Route',
      titleAr: 'الونش في الطريق إليك',
      descEn: 'Live GPS navigation tracking vehicle movement on Cairo expressway.',
      descAr: 'الونش يتحرك باتجاه موقعك عبر المحور مع تتبع حي للسرعة والمسافة.',
    },
    {
      titleEn: 'Arrived On Scene',
      titleAr: 'وصل الونش للموقع',
      descEn: 'Patrol arrived! Hazard safety cones and hydraulic ramp deployed.',
      descAr: 'وصل الونش لموقع سيارتك مع وضع الأقماع التحذيرية وتأمين الطريق.',
    },
    {
      titleEn: 'Rescue Resolved',
      titleAr: 'تم الإنقاذ والأمان',
      descEn: 'Vehicle secured or serviced safely. Mission completed.',
      descAr: 'تم حل المشكلة وتأمين السيارة بأمان كامل وإغلاق البلاغ.',
    },
  ];

  const handleNextStep = () => {
    setMissionStep((prev) => Math.min(prev + 1, 4));
    if (missionStep === 1) {
      setLiveDistanceKm(5.2);
      setSimulatedEta(9);
    } else if (missionStep === 2) {
      setLiveDistanceKm(0.3);
      setSimulatedEta(1);
    }
  };

  const handlePrevStep = () => {
    setMissionStep((prev) => Math.max(prev - 1, 0));
  };

  const handleShareLiveTracker = () => {
    const lat = activeRescue.lat || 30.0195;
    const lng = activeRescue.lng || 31.4285;
    const text = isRtl
      ? `🚨 تتبع ونش الإنقاذ المباشر:\nالسائق: ${activeRescue.driverName}\nالمسافة المتبقية: ${liveDistanceKm} كم\nالوقت المتوقع: ${simulatedEta} دقيقة\nرابط الموقع: https://maps.google.com/?q=${lat},${lng}`
      : `🚨 Drevo Live Rescue Tracker:\nDriver: ${activeRescue.driverName}\nRemaining Distance: ${liveDistanceKm} km\nETA: ${simulatedEta} mins\nLive Location: https://maps.google.com/?q=${lat},${lng}`;

    const anchor = document.createElement('a');
    anchor.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={serviceNames[activeRescue.serviceType] || (isRtl ? 'مساعدة الطريق' : 'Roadside Assistance')}
      subtitle={isRtl ? 'تتبع ونش الإنقاذ المباشر' : 'LIVE RESCUE VEHICLE TRACKER'}
      icon={<AlertOctagon className="w-4 h-4 text-[#B42318]" />}
      maxWidth="lg"
      footer={
        <div className="flex items-center gap-2">
          <Button
            className="flex-1"
            variant="emerald"
            data-testid="complete-rescue-btn"
            onClick={() => {
              completeRescue();
              onClose();
            }}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isRtl ? 'تأكيد اكتمال الإنقاذ والأمان' : 'Confirm Rescue Completed'}
          </Button>
          <Button
            variant="secondary"
            data-testid="cancel-rescue-btn"
            onClick={() => {
              cancelRescue();
              onClose();
            }}
          >
            {isRtl ? 'إلغاء الطلب' : 'Cancel'}
          </Button>
        </div>
      }
    >
      <div className="space-y-3.5 text-xs">
        {/* Live Telemetry Map Card (Drevo Hero Radar Panel) */}
        <div className="dm-herohead relative rounded-2xl overflow-hidden border border-[#0A1230] p-4 text-white space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#0B8A4E]/25 text-[#5CE19E] font-bold text-[10px] border border-[#0B8A4E]/40 flex items-center gap-1.5">
              <Radio className="w-3 h-3 animate-pulse text-[#5CE19E]" />
              <span>
                {missionStep === 3
                  ? isRtl
                    ? 'الونش وصل للموقع'
                    : 'Patrol Arrived'
                  : missionStep === 4
                  ? isRtl
                    ? 'اكتملت المهمة'
                    : 'Mission Resolved'
                  : isRtl
                  ? 'تتبع مباشر'
                  : 'Active GPS Stream'}
              </span>
            </span>

            <button
              type="button"
              onClick={handleShareLiveTracker}
              className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold flex items-center gap-1 border border-white/20 transition-colors cursor-pointer dm-press"
            >
              <Share2 className="w-3 h-3 text-[#FFB547]" />
              <span>{isRtl ? 'مشاركة رابط التتبع' : 'Share Tracker'}</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <span className="text-[10px] text-white/70 block font-mono">
                {isRtl ? 'المسافة المتبقية:' : 'Remaining Distance:'}
              </span>
              <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-[#FFB547]">
                {liveDistanceKm} <span className="text-xs font-bold text-white/75">{isRtl ? 'كم' : 'KM'}</span>
              </span>
            </div>

            <div className="text-end">
              <span className="text-[10px] text-white/70 block font-mono">
                {isRtl ? 'الوصول المتوقع:' : 'Estimated Arrival:'}
              </span>
              <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-[#5CE19E]">
                ~{simulatedEta} <span className="text-xs font-bold text-white/75">{isRtl ? 'د' : 'MIN'}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[10px] text-white/75 font-mono border-t border-white/10 pt-2">
            <span>{isRtl ? 'السرعة: ~٥٢ كم/س' : 'SPEED: ~52 KM/H'}</span>
            <span>{isRtl ? 'الدورية: ونش هيدروليك ٣ طن' : 'PATROL: ISUZU 3-TON HYDRAULIC'}</span>
          </div>
        </div>

        {/* Stepper Status Progression */}
        <div className="p-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-extrabold">
            <span className="text-[#0A1230]">
              {missionStep + 1}. {isRtl ? stepsMeta[missionStep].titleAr : stepsMeta[missionStep].titleEn}
            </span>
            <span className="font-mono tabular-nums text-[#0044FC]">
              {Math.round(((missionStep + 1) / 5) * 100)}%
            </span>
          </div>

          <p className="text-[11px] text-[#3D4466] leading-relaxed">
            {isRtl ? stepsMeta[missionStep].descAr : stepsMeta[missionStep].descEn}
          </p>

          <div className="grid grid-cols-5 gap-1.5 pt-1">
            {[0, 1, 2, 3, 4].map((stepIdx) => (
              <div
                key={stepIdx}
                className={`h-2 rounded-full transition-all duration-300 ${
                  stepIdx < missionStep
                    ? 'bg-[#0B8A4E]'
                    : stepIdx === missionStep
                    ? 'bg-[#0044FC]'
                    : 'bg-[#E4E7EF]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E4E7EF] text-[11px]">
            <span className="text-[#5F6582] text-[10px]">
              {isRtl ? 'مراحل التتبع:' : 'Stage Controls:'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevStep}
                disabled={missionStep <= 0}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#E4E7EF] hover:bg-[#F6F7FA] disabled:opacity-40 text-[#3D4466] text-[10px] font-bold cursor-pointer"
              >
                {isRtl ? 'السابق' : 'Prev'}
              </button>
              <button
                type="button"
                onClick={() => setIsAutoMoving(!isAutoMoving)}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-[#E4E7EF] hover:bg-[#F6F7FA] text-[#3D4466] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
              >
                {isAutoMoving ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
                <span>{isAutoMoving ? (isRtl ? 'إيقاف' : 'Pause') : isRtl ? 'متابعة' : 'Play'}</span>
              </button>
              <button
                type="button"
                data-testid="tracker-next-step-btn"
                onClick={handleNextStep}
                disabled={missionStep >= 4}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#0044FC] hover:bg-[#0030B8] disabled:opacity-40 text-white text-[10px] font-bold cursor-pointer"
              >
                {isRtl ? 'التالي' : 'Next'}
              </button>
            </div>
          </div>
        </div>

        {/* Driver & Rescue Vehicle Card */}
        <div className="p-3.5 rounded-2xl bg-white border border-[#E4E7EF] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF4DC] border border-[#F5DFA8] flex items-center justify-center text-[#C27803] shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="font-extrabold text-sm text-[#0A1230]">
                  {activeRescue.driverName}
                </h4>
                <span className="text-[11px] text-[#C27803] font-bold tabular-nums">
                  ★ {activeRescue.driverRating}
                </span>
              </div>
              <p className="text-[11px] text-[#5F6582] mt-0.5">{activeRescue.truckModel}</p>
              <span
                className="inline-block mt-1 font-mono font-bold text-[11px] px-2 py-0.5 rounded bg-[#F6F7FA] border border-[#E4E7EF] text-[#0A1230]"
                dir="ltr"
              >
                {activeRescue.truckPlate}
              </span>
            </div>
          </div>

          <a
            href={`tel:${activeRescue.driverPhone}`}
            data-testid="call-patrol-driver-btn"
            className="p-3 rounded-2xl bg-[#0B8A4E] hover:bg-[#08713F] text-white transition-transform active:scale-95 shrink-0 cursor-pointer"
            title={isRtl ? 'اتصال مباشر بالسائق' : 'Call Patrol Captain'}
          >
            <Phone className="w-5 h-5" />
          </a>
        </div>

        {/* Location Details Card */}
        <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-start gap-2.5">
          <MapPin className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
          <div>
            <span className="text-[10px] text-[#5F6582] block font-semibold">
              {isRtl ? 'موقع الاستغاثة المحدد:' : 'Dispatch Location:'}
            </span>
            <span className="font-bold text-xs text-[#0A1230]">
              {isRtl ? activeRescue.locationAddressAr : activeRescue.locationAddress}
            </span>
            {activeRescue.lat && activeRescue.lng && (
              <span className="text-[10px] text-[#5F6582] block font-mono mt-0.5">
                {isRtl
                  ? `الإحداثيات: ${activeRescue.lat}، ${activeRescue.lng} (دقة ±${activeRescue.accuracyMeters || 12} م)`
                  : `GPS: ${activeRescue.lat}, ${activeRescue.lng} (±${activeRescue.accuracyMeters || 12}m)`}
              </span>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};
