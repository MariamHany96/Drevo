import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ServiceCenter } from '@core/types';
import { Calendar, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Button, Modal } from '@shared/ui';

interface Props {
  serviceCenter: ServiceCenter;
  onClose: () => void;
}

export const ServiceCenterBookingModal: React.FC<Props> = ({ serviceCenter, onClose }) => {
  const { language, garageVehicle, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const [selectedServiceIdx, setSelectedServiceIdx] = useState<number>(0);
  const [selectedDate, setSelectedDate] = useState('Tomorrow, 10:30 AM');
  const [customerNotes, setCustomerNotes] = useState('');

  const activeService =
    serviceCenter.servicesOffered[selectedServiceIdx] || serviceCenter.servicesOffered[0];

  const handleConfirm = () => {
    setShowBookingSuccessToast(
      isRtl
        ? `تم تأكيد حجزك في "${serviceCenter.nameAr}" لخدمة "${activeService.serviceNameAr}" بنجاح! تم إرسال رسالة التأكيد برقم الحجز #${Math.floor(1000 + Math.random() * 9000)}.`
        : `Service appointment confirmed at ${serviceCenter.name} for ${activeService.serviceName}! Booking code #DM-${Math.floor(1000 + Math.random() * 9000)}.`
    );
    onClose();
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? serviceCenter.nameAr : serviceCenter.name}
      subtitle={isRtl ? serviceCenter.addressAr : serviceCenter.address}
      icon={<ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />}
      maxWidth="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] text-[#5F6582] block">
              {isRtl ? 'المجموع شامل قطع الغيار والضريبة:' : 'Estimated Total:'}
            </span>
            <span className="font-mono tabular-nums text-base font-black text-[#0044FC]">
              {activeService?.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
            </span>
          </div>

          <Button
            variant="emerald"
            onClick={handleConfirm}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            {isRtl ? 'تأكيد الحجز الفوري' : 'Confirm Appointment'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Linked Garage Vehicle */}
        <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-2">
          <div>
            <span className="text-[10px] text-[#5F6582] block">
              {isRtl ? 'السيارة المحددة من الكراج الشخصي:' : 'Linked Vehicle:'}
            </span>
            <span className="font-bold text-xs text-[#0A1230]">
              {garageVehicle.make} {garageVehicle.model} ({garageVehicle.year}) ·{' '}
              <span dir="ltr">{garageVehicle.plateNumber}</span>
            </span>
          </div>
          <span className="text-[11px] font-mono tabular-nums font-bold text-[#0B8A4E] shrink-0">
            {garageVehicle.currentMileageKm.toLocaleString()} {isRtl ? 'كم' : 'KM'}
          </span>
        </div>

        {/* Select Service Type */}
        <div>
          <label className="block text-[#0A1230] font-bold mb-2">
            {isRtl ? 'اختر الخدمة المطلوبة:' : 'Select Service Package:'}
          </label>
          <div className="space-y-2">
            {serviceCenter.servicesOffered.map((srv, idx) => {
              const isSelected = selectedServiceIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedServiceIdx(idx)}
                  className={`w-full text-start p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all dm-press ${
                    isSelected
                      ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#D6E0FF]'
                      : 'bg-white border-[#E4E7EF] hover:border-[#0044FC]/50'
                  }`}
                >
                  <div>
                    <span className="font-bold block text-xs text-[#0A1230]">
                      {isRtl ? srv.serviceNameAr : srv.serviceName}
                    </span>
                    <span className="text-[11px] text-[#5F6582] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>
                        {srv.durationMins} {isRtl ? 'دقيقة تقريباً' : 'mins est.'}
                      </span>
                    </span>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-mono tabular-nums font-extrabold text-[#0044FC] text-sm block">
                      {srv.priceEgp.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#5F6582] block">
                      {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Appointment Slot Picker */}
        <div>
          <label className="text-[#0A1230] font-bold mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#0044FC]" />
            <span>{isRtl ? 'موعد الحجز المفضل:' : 'Preferred Time Slot:'}</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { en: 'Today, 04:00 PM', ar: 'اليوم، ٠٤:٠٠ م' },
              { en: 'Tomorrow, 10:30 AM', ar: 'غداً، ١٠:٣٠ ص' },
              { en: 'Tomorrow, 02:00 PM', ar: 'غداً، ٠٢:٠٠ م' },
              { en: 'Saturday, 11:00 AM', ar: 'السبت، ١١:٠٠ ص' },
            ].map((slot, i) => {
              const isSelected = selectedDate === slot.en;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedDate(slot.en)}
                  className={`min-h-[44px] p-2.5 rounded-xl border text-center transition-all cursor-pointer dm-press ${
                    isSelected
                      ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                      : 'bg-[#F6F7FA] border-[#E4E7EF] text-[#3D4466] hover:bg-white hover:border-[#C9CEDB]'
                  }`}
                >
                  {isRtl ? slot.ar : slot.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-[#0A1230] font-bold mb-1">
            {isRtl ? 'ملاحظات أو أعطال تود ذكرها للفني (اختياري):' : 'Special Mechanic Notes (Optional):'}
          </label>
          <textarea
            rows={2}
            value={customerNotes}
            onChange={(e) => setCustomerNotes(e.target.value)}
            placeholder={
              isRtl
                ? 'مثال: صفير بسيط في الفرامل عند التهدئة...'
                : 'e.g. Squeaking noise when braking at slow speed...'
            }
            className="w-full px-3 py-2 bg-[#F6F7FA] border border-[#E4E7EF] rounded-xl text-[#0A1230] placeholder:text-[#5F6582] focus:outline-none focus:border-[#0044FC] text-xs"
          />
        </div>
      </div>
    </Modal>
  );
};
