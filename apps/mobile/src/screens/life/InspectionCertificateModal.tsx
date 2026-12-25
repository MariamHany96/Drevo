import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Activity,
  Award,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  ShieldCheck,
} from 'lucide-react-native';
import { DrevoButton, DrevoModal } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import type { MarketplaceCar } from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface Props {
  car: MarketplaceCar | null;
  visible?: boolean;
  onClose: () => void;
}

export const InspectionCertificateModal: React.FC<Props> = ({
  car,
  visible = true,
  onClose,
}) => {
  const { language, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  if (!car) return null;

  const s = car.inspectionSummary;

  const handleDownloadReport = () => {
    setShowBookingSuccessToast(
      isRtl
        ? `تم تحميل شهادة الفحص الفني المعتمدة لسيارة ${car.make} ${car.model} بنجاح!`
        : `Downloaded certified 150-Point Inspection PDF for ${car.make} ${car.model}!`
    );
  };

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={`${car.year} ${car.make} ${car.model} · ${car.trim}`}
      subtitle={`${isRtl ? car.showroomNameAr : car.showroomName} · ${car.mileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`}
      isRtl={isRtl}
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <DrevoButton
            style={styles.flexBtn}
            variant="secondary"
            onPress={handleDownloadReport}
            leftIcon={<Download size={14} color={DREVO_COLORS.cobalt} />}
            isRtl={isRtl}
          >
            {isRtl ? 'تحميل التقرير الكامل' : 'Download Full PDF'}
          </DrevoButton>
          <DrevoButton variant="primary" onPress={onClose} isRtl={isRtl}>
            {isRtl ? 'إغلاق' : 'Done'}
          </DrevoButton>
        </View>
      }
    >
      <View style={styles.contentWrap}>
        {/* Certificate Hero Score Banner */}
        <View style={[styles.heroBanner, rtlRow(isRtl)]}>
          <View style={styles.heroLeft}>
            <Text style={[styles.heroScoreLabel, rtlText(isRtl)]}>
              {isRtl ? 'نتيجة اجتياز الفحص' : 'INSPECTION PASS SCORE'}
            </Text>
            <View style={[styles.scoreValueRow, rtlRow(isRtl)]}>
              <Text style={styles.heroScoreNum}>{car.inspectionScore}</Text>
              <Text style={styles.heroScoreTotal}>/ 100</Text>
            </View>
            <View style={[styles.passCheckRow, rtlRow(isRtl)]}>
              <CheckCircle2 size={13} color={DREVO_COLORS.emeraldBright} />
              <Text style={styles.passCheckText}>
                {isRtl
                  ? 'اجتازت الفحص الفني المعتمد بدون ملاحظات جوهرية'
                  : 'Certified Grade A · Zero Defects'}
              </Text>
            </View>
          </View>

          <View style={styles.heroRight}>
            <Text style={styles.reportIdLabel}>{isRtl ? 'رقم التقرير' : 'REPORT ID'}</Text>
            <Text style={styles.reportIdVal}>#EGY-TECH-9821</Text>
            <Text style={styles.auditDate}>
              {isRtl ? 'فحص أكتوبر ٢٠٢٦' : 'Oct 2026 Audit'}
            </Text>
          </View>
        </View>

        {/* 5 Core Technical Pillars */}
        <View style={styles.pillarsList}>
          {/* 1. Engine */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <Activity size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.pillarTitle}>
                  {isRtl
                    ? '١. كفاءة المحرك وناقل الحركة'
                    : '1. Engine Compression & Powertrain'}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {s.engineCompressionPercent}% {isRtl ? 'كفاءة' : 'Comp.'}
              </Text>
            </View>
            <Text style={[styles.pillarBody, rtlText(isRtl)]}>
              {isRtl
                ? 'تم قياس ضغط البساتم الأربعة بجهاز الضغط الرقمي. لا يوجد أي تسريب زيت أو دخان عادم. الفتيس ينقل بسلاسة بدون نتعة.'
                : 'All cylinder pressures balanced within 2% variance. Dry seals, zero oil burning or catalytic deterioration.'}
            </Text>
          </View>

          {/* 2. Chassis */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <ShieldCheck size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.pillarTitle}>
                  {isRtl
                    ? '٢. الشاسيه والقوايم وسلامة الهيكل'
                    : '2. Chassis & Structural Integrity'}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {isRtl ? 'سليم ١٠٠٪ فابريكا' : '100% Factory Welds'}
              </Text>
            </View>
            <Text style={[styles.pillarBody, rtlText(isRtl)]}>
              {isRtl ? s.chassisConditionAr : s.chassisCondition}
            </Text>
          </View>

          {/* 3. Paint */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <Award size={16} color={DREVO_COLORS.amberIcon} />
                <Text style={styles.pillarTitle}>
                  {isRtl
                    ? '٣. فحص سماكة الطلاء والمعادن'
                    : '3. Paint Thickness & Metal Inspection'}
                </Text>
              </View>
              <Text style={styles.pillarValMono}>85 - 110 µm</Text>
            </View>
            <Text style={[styles.pillarBody, rtlText(isRtl)]}>
              {isRtl ? s.paintStatusAr : s.paintStatus}
            </Text>
          </View>

          {/* 4. OBD-II */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <Cpu size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.pillarTitle}>
                  {isRtl
                    ? '٤. فحص كمبيوتر السيارة الشامل'
                    : '4. OBD-II Full ECU Module Scan'}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {isRtl ? 'صفر أعطال' : '0 Faults'}
              </Text>
            </View>
            <Text style={[styles.pillarBody, rtlText(isRtl)]}>
              {isRtl ? s.obdScanStatusAr : s.obdScanStatus}
            </Text>
          </View>

          {/* 5. Moroor Documents */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <FileText size={16} color={DREVO_COLORS.emeraldBright} />
                <Text style={styles.pillarTitle}>
                  {isRtl
                    ? '٥. تدقيق أوراق المرور والترخيص'
                    : '5. Legal Documents & Traffic Clearance'}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {isRtl ? 'شهادة مخالفات نظيفة' : 'Mokhalafat Cleared'}
              </Text>
            </View>
            <View style={styles.moroorRows}>
              <View style={[styles.moroorRow, rtlRow(isRtl)]}>
                <Text style={styles.moroorLabel}>
                  {isRtl ? 'صلاحية رخصة التسيير:' : 'Rokhsa Validity:'}
                </Text>
                <Text style={styles.moroorVal}>
                  {car.rokhsaValidMonths} {isRtl ? 'شهراً متبقية' : 'months'}
                </Text>
              </View>
              <View style={[styles.moroorRow, rtlRow(isRtl)]}>
                <Text style={styles.moroorLabel}>
                  {isRtl ? 'تاريخ الشهادة الإلكترونية:' : 'Traffic Audit Date:'}
                </Text>
                <Text style={styles.moroorVal}>
                  {isRtl
                    ? '٢٠٢٦-١٠-١٨ (موثق إلكترونياً بالنيابة)'
                    : '2026-10-18 (Online Niyaba Verified)'}
                </Text>
              </View>
            </View>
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
  heroBanner: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
    borderWidth: 1,
    borderColor: DREVO_COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
  },
  heroScoreLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.emerald,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  scoreValueRow: {
    alignItems: 'baseline',
    gap: 2,
  },
  heroScoreNum: {
    fontSize: 32,
    fontWeight: '900',
    color: DREVO_COLORS.emerald,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  heroScoreTotal: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  passCheckRow: {
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  passCheckText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  heroRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  reportIdLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  reportIdVal: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  auditDate: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
    marginTop: 2,
  },
  pillarsList: {
    gap: 10,
  },
  pillarCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 6,
  },
  pillarHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pillarTitleRow: {
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  pillarTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pillarValEmerald: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  pillarValMono: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  pillarBody: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 16,
  },
  moroorRows: {
    gap: 4,
    paddingTop: 4,
  },
  moroorRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  moroorLabel: {
    fontSize: 11,
    color: DREVO_COLORS.inkSecondary,
  },
  moroorVal: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
});
