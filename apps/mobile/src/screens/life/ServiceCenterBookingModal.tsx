import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  Calendar,
  CheckCircle2,
  Clock,
} from 'lucide-react-native';
import { DrevoButton, DrevoModal, TextInputField } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import type { ServiceCenter } from '../../core/types';
import {
  DREVO_COLORS,
  DREVO_TYPE,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate } from '../../helpers/translate';

interface Props {
  serviceCenter: ServiceCenter | null;
  visible?: boolean;
  onClose: () => void;
}

export const ServiceCenterBookingModal: React.FC<Props> = ({
  serviceCenter,
  visible = true,
  onClose,
}) => {
  const { language, garageVehicle, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const [selectedServiceIdx, setSelectedServiceIdx] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState('Tomorrow, 10:30 AM');
  const [customerNotes, setCustomerNotes] = useState('');

  if (!serviceCenter) return null;

  const activeService =
    serviceCenter.servicesOffered[selectedServiceIdx] || serviceCenter.servicesOffered[0];

  const handleConfirm = () => {
    setShowBookingSuccessToast(
      translate('common.ui_service_appointment_confirmed_at_value0_for_valu', { value0: (isRtl) ? String(serviceCenter.nameAr) : String(serviceCenter.name), value1: (isRtl) ? String(activeService?.serviceNameAr || '') : String(activeService?.serviceName || ''), value2: String(Math.floor(1000 + Math.random() * 9000)) })
    );
    onClose();
  };

  const slotOptions = [
    { en: 'Today, 04:00 PM', ar: 'اليوم، ٠٤:٠٠ م' },
    { en: 'Tomorrow, 10:30 AM', ar: 'غداً، ١٠:٣٠ ص' },
    { en: 'Tomorrow, 02:00 PM', ar: 'غداً، ٠٢:٠٠ م' },
    { en: 'Saturday, 11:00 AM', ar: 'السبت، ١١:٠٠ ص' },
  ];

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={isRtl ? serviceCenter.nameAr : serviceCenter.name}
      subtitle={isRtl ? serviceCenter.addressAr : serviceCenter.address}
      isRtl={isRtl}
      footer={
        <View style={[styles.footerRow, rtlRow(isRtl)]}>
          <View style={styles.priceWrap}>
            <Text style={[styles.priceSub, rtlText(isRtl)]}>
              {translate('common.ui_estimated_total')}
            </Text>
            <Text style={styles.priceVal}>
              {activeService?.priceEgp.toLocaleString()} {translate('common.ui_egp')}
            </Text>
          </View>

          <DrevoButton
            variant="emerald"
            onPress={handleConfirm}
            leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
            isRtl={isRtl}
          >
            {translate('common.ui_confirm_appointment')}
          </DrevoButton>
        </View>
      }
    >
      <View style={styles.contentWrap}>
        {/* Linked Garage Vehicle */}
        <View style={[styles.vehicleCard, rtlRow(isRtl)]}>
          <View style={styles.vehicleInfo}>
            <Text style={[styles.vehicleLabel, rtlText(isRtl)]}>
              {translate('common.ui_linked_vehicle')}
            </Text>
            <Text style={[styles.vehicleName, rtlText(isRtl)]}>
              {garageVehicle.make} {garageVehicle.model} ({garageVehicle.year}) ·{' '}
              <Text style={styles.plateText}>{garageVehicle.plateNumber}</Text>
            </Text>
          </View>
          <Text style={styles.vehicleMileage}>
            {garageVehicle.currentMileageKm.toLocaleString()} {translate('common.ui_km_2')}
          </Text>
        </View>

        {/* Select Service Type */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
            {translate('common.ui_select_service_package')}
          </Text>
          <View style={styles.servicesList}>
            {serviceCenter.servicesOffered.map((srv, idx) => {
              const isSelected = selectedServiceIdx === idx;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={idx}
                  onPress={() => setSelectedServiceIdx(idx)}
                  activeOpacity={0.82}
                  style={[
                    styles.serviceCard,
                    isSelected && styles.serviceCardSelected,
                    rtlRow(isRtl),
                  ]}
                >
                  <View style={styles.serviceTextWrap}>
                    <Text
                      style={[
                        styles.serviceTitle,
                        isSelected && { color: DREVO_COLORS.cobalt },
                        rtlText(isRtl),
                      ]}
                    >
                      {isRtl ? srv.serviceNameAr : srv.serviceName}
                    </Text>
                    <View style={[styles.durationRow, rtlRow(isRtl)]}>
                      <Clock size={12} color={DREVO_COLORS.inkMuted} />
                      <Text style={styles.durationText}>
                        {srv.durationMins} {translate('common.ui_mins_est')}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.servicePriceWrap}>
                    <Text style={styles.servicePrice}>
                      {srv.priceEgp.toLocaleString()}
                    </Text>
                    <Text style={styles.servicePriceSub}>{translate('common.ui_egp')}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Appointment Slot Picker */}
        <View style={styles.section}>
          <View style={[styles.sectionTitleRow, rtlRow(isRtl)]}>
            <Calendar size={14} color={DREVO_COLORS.cobalt} />
            <Text style={[styles.sectionTitle, rtlText(isRtl)]}>
              {translate('common.ui_preferred_time_slot')}
            </Text>
          </View>
          <View style={styles.slotsGrid}>
            {slotOptions.map((slot, i) => {
              const isSelected = selectedDate === slot.en;
              return (
                <TouchableOpacity accessibilityRole="button"
                  key={i}
                  onPress={() => setSelectedDate(slot.en)}
                  activeOpacity={0.8}
                  style={[styles.slotBtn, isSelected && styles.slotBtnActive]}
                >
                  <Text style={[styles.slotText, isSelected && styles.slotTextActive]}>
                    {isRtl ? slot.ar : slot.en}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Customer Notes */}
        <TextInputField
          label={translate('common.ui_special_mechanic_notes_optional')}
          value={customerNotes}
          onChangeText={setCustomerNotes}
          placeholder={
            translate('common.ui_e_g_squeaking_noise_when_braking_at_slow_speed')
          }
          multiline
          isRtl={isRtl}
        />
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  contentWrap: {
    gap: 14,
  },
  vehicleCard: {
    padding: 12,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  vehicleInfo: {
    flex: 1,
    gap: 2,
  },
  vehicleLabel: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  vehicleName: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  plateText: {
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  vehicleMileage: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  section: {
    gap: 8,
  },
  sectionTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  servicesList: {
    gap: 8,
  },
  serviceCard: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  serviceCardSelected: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  serviceTextWrap: {
    flex: 1,
    gap: 2,
  },
  serviceTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  durationRow: {
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  servicePriceWrap: {
    alignItems: 'flex-end',
  },
  servicePrice: {
    fontSize: 14,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
  servicePriceSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  slotBtn: {
    width: '48%',
    minHeight: 44,
    padding: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotBtnActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  slotText: {
    fontSize: 11,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  slotTextActive: {
    color: DREVO_COLORS.cobalt,
    fontWeight: '800',
  },
  footerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  priceWrap: {
    flex: 1,
  },
  priceSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  priceVal: {
    fontSize: 15,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
});
