import React, { useEffect, useState } from 'react';
import {
  Linking,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckCircle2,
  MapPin,
  Pause,
  Phone,
  Play,
  Radio,
  Share2,
  Truck,
} from 'lucide-react-native';
import { DrevoButton, DrevoModal } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface Props {
  visible?: boolean;
  onClose: () => void;
}

export const LiveRescueDispatchModal: React.FC<Props> = ({
  visible = true,
  onClose,
}) => {
  const { activeRescue, cancelRescue, completeRescue, language } = useApp();
  const isRtl = language === 'ar';

  const [missionStep, setMissionStep] = useState<number>(2);
  const [liveDistanceKm, setLiveDistanceKm] = useState<number>(
    activeRescue?.currentDistanceKm || 7.8
  );
  const [simulatedEta, setSimulatedEta] = useState<number>(
    activeRescue?.etaMinutes || 14
  );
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

  const handleShareLiveTracker = async () => {
    const lat = activeRescue.lat || 30.0195;
    const lng = activeRescue.lng || 31.4285;
    const text = isRtl
      ? `🚨 تتبع ونش الإنقاذ المباشر:\nالسائق: ${activeRescue.driverName}\nالمسافة المتبقية: ${liveDistanceKm} كم\nالوقت المتوقع: ${simulatedEta} دقيقة\nرابط الموقع: https://maps.google.com/?q=${lat},${lng}`
      : `🚨 Drevo Live Rescue Tracker:\nDriver: ${activeRescue.driverName}\nRemaining Distance: ${liveDistanceKm} km\nETA: ${simulatedEta} mins\nLive Location: https://maps.google.com/?q=${lat},${lng}`;

    try {
      await Share.share({ message: text });
    } catch {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      void Linking.openURL(waUrl);
    }
  };

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={
        serviceNames[activeRescue.serviceType] ||
        (isRtl ? 'مساعدة الطريق' : 'Roadside Assistance')
      }
      subtitle={isRtl ? 'تتبع ونش الإنقاذ المباشر' : 'LIVE RESCUE VEHICLE TRACKER'}
      isRtl={isRtl}
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <DrevoButton
            style={styles.flexBtn}
            variant="emerald"
            onPress={() => {
              completeRescue();
              onClose();
            }}
            leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
            isRtl={isRtl}
          >
            {isRtl ? 'تأكيد اكتمال الإنقاذ والأمان' : 'Confirm Rescue Completed'}
          </DrevoButton>
          <DrevoButton
            variant="outline"
            onPress={() => {
              cancelRescue();
              onClose();
            }}
          >
            {isRtl ? 'إلغاء الطلب' : 'Cancel'}
          </DrevoButton>
        </View>
      }
    >
      <View style={styles.contentWrap}>
        {/* Live Telemetry Radar Panel */}
        <View style={styles.telemetryPanel}>
          <View style={[styles.panelTopRow, rtlRow(isRtl)]}>
            <View style={[styles.livePill, rtlRow(isRtl)]}>
              <Radio size={12} color="#5CE19E" />
              <Text style={styles.livePillText}>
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
              </Text>
            </View>

            <TouchableOpacity accessibilityRole="button"
              onPress={handleShareLiveTracker}
              activeOpacity={0.8}
              style={[styles.shareBtn, rtlRow(isRtl)]}
            >
              <Share2 size={12} color={DREVO_COLORS.amber} />
              <Text style={styles.shareBtnText}>
                {isRtl ? 'مشاركة رابط التتبع' : 'Share Tracker'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.statsRow, rtlRow(isRtl)]}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>
                {isRtl ? 'المسافة المتبقية:' : 'Remaining Distance:'}
              </Text>
              <Text style={styles.statValueAmber}>
                {liveDistanceKm}{' '}
                <Text style={styles.statUnit}>{isRtl ? 'كم' : 'KM'}</Text>
              </Text>
            </View>

            <View style={[styles.statBox, { alignItems: isRtl ? 'flex-start' : 'flex-end' }]}>
              <Text style={styles.statLabel}>
                {isRtl ? 'الوصول المتوقع:' : 'Estimated Arrival:'}
              </Text>
              <Text style={styles.statValueGreen}>
                ~{simulatedEta}{' '}
                <Text style={styles.statUnit}>{isRtl ? 'د' : 'MIN'}</Text>
              </Text>
            </View>
          </View>

          <View style={[styles.telemetryFooter, rtlRow(isRtl)]}>
            <Text style={styles.telemetryFooterText}>
              {isRtl ? 'السرعة: ~٥٢ كم/س' : 'SPEED: ~52 KM/H'}
            </Text>
            <Text style={styles.telemetryFooterText}>
              {isRtl ? 'الدورية: ونش هيدروليك ٣ طن' : 'PATROL: ISUZU 3-TON HYDRAULIC'}
            </Text>
          </View>
        </View>

        {/* Stepper Status Progression */}
        <View style={styles.stepperCard}>
          <View style={[styles.stepperTitleRow, rtlRow(isRtl)]}>
            <Text style={styles.stepperTitle}>
              {missionStep + 1}.{' '}
              {isRtl ? stepsMeta[missionStep].titleAr : stepsMeta[missionStep].titleEn}
            </Text>
            <Text style={styles.stepperPercent}>
              {Math.round(((missionStep + 1) / 5) * 100)}%
            </Text>
          </View>

          <Text style={[styles.stepperDesc, rtlText(isRtl)]}>
            {isRtl ? stepsMeta[missionStep].descAr : stepsMeta[missionStep].descEn}
          </Text>

          {/* Progress segments */}
          <View style={styles.progressBars}>
            {[0, 1, 2, 3, 4].map((stepIdx) => (
              <View
                key={stepIdx}
                style={[
                  styles.progressBarSegment,
                  stepIdx < missionStep
                    ? styles.barCompleted
                    : stepIdx === missionStep
                    ? styles.barActive
                    : styles.barPending,
                ]}
              />
            ))}
          </View>

          {/* Stage Controls */}
          <View style={[styles.stageControlsRow, rtlRow(isRtl)]}>
            <Text style={styles.stageLabel}>
              {isRtl ? 'مراحل التتبع:' : 'Stage Controls:'}
            </Text>
            <View style={[styles.stageButtons, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                onPress={handlePrevStep}
                disabled={missionStep <= 0}
                style={[styles.stageCtrlBtn, missionStep <= 0 && { opacity: 0.4 }]}
              >
                <Text style={styles.stageCtrlText}>{isRtl ? 'السابق' : 'Prev'}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => setIsAutoMoving(!isAutoMoving)}
                style={styles.stageCtrlBtn}
              >
                {isAutoMoving ? (
                  <Pause size={10} color={DREVO_COLORS.ink} />
                ) : (
                  <Play size={10} color={DREVO_COLORS.ink} />
                )}
                <Text style={styles.stageCtrlText}>
                  {isAutoMoving ? (isRtl ? 'إيقاف' : 'Pause') : isRtl ? 'متابعة' : 'Play'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={handleNextStep}
                disabled={missionStep >= 4}
                style={[styles.stageCtrlBtnNext, missionStep >= 4 && { opacity: 0.4 }]}
              >
                <Text style={styles.stageCtrlTextWhite}>{isRtl ? 'التالي' : 'Next'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Driver & Rescue Vehicle Card */}
        <View style={[styles.driverCard, rtlRow(isRtl)]}>
          <View style={[styles.driverLeft, rtlRow(isRtl)]}>
            <View style={styles.driverIconWrap}>
              <Truck size={22} color={DREVO_COLORS.amberIcon} />
            </View>
            <View style={styles.driverInfo}>
              <View style={[styles.driverNameRow, rtlRow(isRtl)]}>
                <Text style={styles.driverName}>{activeRescue.driverName}</Text>
                <Text style={styles.driverRating}>★ {activeRescue.driverRating}</Text>
              </View>
              <Text style={styles.driverTruck}>{activeRescue.truckModel}</Text>
              <View style={styles.plateTag}>
                <Text style={styles.plateText}>{activeRescue.truckPlate}</Text>
              </View>
            </View>
          </View>

          <TouchableOpacity accessibilityRole="button"
            onPress={() => void Linking.openURL(`tel:${activeRescue.driverPhone}`)}
            activeOpacity={0.82}
            style={styles.callDriverBtn}
          >
            <Phone size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Location Details Card */}
        <View style={[styles.locationCard, rtlRow(isRtl)]}>
          <MapPin size={16} color={DREVO_COLORS.crimson} style={styles.locPin} />
          <View style={styles.locationInfo}>
            <Text style={[styles.locationLabel, rtlText(isRtl)]}>
              {isRtl ? 'موقع الاستغاثة المحدد:' : 'Dispatch Location:'}
            </Text>
            <Text style={[styles.locationAddress, rtlText(isRtl)]}>
              {isRtl ? activeRescue.locationAddressAr : activeRescue.locationAddress}
            </Text>
            {activeRescue.lat && activeRescue.lng && (
              <Text style={styles.locationCoords}>
                {isRtl
                  ? `الإحداثيات: ${activeRescue.lat}، ${activeRescue.lng} (دقة ±${activeRescue.accuracyMeters || 12} م)`
                  : `GPS: ${activeRescue.lat}, ${activeRescue.lng} (±${activeRescue.accuracyMeters || 12}m)`}
              </Text>
            )}
          </View>
        </View>
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  contentWrap: {
    gap: 14,
  },
  footerRow: {
    alignItems: 'center',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  telemetryPanel: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: '#0A1230',
    gap: 12,
  },
  panelTopRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  livePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'rgba(11, 138, 78, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(11, 138, 78, 0.4)',
    alignItems: 'center',
    gap: 6,
  },
  livePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#5CE19E',
  },
  shareBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    gap: 4,
  },
  shareBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  statBox: {
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  statValueAmber: {
    fontSize: 26,
    fontWeight: '900',
    color: DREVO_COLORS.amber,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  statValueGreen: {
    fontSize: 26,
    fontWeight: '900',
    color: '#5CE19E',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  statUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  telemetryFooter: {
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  telemetryFooterText: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  stepperCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
  },
  stepperTitleRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  stepperPercent: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  stepperDesc: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  progressBars: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 4,
  },
  progressBarSegment: {
    flex: 1,
    height: 6,
    borderRadius: 3,
  },
  barCompleted: {
    backgroundColor: DREVO_COLORS.emeraldBright,
  },
  barActive: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  barPending: {
    backgroundColor: DREVO_COLORS.border,
  },
  stageControlsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  stageLabel: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  stageButtons: {
    alignItems: 'center',
    gap: 6,
  },
  stageCtrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  stageCtrlBtnNext: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  stageCtrlText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
  stageCtrlTextWhite: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  driverCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  driverLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  driverIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverInfo: {
    flex: 1,
    gap: 2,
  },
  driverNameRow: {
    alignItems: 'center',
    gap: 6,
  },
  driverName: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  driverRating: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
  },
  driverTruck: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  plateTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    marginTop: 2,
  },
  plateText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  callDriverBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.emeraldBright,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  locationCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'flex-start',
    gap: 8,
  },
  locPin: {
    marginTop: 2,
  },
  locationInfo: {
    flex: 1,
    gap: 2,
  },
  locationLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  locationAddress: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  locationCoords: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
});
