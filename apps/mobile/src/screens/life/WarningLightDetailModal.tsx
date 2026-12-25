import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  CheckCircle2,
  MapPin,
  PhoneCall,
  ShieldAlert,
  Wrench,
} from 'lucide-react-native';
import { DrevoButton, DrevoModal } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import type { WarningLight } from '../../core/types';
import {
  DREVO_COLORS,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface Props {
  light: WarningLight | null;
  visible?: boolean;
  onClose: () => void;
  onBookService: () => void;
  onCallRescue: () => void;
}

export const WarningLightDetailModal: React.FC<Props> = ({
  light,
  visible = true,
  onClose,
  onBookService,
  onCallRescue,
}) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  if (!light) return null;

  const isRed = light.severity === 'red';

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={isRtl ? light.nameAr : light.name}
      subtitle={`${light.code} · ${isRtl ? light.categoryAr : light.category}`}
      isRtl={isRtl}
      footer={
        !light.safeToDrive ? (
          <DrevoButton
            fullWidth
            variant="danger"
            onPress={() => {
              onClose();
              onCallRescue();
            }}
            leftIcon={<PhoneCall size={16} color="#FFFFFF" />}
            isRtl={isRtl}
          >
            {isRtl ? 'طلب ونش إنقاذ دريفو فوراً' : 'Call Roadside Tow Truck (Wensh)'}
          </DrevoButton>
        ) : (
          <DrevoButton
            fullWidth
            variant="primary"
            onPress={() => {
              onClose();
              onBookService();
            }}
            leftIcon={<Wrench size={16} color="#FFFFFF" />}
            isRtl={isRtl}
          >
            {isRtl ? 'حجز موعد فحص بالكمبيوتر' : 'Book Diagnostic OBD-II Check'}
          </DrevoButton>
        )
      }
    >
      <View style={styles.contentWrap}>
        {/* Severity Banner */}
        <View
          style={[
            styles.severityBanner,
            isRed ? styles.bannerRed : styles.bannerAmber,
            rtlRow(isRtl),
          ]}
        >
          <ShieldAlert
            size={20}
            color={isRed ? DREVO_COLORS.crimson : DREVO_COLORS.amberIcon}
            style={styles.bannerIcon}
          />
          <View style={styles.bannerTextWrap}>
            <Text
              style={[
                styles.bannerTitle,
                { color: isRed ? DREVO_COLORS.crimson : DREVO_COLORS.amberTextDeep },
                rtlText(isRtl),
              ]}
            >
              {light.safeToDrive
                ? isRtl
                  ? 'آمنة للقيادة بحذر إلى أقرب مركز صيانة'
                  : 'Caution: Drivable to Service Center'
                : isRtl
                ? 'خطر حرج: توقف فوراً وأطفئ المحرك!'
                : 'CRITICAL: Stop Engine Immediately!'}
            </Text>
            <Text
              style={[
                styles.bannerSub,
                { color: isRed ? DREVO_COLORS.crimson : DREVO_COLORS.amberTextDeep },
                rtlText(isRtl),
              ]}
            >
              {isRtl ? 'درجة الخطورة: ' : 'Severity: '}
              {isRed ? (isRtl ? 'عالية جداً' : 'High / Red') : isRtl ? 'متوسطة' : 'Moderate'}
            </Text>
          </View>
        </View>

        {/* Detailed Description */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
            {isRtl ? 'ماذا تعني هذه الإشارة؟' : 'What does this warning mean?'}
          </Text>
          <Text style={[styles.sectionBody, rtlText(isRtl)]}>
            {isRtl ? light.descriptionAr : light.description}
          </Text>
        </View>

        {/* Immediate Action Protocol */}
        <View style={styles.actionCard}>
          <View style={[styles.actionHeader, rtlRow(isRtl)]}>
            <CheckCircle2 size={16} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.actionTitle, rtlText(isRtl)]}>
              {isRtl ? 'إجراءات السلامة الفورية المطلوبة:' : 'Required Immediate Action:'}
            </Text>
          </View>
          <Text style={[styles.actionBody, rtlText(isRtl)]}>
            {isRtl ? light.immediateActionAr : light.immediateAction}
          </Text>
        </View>

        {/* Egyptian Road Context */}
        <View style={styles.egyptCard}>
          <View style={[styles.egyptHeader, rtlRow(isRtl)]}>
            <MapPin size={16} color={DREVO_COLORS.amberIcon} />
            <Text style={[styles.egyptTitle, rtlText(isRtl)]}>
              {isRtl ? 'نصيحة الطرق والحرارة في مصر:' : 'Egypt Road & Climate Context:'}
            </Text>
          </View>
          <Text style={[styles.egyptBody, rtlText(isRtl)]}>
            {isRtl ? light.egyptianRoadTipAr : light.egyptianRoadTip}
          </Text>
        </View>

        {/* Likely Causes */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
            {isRtl ? 'الأسباب الشائعة لظهور هذه اللمبة:' : 'Most Common Root Causes:'}
          </Text>
          <View style={styles.causesList}>
            {(isRtl ? light.possibleCausesAr : light.possibleCauses).map((cause, ci) => (
              <View key={ci} style={[styles.causeRow, rtlRow(isRtl)]}>
                <CheckCircle2 size={14} color={DREVO_COLORS.cobalt} style={styles.causeIcon} />
                <Text style={[styles.causeText, rtlText(isRtl)]}>{cause}</Text>
              </View>
            ))}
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
  severityBanner: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    gap: 10,
  },
  bannerRed: {
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderColor: DREVO_COLORS.crimsonBorder,
  },
  bannerAmber: {
    backgroundColor: DREVO_COLORS.amberSoft,
    borderColor: DREVO_COLORS.amberBorder,
  },
  bannerIcon: {
  },
  bannerTextWrap: {
    flex: 1,
    gap: 2,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  bannerSub: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.9,
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  sectionBody: {
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
    lineHeight: 18,
  },
  actionCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 6,
  },
  actionHeader: {
    alignItems: 'center',
    gap: 6,
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  actionBody: {
    fontSize: 12,
    color: DREVO_COLORS.ink,
    lineHeight: 18,
  },
  egyptCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
    gap: 6,
  },
  egyptHeader: {
    alignItems: 'center',
    gap: 6,
  },
  egyptTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.amberTextDeep,
  },
  egyptBody: {
    fontSize: 11,
    color: DREVO_COLORS.amberTextDeep,
    lineHeight: 16,
  },
  causesList: {
    gap: 6,
  },
  causeRow: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
  },
  causeIcon: {
    marginTop: 1,
  },
  causeText: {
    flex: 1,
    fontSize: 12,
    color: DREVO_COLORS.inkSecondary,
  },
});
