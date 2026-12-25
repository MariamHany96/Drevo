import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Upload } from 'lucide-react-native';
import { DrevoButton, DrevoModal, TextInputField } from '../../components';
import { useApp } from '../../context/MobileAppContext';
import {
  DREVO_COLORS,
} from '../../theme/drevoTheme';

interface Props {
  visible?: boolean;
  onClose: () => void;
}

const DEFAULT_TITLE_EN = 'Periodic Oil & Filter Change (Shell Ultra 5W-30)';
const DEFAULT_TITLE_AR = 'تغيير زيت المحرك والفلتر الدوري';
const DEFAULT_CENTER_EN = 'Fit & Fix New Cairo';
const DEFAULT_CENTER_AR = 'مركز فيت آند فيكس - التجمع الخامس';
const DEFAULT_NOTES_EN = 'Changed genuine OEM filter, checked coolant level.';
const DEFAULT_NOTES_AR = 'تم تغيير الفلتر الأصلي ومراجعة مستوى سائل التبريد.';

export const AddServiceRecordModal: React.FC<Props> = ({
  visible = true,
  onClose,
}) => {
  const { addGarageServiceRecord, language, garageVehicle } = useApp();
  const isRtl = language === 'ar';

  const [serviceTitle, setServiceTitle] = useState(isRtl ? DEFAULT_TITLE_AR : DEFAULT_TITLE_EN);
  const [costEgp, setCostEgp] = useState('2200');
  const [serviceCenter, setServiceCenter] = useState(
    isRtl ? DEFAULT_CENTER_AR : DEFAULT_CENTER_EN
  );
  const [notes, setNotes] = useState(isRtl ? DEFAULT_NOTES_AR : DEFAULT_NOTES_EN);

  useEffect(() => {
    setServiceTitle((prev) =>
      prev === DEFAULT_TITLE_EN || prev === DEFAULT_TITLE_AR
        ? isRtl
          ? DEFAULT_TITLE_AR
          : DEFAULT_TITLE_EN
        : prev
    );
    setServiceCenter((prev) =>
      prev === DEFAULT_CENTER_EN || prev === DEFAULT_CENTER_AR
        ? isRtl
          ? DEFAULT_CENTER_AR
          : DEFAULT_CENTER_EN
        : prev
    );
    setNotes((prev) =>
      prev === DEFAULT_NOTES_EN || prev === DEFAULT_NOTES_AR
        ? isRtl
          ? DEFAULT_NOTES_AR
          : DEFAULT_NOTES_EN
        : prev
    );
  }, [isRtl]);

  const handleSubmit = () => {
    addGarageServiceRecord({
      title: serviceTitle,
      titleAr: serviceTitle,
      costEgp: Number(costEgp) || 1500,
      serviceCenter,
      serviceCenterAr: serviceCenter,
      notes,
      notesAr: notes,
    });
    onClose();
  };

  return (
    <DrevoModal
      visible={visible}
      onClose={onClose}
      title={isRtl ? 'تسجيل صيانة جديدة بالكراج' : 'Add Maintenance Log'}
      subtitle={`${garageVehicle.year} ${
        isRtl ? garageVehicle.makeAr || garageVehicle.make : garageVehicle.make
      } ${isRtl ? garageVehicle.modelAr || garageVehicle.model : garageVehicle.model}`}
      isRtl={isRtl}
      footer={
        <DrevoButton
          fullWidth
          variant="primary"
          onPress={handleSubmit}
          leftIcon={<CheckCircle2 size={16} color="#FFFFFF" />}
          isRtl={isRtl}
        >
          {isRtl ? 'حفظ السجل في الكراج الرقمي' : 'Save to Digital Garage'}
        </DrevoButton>
      }
    >
      <View style={styles.contentWrap}>
        <TextInputField
          label={
            isRtl
              ? 'بيان الصيانة أو قطع الغيار المستبدلة:'
              : 'Maintenance Service Description:'
          }
          value={serviceTitle}
          onChangeText={setServiceTitle}
          isRtl={isRtl}
        />

        <View style={styles.twoColRow}>
          <TextInputField
            style={styles.halfInput}
            keyboardType="numeric"
            ltrValue
            label={isRtl ? 'التكلفة الإجمالية (ج.م):' : 'Total Cost (EGP):'}
            value={costEgp}
            onChangeText={setCostEgp}
            isRtl={isRtl}
          />
          <TextInputField
            style={styles.halfInput}
            editable={false}
            ltrValue={!isRtl}
            label={isRtl ? 'قراءة العداد الحالية:' : 'Odometer (KM):'}
            value={`${garageVehicle.currentMileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`}
            isRtl={isRtl}
          />
        </View>

        <TextInputField
          label={isRtl ? 'مركز الصيانة أو الورشة:' : 'Service Center / Workshop:'}
          value={serviceCenter}
          onChangeText={setServiceCenter}
          isRtl={isRtl}
        />

        <TextInputField
          label={isRtl ? 'ملاحظات وتفاصيل الضمان:' : 'Mechanic Notes & Warranty:'}
          value={notes}
          onChangeText={setNotes}
          multiline
          isRtl={isRtl}
        />

        {/* Attach Receipt Banner */}
        <View style={styles.attachBanner}>
          <Upload size={20} color={DREVO_COLORS.cobalt} style={styles.uploadIcon} />
          <Text style={styles.attachTitle}>
            {isRtl ? 'إرفاق صورة الفاتورة الورقية (اختياري)' : 'Attach Receipt / Invoice Photo'}
          </Text>
          <Text style={styles.attachSub}>
            {isRtl
              ? 'لحفظ سجل السيارة للبيع المستقبلي بأعلى سعر'
              : 'Preserves resale value with verifiable history'}
          </Text>
        </View>
      </View>
    </DrevoModal>
  );
};

const styles = StyleSheet.create({
  contentWrap: {
    gap: 12,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfInput: {
    flex: 1,
  },
  attachBanner: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: DREVO_COLORS.borderStrong,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    gap: 4,
  },
  uploadIcon: {
    marginBottom: 2,
  },
  attachTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  attachSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
});
