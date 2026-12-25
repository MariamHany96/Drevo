import React from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DREVO_ASSETS, resolveImageSource } from '../../assets/drevoAssets';
import { DrevoButton, DrevoModal } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import type { MarketplaceCar } from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_TYPE,
} from '../../theme/drevoTheme';

interface Props {
  cars: MarketplaceCar[];
  visible?: boolean;
  onClose: () => void;
  onOpenInspection: (car: MarketplaceCar) => void;
}

export const CarComparisonDrawer: React.FC<Props> = ({
  cars,
  visible = true,
  onClose,
  onOpenInspection,
}) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  if (cars.length < 2) return null;

  const [carA, carB] = cars;

  const formatFuel = (fuel: string) => {
    if (!isRtl) return fuel;
    const f = fuel.toLowerCase();
    if (f.includes('petrol') || f.includes('gas')) return 'بنزين';
    if (f.includes('hybrid')) return 'هايبرد';
    if (f.includes('electric')) return 'كهرباء';
    if (f.includes('diesel')) return 'سولار';
    return fuel;
  };

  const formatTransmission = (tx: string) => {
    if (!isRtl) return tx.toUpperCase();
    return tx.toLowerCase() === 'automatic'
      ? 'أوتوماتيك'
      : tx.toLowerCase() === 'manual'
      ? 'مانيوال'
      : tx;
  };

  const comparisonRows = [
    {
      labelEn: 'Showroom Price',
      labelAr: 'السعر بالمعرض',
      valA: `${carA.priceEgp.toLocaleString()} ${isRtl ? 'ج.م' : 'EGP'}`,
      valB: `${carB.priceEgp.toLocaleString()} ${isRtl ? 'ج.م' : 'EGP'}`,
      highlight: true,
    },
    {
      labelEn: 'Model Year',
      labelAr: 'سنة الموديل',
      valA: String(carA.year),
      valB: String(carB.year),
    },
    {
      labelEn: 'Odometer Mileage',
      labelAr: 'قراءة العداد',
      valA: `${carA.mileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`,
      valB: `${carB.mileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`,
    },
    {
      labelEn: 'Technical Inspection Score',
      labelAr: 'نتيجة الفحص الفني',
      valA: `${carA.inspectionScore}/100 ${isRtl ? 'فحص معتمد' : 'Grade A'}`,
      valB: `${carB.inspectionScore}/100 ${isRtl ? 'فحص معتمد' : 'Grade A'}`,
      highlight: true,
    },
    {
      labelEn: 'Engine Displacement',
      labelAr: 'سعة المحرك',
      valA: `${carA.engineCc} ${isRtl ? 'سي سي' : 'CC'} (${formatFuel(carA.fuelType)})`,
      valB: `${carB.engineCc} ${isRtl ? 'سي سي' : 'CC'} (${formatFuel(carB.fuelType)})`,
    },
    {
      labelEn: 'Transmission',
      labelAr: 'ناقل الحركة',
      valA: formatTransmission(carA.transmission),
      valB: formatTransmission(carB.transmission),
    },
    {
      labelEn: 'Paint Condition',
      labelAr: 'حالة الطلاء والصاج',
      valA: isRtl ? carA.inspectionSummary.paintStatusAr : carA.inspectionSummary.paintStatus,
      valB: isRtl ? carB.inspectionSummary.paintStatusAr : carB.inspectionSummary.paintStatus,
    },
    {
      labelEn: 'Moroor License Validity',
      labelAr: 'صلاحية الرخصة',
      valA: `${carA.rokhsaValidMonths} ${isRtl ? 'شهراً' : 'months'}`,
      valB: `${carB.rokhsaValidMonths} ${isRtl ? 'شهراً' : 'months'}`,
    },
    {
      labelEn: 'Owner History',
      labelAr: 'عدد الملاك السابقين',
      valA: carA.singleOwner
        ? isRtl
          ? 'مالك أول من الزيرو'
          : 'Single Owner'
        : isRtl
        ? 'مالك ثاني'
        : '2nd Owner',
      valB: carB.singleOwner
        ? isRtl
          ? 'مالك أول من الزيرو'
          : 'Single Owner'
        : isRtl
        ? 'مالك ثاني'
        : '2nd Owner',
    },
  ];

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={isRtl ? 'مقارنة فنية جنب إلى جنب' : 'Side-by-Side Model Comparison'}
      subtitle={isRtl ? 'مقارنة المواصفات والفحص الفني ١٥٠ نقطة' : 'Technical & 150-point audit comparison'}
      isRtl={isRtl}
      footer={
        <DrevoButton fullWidth variant="primary" onPress={onClose} isRtl={isRtl}>
          {isRtl ? 'إغلاق المقارنة' : 'Close Comparison'}
        </DrevoButton>
      }
    >
      <View style={styles.contentWrap}>
        {/* Cars Headers */}
        <View style={styles.carsRow}>
          {[carA, carB].map((car) => {
            const carSource = resolveImageSource(car.imageUrl, DREVO_ASSETS.cars);
            return (
              <View key={car.id} style={styles.carHeaderCard}>
                <Image
                  source={carSource}
                  style={styles.carHeaderImg}
                  resizeMode="cover"
                />
                <Text style={styles.carHeaderName} numberOfLines={1}>
                  {car.make} {car.model}
                </Text>
                <Text style={styles.carHeaderPrice}>
                  {car.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </Text>
                <TouchableOpacity accessibilityRole="button"
                  onPress={() => onOpenInspection(car)}
                  activeOpacity={0.8}
                  style={styles.reportLinkBtn}
                >
                  <Text style={styles.reportLinkText}>
                    {isRtl ? 'عرض تقرير الفحص' : 'View 150-Pt Report'}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        {/* Comparison Matrix */}
        <View style={styles.matrixCard}>
          {comparisonRows.map((row, idx) => (
            <View key={idx} style={styles.matrixRow}>
              <Text style={styles.rowLabel}>
                {isRtl ? row.labelAr : row.labelEn}
              </Text>
              <View style={styles.rowValues}>
                <Text
                  style={[
                    styles.rowValue,
                    row.highlight && styles.rowValueHighlight,
                  ]}
                  numberOfLines={2}
                >
                  {row.valA}
                </Text>
                <Text
                  style={[
                    styles.rowValue,
                    row.highlight && styles.rowValueHighlight,
                  ]}
                  numberOfLines={2}
                >
                  {row.valB}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  contentWrap: {
    gap: 14,
  },
  carsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  carHeaderCard: {
    flex: 1,
    padding: 10,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 4,
  },
  carHeaderImg: {
    width: '100%',
    height: 72,
    borderRadius: 10,
    marginBottom: 4,
  },
  carHeaderName: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  carHeaderPrice: {
    fontSize: 12,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  reportLinkBtn: {
    marginTop: 2,
    paddingVertical: 2,
  },
  reportLinkText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  matrixCard: {
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
  },
  matrixRow: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    gap: 4,
  },
  rowLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  rowValues: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowValue: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  rowValueHighlight: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
});
