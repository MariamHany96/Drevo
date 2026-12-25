import React, { useEffect, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { Wrench, CheckCircle2, Upload } from 'lucide-react';
import { Button, Modal, TextInput } from '@shared/ui';

interface Props {
  onClose: () => void;
}

const DEFAULT_TITLE_EN = 'Periodic Oil & Filter Change (Shell Ultra 5W-30)';
const DEFAULT_TITLE_AR = 'تغيير زيت المحرك والفلتر الدوري';
const DEFAULT_CENTER_EN = 'Fit & Fix New Cairo';
const DEFAULT_CENTER_AR = 'مركز فيت آند فيكس - التجمع الخامس';
const DEFAULT_NOTES_EN = 'Changed genuine OEM filter, checked coolant level.';
const DEFAULT_NOTES_AR = 'تم تغيير الفلتر الأصلي ومراجعة مستوى سائل التبريد.';

export const AddServiceRecordModal: React.FC<Props> = ({ onClose }) => {
  const { addGarageServiceRecord, language, garageVehicle } = useApp();
  const isRtl = language === 'ar';

  const [serviceTitle, setServiceTitle] = useState(isRtl ? DEFAULT_TITLE_AR : DEFAULT_TITLE_EN);
  const [costEgp, setCostEgp] = useState('2200');
  const [serviceCenter, setServiceCenter] = useState(isRtl ? DEFAULT_CENTER_AR : DEFAULT_CENTER_EN);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? 'تسجيل صيانة جديدة بالكراج' : 'Add Maintenance Log'}
      subtitle={`${garageVehicle.year} ${
        isRtl ? garageVehicle.makeAr || garageVehicle.make : garageVehicle.make
      } ${isRtl ? garageVehicle.modelAr || garageVehicle.model : garageVehicle.model}`}
      icon={<Wrench className="w-4 h-4 text-[#0044FC]" />}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
        <TextInput
          label={isRtl ? 'بيان الصيانة أو قطع الغيار المستبدلة:' : 'Maintenance Service Description:'}
          required
          value={serviceTitle}
          onChange={(e) => setServiceTitle(e.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <TextInput
            type="number"
            forceLtr
            label={isRtl ? 'التكلفة الإجمالية (ج.م):' : 'Total Cost (EGP):'}
            required
            value={costEgp}
            onChange={(e) => setCostEgp(e.target.value)}
          />
          <TextInput
            forceLtr={!isRtl}
            disabled
            label={isRtl ? 'قراءة العداد الحالية:' : 'Odometer (KM):'}
            value={`${garageVehicle.currentMileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`}
          />
        </div>

        <TextInput
          label={isRtl ? 'مركز الصيانة أو الورشة:' : 'Service Center / Workshop:'}
          required
          value={serviceCenter}
          onChange={(e) => setServiceCenter(e.target.value)}
        />

        <div>
          <label className="block text-[#0A1230] font-semibold mb-1.5 text-xs">
            {isRtl ? 'ملاحظات وتفاصيل الضمان:' : 'Mechanic Notes & Warranty:'}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-[#0A1230] focus:outline-none focus:border-[#0044FC] text-xs"
          />
        </div>

        <div className="p-3 rounded-2xl border border-dashed border-[#C9CEDB] bg-[#F6F7FA] text-center">
          <Upload className="w-5 h-5 text-[#0044FC] mx-auto mb-1" />
          <span className="font-bold text-[#0A1230] block text-[11px]">
            {isRtl ? 'إرفاق صورة الفاتورة الورقية (اختياري)' : 'Attach Receipt / Invoice Photo'}
          </span>
          <span className="text-[10px] text-[#5F6582] block mt-0.5">
            {isRtl
              ? 'لحفظ سجل السيارة للبيع المستقبلي بأعلى سعر'
              : 'Preserves resale value with verifiable history'}
          </span>
        </div>

        <div className="pt-2 border-t border-[#E4E7EF]">
          <Button
            type="submit"
            fullWidth
            variant="primary"
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isRtl ? 'حفظ السجل في الكراج الرقمي' : 'Save to Digital Garage'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
