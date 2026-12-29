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
import { translate } from '../../helpers/translate';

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
      translate('common.ui_downloaded_certified_150_point_inspection_pdf_fo', { value0: String(car.make), value1: String(car.model) })
    );
  };

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={`${car.year} ${car.make} ${car.model} · ${car.trim}`}
      subtitle={`${isRtl ? car.showroomNameAr : car.showroomName} · ${car.mileageKm.toLocaleString()} ${translate('common.ui_km_2')}`}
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
            {translate('common.ui_download_full_pdf')}
          </DrevoButton>
          <DrevoButton variant="primary" onPress={onClose} isRtl={isRtl}>
            {translate('common.ui_done')}
          </DrevoButton>
        </View>
      }
    >
      <View style={styles.contentWrap}>
        {/* Certificate Hero Score Banner */}
        <View style={[styles.heroBanner, rtlRow(isRtl)]}>
          <View style={styles.heroLeft}>
            <Text style={[styles.heroScoreLabel, rtlText(isRtl)]}>
              {translate('common.ui_inspection_pass_score')}
            </Text>
            <View style={[styles.scoreValueRow, rtlRow(isRtl)]}>
              <Text style={styles.heroScoreNum}>{car.inspectionScore}</Text>
              <Text style={styles.heroScoreTotal}>/ 100</Text>
            </View>
            <View style={[styles.passCheckRow, rtlRow(isRtl)]}>
              <CheckCircle2 size={13} color={DREVO_COLORS.emeraldBright} />
              <Text style={styles.passCheckText}>
                {translate('common.ui_certified_grade_a_zero_defects')}
              </Text>
            </View>
          </View>

          <View style={styles.heroRight}>
            <Text style={styles.reportIdLabel}>{translate('common.ui_report_id')}</Text>
            <Text style={styles.reportIdVal}>#EGY-TECH-9821</Text>
            <Text style={styles.auditDate}>
              {translate('common.ui_oct_2026_audit')}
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
                  {translate('common.ui_1_engine_compression_powertrain')}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {s.engineCompressionPercent}% {translate('common.ui_comp')}
              </Text>
            </View>
            <Text style={[styles.pillarBody, rtlText(isRtl)]}>
              {translate('common.ui_all_cylinder_pressures_balanced_within_2_varianc')}
            </Text>
          </View>

          {/* 2. Chassis */}
          <View style={styles.pillarCard}>
            <View style={[styles.pillarHeaderRow, rtlRow(isRtl)]}>
              <View style={[styles.pillarTitleRow, rtlRow(isRtl)]}>
                <ShieldCheck size={16} color={DREVO_COLORS.cobalt} />
                <Text style={styles.pillarTitle}>
                  {translate('common.ui_2_chassis_structural_integrity')}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {translate('common.ui_100_factory_welds')}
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
                  {translate('common.ui_3_paint_thickness_metal_inspection')}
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
                  {translate('common.ui_4_obd_ii_full_ecu_module_scan')}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {translate('common.ui_0_faults')}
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
                  {translate('common.ui_5_legal_documents_traffic_clearance')}
                </Text>
              </View>
              <Text style={styles.pillarValEmerald}>
                {translate('common.ui_mokhalafat_cleared')}
              </Text>
            </View>
            <View style={styles.moroorRows}>
              <View style={[styles.moroorRow, rtlRow(isRtl)]}>
                <Text style={styles.moroorLabel}>
                  {translate('common.ui_rokhsa_validity')}
                </Text>
                <Text style={styles.moroorVal}>
                  {car.rokhsaValidMonths} {translate('common.ui_months_2')}
                </Text>
              </View>
              <View style={[styles.moroorRow, rtlRow(isRtl)]}>
                <Text style={styles.moroorLabel}>
                  {translate('common.ui_traffic_audit_date')}
                </Text>
                <Text style={styles.moroorVal}>
                  {translate('common.ui_2026_10_18_online_niyaba_verified')}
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
