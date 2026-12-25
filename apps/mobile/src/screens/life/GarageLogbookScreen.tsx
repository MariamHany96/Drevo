import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Calendar,
  Car,
  Check,
  Plus,
  Wrench,
} from 'lucide-react-native';
import { CobaltWaveHeader, DrevoButton, DrevoLogo } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

export const GarageLogbookScreen: React.FC<{ onOpenAddRecord: () => void }> = ({
  onOpenAddRecord,
}) => {
  const { garageVehicle, updateMileage, language, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const [isEditingKm, setIsEditingKm] = useState(false);
  const [kmInput, setKmInput] = useState(garageVehicle.currentMileageKm.toString());
  const [showMoroorGuide, setShowMoroorGuide] = useState(false);

  const kmSinceOilChange = garageVehicle.currentMileageKm - garageVehicle.engineOilLastChangedKm;
  const kmRemainingOil = Math.max(0, garageVehicle.engineOilIntervalKm - kmSinceOilChange);
  const oilPercentUsed = Math.min(
    100,
    Math.round((kmSinceOilChange / garageVehicle.engineOilIntervalKm) * 100)
  );

  const handleSaveKm = () => {
    const val = Number(kmInput);
    if (!isNaN(val) && val > 0) {
      updateMileage(val);
      setIsEditingKm(false);
      setShowBookingSuccessToast(
        isRtl
          ? `تم تحديث قراءة العداد إلى ${val.toLocaleString()} كم.`
          : `Odometer updated to ${val.toLocaleString()} KM.`
      );
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Drevo Vehicle Hero Wave */}
      <CobaltWaveHeader variant="hero" isRtl={isRtl} style={styles.heroHeader}>
        <View style={[styles.headerTopRow, rtlRow(isRtl)]}>
          <DrevoLogo variant="light" size="xs" />
          <DrevoButton
            size="sm"
            variant="secondary"
            onPress={onOpenAddRecord}
            leftIcon={<Plus size={14} color={DREVO_COLORS.cobalt} />}
            isRtl={isRtl}
          >
            {isRtl ? 'تسجيل صيانة' : 'Add Log'}
          </DrevoButton>
        </View>

        <View style={[styles.vehicleHeroRow, rtlRow(isRtl)]}>
          <View style={styles.carIconWrap}>
            <Car size={26} color={DREVO_COLORS.amber} />
          </View>
          <View style={styles.vehicleHeroInfo}>
            <Text style={[styles.heroSubLabel, rtlText(isRtl)]}>
              {isRtl ? 'كراج دريفو الرقمي للسيارة' : 'DREVO DIGITAL GARAGE LOGBOOK'}
            </Text>
            <Text style={[styles.heroCarName, rtlText(isRtl)]}>
              {garageVehicle.year}{' '}
              {isRtl ? garageVehicle.makeAr || garageVehicle.make : garageVehicle.make}{' '}
              {isRtl ? garageVehicle.modelAr || garageVehicle.model : garageVehicle.model}
            </Text>
            <Text style={styles.plateNumber}>
              {garageVehicle.plateNumber}
            </Text>
          </View>
        </View>

        {/* Odometer & Traffic Unit */}
        <View style={[styles.statsBar, rtlRow(isRtl)]}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, rtlText(isRtl)]}>
              {isRtl ? 'العداد الكلي الحالي:' : 'Current Odometer:'}
            </Text>
            {isEditingKm ? (
              <View style={[styles.editKmRow, rtlRow(isRtl)]}>
                <TextInput
                  keyboardType="numeric"
                  value={kmInput}
                  onChangeText={setKmInput}
                  style={styles.kmInput}
                />
                <DrevoButton size="xs" variant="secondary" onPress={handleSaveKm}>
                  {isRtl ? 'حفظ' : 'OK'}
                </DrevoButton>
              </View>
            ) : (
              <View style={[styles.kmDisplayRow, rtlRow(isRtl)]}>
                <Text style={styles.kmNum}>
                  {garageVehicle.currentMileageKm.toLocaleString()}
                </Text>
                <Text style={styles.kmUnit}>{isRtl ? 'كم' : 'KM'}</Text>
                <TouchableOpacity accessibilityRole="button"
                  onPress={() => setIsEditingKm(true)}
                  style={styles.editBtn}
                >
                  <Text style={styles.editText}>{isRtl ? 'تعديل' : 'Edit'}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View style={[styles.statItem, { alignItems: isRtl ? 'flex-start' : 'flex-end' }]}>
            <Text style={[styles.statLabel, rtlText(isRtl)]}>
              {isRtl ? 'وحدة المرور التابع لها:' : 'Moroor Traffic Unit:'}
            </Text>
            <Text style={styles.trafficUnitText}>
              {isRtl ? garageVehicle.trafficUnitMoroorAr : garageVehicle.trafficUnitMoroor}
            </Text>
          </View>
        </View>
      </CobaltWaveHeader>

      <View style={styles.bodyWrap}>
        {/* Proactive Smart Reminders */}
        <View style={styles.remindersWrap}>
          <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
            {isRtl ? 'التنبيهات الذكية للصيانة والتراخيص:' : 'Proactive Smart Automotive Reminders:'}
          </Text>

          {/* 1. Engine Oil Change Alert */}
          <View
            style={[
              styles.reminderCard,
              kmRemainingOil <= 500 ? styles.reminderCardAmber : styles.reminderCardDefault,
            ]}
          >
            <View style={[styles.reminderTopRow, rtlRow(isRtl)]}>
              <View style={[styles.reminderLeft, rtlRow(isRtl)]}>
                <View style={styles.wrenchIconWrap}>
                  <Wrench size={16} color={DREVO_COLORS.amberIcon} />
                </View>
                <View style={styles.reminderInfo}>
                  <Text style={[styles.reminderTitle, rtlText(isRtl)]}>
                    {isRtl
                      ? 'موعد تغيير زيت المحرك والفلتر'
                      : 'Engine Oil & Filter Service Due'}
                  </Text>
                  <Text style={[styles.reminderSub, rtlText(isRtl)]}>
                    {isRtl
                      ? `متبقي ${kmRemainingOil.toLocaleString()} كم فقط على صيانة الـ ٥,٠٠٠ كم`
                      : `${kmRemainingOil.toLocaleString()} KM remaining before 5,000 KM threshold`}
                  </Text>
                </View>
              </View>

              <Text style={styles.percentText}>
                {oilPercentUsed}% {isRtl ? 'مستهلك' : 'used'}
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.oilProgressBarTrack}>
              <View
                style={[
                  styles.oilProgressBarFill,
                  {
                    width: `${oilPercentUsed}%`,
                    backgroundColor: kmRemainingOil <= 500 ? DREVO_COLORS.amber : DREVO_COLORS.emeraldBright,
                  },
                ]}
              />
            </View>
          </View>

          {/* 2. Moroor Registration & Insurance */}
          <View style={styles.reminderCard}>
            <View style={[styles.reminderTopRow, rtlRow(isRtl)]}>
              <View style={[styles.reminderLeft, rtlRow(isRtl)]}>
                <View style={styles.calendarIconWrap}>
                  <Calendar size={16} color={DREVO_COLORS.cobalt} />
                </View>
                <View style={styles.reminderInfo}>
                  <Text style={[styles.reminderTitle, rtlText(isRtl)]}>
                    {isRtl ? 'تجديد رخصة تسيير السيارة والتأمين' : 'Moroor Registration & Insurance'}
                  </Text>
                  <Text style={[styles.reminderSub, rtlText(isRtl)]}>
                    {isRtl
                      ? 'سارية حتى ١٥ أبريل ٢٠٢٧ · تأمين أليانز شامل'
                      : 'Valid until April 15, 2027 · Allianz Comprehensive'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity accessibilityRole="button"
                onPress={() => setShowMoroorGuide(!showMoroorGuide)}
                style={styles.guideToggleBtn}
              >
                <Text style={styles.guideToggleText}>
                  {showMoroorGuide
                    ? isRtl
                      ? 'إخفاء الدليل'
                      : 'Hide'
                    : isRtl
                    ? 'دليل الفحص'
                    : 'Checklist'}
                </Text>
              </TouchableOpacity>
            </View>

            {showMoroorGuide && (
              <View style={styles.guideBox}>
                <Text style={[styles.guideBoxTitle, rtlText(isRtl)]}>
                  {isRtl ? 'متطلبات تجديد رخصة السيارة بوحدة المرور:' : 'Moroor Inspection Checklist:'}
                </Text>
                <View style={styles.guideItemsList}>
                  {[
                    isRtl
                      ? 'شهادة براءة الذمة (شهادة المخالفات من نيابة المرور)'
                      : 'Electronic traffic violation clearance (Mokhalafat)',
                    isRtl
                      ? 'طفاية حريق سارية الإنتاج (تاريخ أقل من ٥ سنوات ومعبأة)'
                      : 'Valid certified fire extinguisher (under 5 years)',
                    isRtl
                      ? 'المثلث العاكس وشنطة الإسعافات الأولية'
                      : 'Reflective hazard triangle & first aid kit',
                    isRtl
                      ? 'الملصق الإلكتروني وسداد رسوم التطوير'
                      : 'Electronic RFID windshield sticker',
                  ].map((line, idx) => (
                    <View key={idx} style={[styles.guideItemRow, rtlRow(isRtl)]}>
                      <Check size={14} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.guideItemText, rtlText(isRtl)]}>{line}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Service History Timeline Logs */}
        <View style={styles.historyCard}>
          <View style={[styles.historyHeader, rtlRow(isRtl)]}>
            <Text style={styles.historyTitle}>
              {isRtl ? 'سجل الصيانات والفواتير الموثقة:' : 'Itemized Maintenance History:'}
            </Text>
            <Text style={styles.historyCount}>
              {garageVehicle.serviceLogs.length} {isRtl ? 'سجلات' : 'records'}
            </Text>
          </View>

          {garageVehicle.serviceLogs.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Wrench size={28} color={DREVO_COLORS.inkMuted} />
              <Text style={styles.emptyTitle}>
                {isRtl ? 'لا توجد سجلات صيانة بعد' : 'No Maintenance Logs Yet'}
              </Text>
              <Text style={styles.emptySub}>
                {isRtl
                  ? 'ابدأ بتوثيق صيانات سيارتك للحفاظ على قيمتها عند إعادة البيع.'
                  : 'Log your first oil change or service invoice to track vehicle resale value.'}
              </Text>
              <DrevoButton size="sm" variant="secondary" onPress={onOpenAddRecord}>
                {isRtl ? 'إضافة أول سجل' : 'Add First Record'}
              </DrevoButton>
            </View>
          ) : (
            <View style={styles.logsList}>
              {garageVehicle.serviceLogs.map((log) => (
                <View key={log.id} style={styles.logCard}>
                  <View style={[styles.logTopRow, rtlRow(isRtl)]}>
                    <View style={styles.logInfoWrap}>
                      <Text style={[styles.logTitle, rtlText(isRtl)]}>
                        {isRtl ? log.titleAr : log.title}
                      </Text>
                      <Text style={[styles.logMeta, rtlText(isRtl)]}>
                        {log.date} · {log.mileageKm.toLocaleString()} {isRtl ? 'كم' : 'KM'} ·{' '}
                        {isRtl ? log.serviceCenterAr || log.serviceCenter : log.serviceCenter}
                      </Text>
                    </View>
                    <Text style={styles.logCost}>
                      {log.costEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                    </Text>
                  </View>

                  {(isRtl ? log.notesAr || log.notes : log.notes) ? (
                    <Text style={[styles.logNotes, rtlText(isRtl)]}>
                      {isRtl ? log.notesAr || log.notes : log.notes}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          )}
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
  vehicleHeroRow: {
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  carIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehicleHeroInfo: {
    flex: 1,
    gap: 2,
  },
  heroSubLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DCE4FF',
    letterSpacing: 0.5,
  },
  heroCarName: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  plateNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  statsBar: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statItem: {
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
  },
  kmDisplayRow: {
    alignItems: 'baseline',
    gap: 4,
  },
  kmNum: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  kmUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
  },
  editBtn: {
    marginStart: 4,
  },
  editText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amber,
  },
  editKmRow: {
    alignItems: 'center',
    gap: 6,
  },
  kmInput: {
    width: 90,
    height: 32,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 8,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  trafficUnitText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bodyWrap: {
    paddingHorizontal: 16,
    gap: 14,
  },
  remindersWrap: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  reminderCard: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  reminderCardAmber: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
  },
  reminderCardDefault: {},
  reminderTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  reminderLeft: {
    flex: 1,
    alignItems: 'center',
    gap: 10,
  },
  wrenchIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderInfo: {
    flex: 1,
    gap: 2,
  },
  reminderTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  reminderSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  percentText: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.amberTextDeep,
  },
  oilProgressBarTrack: {
    width: '100%',
    height: 6,
    borderRadius: 3,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  oilProgressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  guideToggleBtn: {
    paddingVertical: 2,
  },
  guideToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  guideBox: {
    marginTop: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 6,
  },
  guideBoxTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  guideItemsList: {
    gap: 4,
  },
  guideItemRow: {
    alignItems: 'center',
    gap: 6,
  },
  guideItemText: {
    flex: 1,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  historyCard: {
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
    ...DREVO_SHADOWS.cardSubtle,
  },
  historyHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  historyCount: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  emptyWrap: {
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  emptySub: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 4,
  },
  logsList: {
    gap: 10,
  },
  logCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  logTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  logInfoWrap: {
    flex: 1,
  },
  logTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  logMeta: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  logCost: {
    fontSize: 13,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  logNotes: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
});
