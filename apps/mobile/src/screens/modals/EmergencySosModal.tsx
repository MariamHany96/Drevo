import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { AlertOctagon, Car, CheckCircle2, MapPin, PhoneCall, Share2, ShieldCheck, X } from 'lucide-react-native';
import { EMERGENCY_NUMBERS, sosShareText, sosStateText, useSosAlert } from '../../core/client/useSosAlert';
import { getNativeLocation, openExternalUrl } from '../../services/nativeBridge';
import { DrevoButton } from '../../components/UiControls';
import { DREVO_COLORS, DREVO_SHADOWS, DREVO_TYPE, rtlRow, rtlText } from '../../theme/drevoTheme';

interface EmergencySosModalProps {
  isOpen: boolean;
  onClose: () => void;
  instructorName?: string;
  instructorPhone?: string;
  isRtl?: boolean;
}

export const EmergencySosModal: React.FC<EmergencySosModalProps> = ({ isOpen, onClose, instructorName, instructorPhone, isRtl = true }) => {
  const { position, state, retry, close } = useSosAlert(isOpen, getNativeLocation);
  const [closing, setClosing] = useState(false);
  if (!isOpen) return null;
  const finish = async () => {
    setClosing(true);
    await close();
    setClosing(false);
    onClose();
  };
  const call = (phone: string) => void openExternalUrl(`tel:${phone}`);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={[styles.sosHeader, rtlRow(isRtl)]}>
            <View style={[styles.sosHeaderLeft, rtlRow(isRtl)]}>
              <View style={styles.sosIconBox}><AlertOctagon size={24} color="#FFFFFF" /></View>
              <Text style={[styles.sosTitle, rtlText(isRtl)]}>{isRtl ? 'هل تحتاج إلى مساعدة؟' : 'Do you need help?'}</Text>
            </View>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel={isRtl ? 'إغلاق' : 'Close'} style={styles.headerActionBtn}><X size={16} color="#FFFFFF" /></TouchableOpacity>
          </View>
          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.bodyContent}>
            <View style={[{ gap: 8 }, rtlRow(isRtl)]}>
              {EMERGENCY_NUMBERS.map((n) => (
                <TouchableOpacity key={n.id} accessibilityRole="button" onPress={() => call(n.phone)} style={[styles.serviceCallPill, { flex: 1, minHeight: 60, justifyContent: 'center' }]}>
                  <PhoneCall size={16} color="#FFFFFF" />
                  <Text style={styles.servicePhoneText}>{`${isRtl ? n.nameAr : n.nameEn} ${n.phone}`}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.broadcastCard} accessibilityLiveRegion="polite">
              <View style={[styles.broadcastStatusRow, rtlRow(isRtl)]}>
                <ShieldCheck size={16} color={DREVO_COLORS.crimson} />
                <Text style={[styles.broadcastStatusText, { flex: 1 }, rtlText(isRtl)]}>{sosStateText(state, isRtl)}</Text>
              </View>
              {state === 'failed' ? <DrevoButton size="sm" variant="outline" isRtl={isRtl} onPress={retry}>{isRtl ? 'إعادة الإرسال' : 'Send again'}</DrevoButton> : null}
            </View>
            {instructorName && instructorPhone ? (
              <View style={[styles.coachEmergencyCard, rtlRow(isRtl)]}>
                <View style={[styles.coachEmergencyLeft, rtlRow(isRtl)]}>
                  <Car size={16} color={DREVO_COLORS.cobalt} />
                  <Text style={[styles.coachNameText, rtlText(isRtl)]}>{`${isRtl ? 'الكابتن: ' : 'Coach: '}${instructorName}`}</Text>
                </View>
                <TouchableOpacity accessibilityRole="button" onPress={() => call(instructorPhone)} style={[styles.callCoachBtn, { minHeight: 44 }, rtlRow(isRtl)]}>
                  <PhoneCall size={12} color="#FFFFFF" />
                  <Text style={styles.callCoachText}>{isRtl ? 'اتصال' : 'Call'}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            <View style={styles.gpsBox}>
              <View style={[styles.gpsLabelRow, rtlRow(isRtl)]}>
                <MapPin size={15} color={DREVO_COLORS.crimson} />
                <Text style={styles.gpsLabelText}>
                  {position ? `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}` : state === 'sending' ? (isRtl ? 'جارٍ تحديد موقعك...' : 'Finding your location...') : isRtl ? 'لم نتمكن من تحديد موقعك.' : 'We could not find your location.'}
                </Text>
              </View>
              {position ? (
                <DrevoButton size="sm" variant="outline" isRtl={isRtl} onPress={() => void Share.share({ message: sosShareText(position, isRtl) }).catch(() => undefined)} leftIcon={<Share2 size={13} color={DREVO_COLORS.cobalt} />}>
                  {isRtl ? 'مشاركة الموقع' : 'Share location'}
                </DrevoButton>
              ) : null}
            </View>
          </ScrollView>
          <View style={[styles.footer, rtlRow(isRtl)]}>
            <DrevoButton variant="secondary" loading={closing} isRtl={isRtl} onPress={() => void finish()} leftIcon={<CheckCircle2 size={16} color={DREVO_COLORS.emeraldBright} />} style={{ flex: 1 }}>
              {isRtl ? 'أنا بخير، إغلاق البلاغ' : 'I am safe, close the alert'}
            </DrevoButton>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 18, 48, 0.75)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    maxHeight: '94%',
    backgroundColor: DREVO_COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2,
    borderColor: DREVO_COLORS.crimson,
    overflow: 'hidden',
    ...DREVO_SHADOWS.card,
  },
  sosHeader: {
    backgroundColor: DREVO_COLORS.crimson,
    paddingHorizontal: 18,
    paddingVertical: 16,
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  sosHeaderLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  sosIconBox: {
    width: 44,
    height: 44,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2,
  },
  headerActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 18,
    gap: 14,
  },
  broadcastCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    gap: 10,
  },
  broadcastStatusRow: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  broadcastStatusText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.crimson,
  },
  coachEmergencyCard: {
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  coachEmergencyLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 8,
  },
  coachNameText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  callCoachBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    gap: 4,
  },
  callCoachText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  gpsBox: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  gpsLabelRow: {
    alignItems: 'center',
    gap: 6,
  },
  gpsLabelText: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  serviceCallPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.crimson,
  },
  servicePhoneText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    ...DREVO_TYPE.mono,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    gap: 10,
  },
});
