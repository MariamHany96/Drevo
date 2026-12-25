import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import {
  Car,
  Calendar,
  Wrench,
  Plus,
  Check,
} from 'lucide-react';
import { Button, Card, DrevoLogo, EmptyState } from '@shared/ui';
import markWhiteImg from '@assets/drevo/markWhite.png';

export const GarageLogbookHome: React.FC<{ onOpenAddRecord: () => void }> = ({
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
    <div className="space-y-4 pb-20 dm-animate-in max-w-lg mx-auto">
      {/* Drevo Vehicle Hero Card */}
      <div className="yd-herohead relative overflow-hidden rounded-[24px] p-5 text-white space-y-4 yd-card-shadow">
        <svg
          aria-hidden="true"
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <path d="M0 120 Q120 75 240 115 T400 95 L400 180 L0 180 Z" fill="#ffffff" fillOpacity=".07" />
          <path d="M0 145 Q150 105 300 135 T400 120" fill="none" stroke="#ffffff" strokeOpacity=".22" strokeWidth="1.5" />
        </svg>
        <img
          aria-hidden="true"
          src={markWhiteImg}
          alt=""
          className="pointer-events-none absolute top-6 end-4 w-[84px] h-auto opacity-[0.13]"
        />

        <div className="relative z-10 flex items-center justify-between gap-2">
          <DrevoLogo variant="light" size="xs" />
          <Button
            size="sm"
            variant="secondary"
            onClick={onOpenAddRecord}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            <span>{isRtl ? 'تسجيل صيانة' : 'Add Log'}</span>
          </Button>
        </div>

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-12 h-12 rounded-[16px] bg-white/15 border border-white/20 flex items-center justify-center text-[#FFB547] shrink-0">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[11px] text-[#DCE4FF] font-bold uppercase tracking-wider block">
              {isRtl ? 'كراج دريفو الرقمي للسيارة' : 'DREVO DIGITAL GARAGE LOGBOOK'}
            </span>
            <h2 className="text-[20px] leading-[26px] font-extrabold text-white">
              {garageVehicle.year}{' '}
              {isRtl ? garageVehicle.makeAr || garageVehicle.make : garageVehicle.make}{' '}
              {isRtl ? garageVehicle.modelAr || garageVehicle.model : garageVehicle.model}
            </h2>
            <span className="font-mono text-xs text-white/85 font-bold block mt-0.5" dir="ltr">
              {garageVehicle.plateNumber}
            </span>
          </div>
        </div>

        {/* Odometer & Traffic Unit */}
        <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-3 flex-wrap">
          <div>
            <span className="text-[10px] text-white/70 block font-semibold">
              {isRtl ? 'العداد الكلي الحالي:' : 'Current Odometer:'}
            </span>
            {isEditingKm ? (
              <div className="flex items-center gap-1.5 mt-1">
                <input
                  type="number"
                  dir="ltr"
                  value={kmInput}
                  onChange={(e) => setKmInput(e.target.value)}
                  className="w-28 px-2.5 py-1 bg-white border border-white/40 rounded-lg text-[#0A1230] font-mono text-xs focus:outline-none"
                />
                <Button size="xs" variant="secondary" onClick={handleSaveKm}>
                  {isRtl ? 'حفظ' : 'OK'}
                </Button>
              </div>
            ) : (
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="font-mono tabular-nums text-xl font-black text-white" dir="ltr">
                  {garageVehicle.currentMileageKm.toLocaleString()}
                </span>
                <span className="text-xs text-white/75 font-semibold">{isRtl ? 'كم' : 'KM'}</span>
                <button
                  type="button"
                  onClick={() => setIsEditingKm(true)}
                  className="text-[11px] font-bold text-[#FFB547] ms-1 hover:underline cursor-pointer"
                >
                  {isRtl ? 'تعديل' : 'Edit'}
                </button>
              </div>
            )}
          </div>

          <div className="text-end">
            <span className="text-[10px] text-white/70 block font-semibold">
              {isRtl ? 'وحدة المرور التابع لها:' : 'Moroor Traffic Unit:'}
            </span>
            <span className="text-xs font-bold text-white">
              {isRtl ? garageVehicle.trafficUnitMoroorAr : garageVehicle.trafficUnitMoroor}
            </span>
          </div>
        </div>
      </div>

      {/* Proactive Smart Maintenance Reminders */}
      <div className="space-y-2.5">
        <span className="text-xs font-extrabold text-[#0A1230] block">
          {isRtl ? 'التنبيهات الذكية للصيانة والتراخيص:' : 'Proactive Smart Automotive Reminders:'}
        </span>

        {/* 1. Engine Oil Change Alert */}
        <Card
          padding="md"
          tone={kmRemainingOil <= 500 ? 'amber' : 'default'}
          className="space-y-2.5 border-[#E4E7EF]"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FFF4DC] border border-[#F5DFA8] flex items-center justify-center text-[#C27803] shrink-0">
                <Wrench className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-bold text-xs text-[#0A1230]">
                  {isRtl
                    ? 'موعد تغيير زيت المحرك والفلتر'
                    : 'Engine Oil & Filter Service Due'}
                </h4>
                <p className="text-[11px] text-[#3D4466] mt-0.5">
                  {isRtl
                    ? `متبقي ${kmRemainingOil.toLocaleString()} كم فقط على صيانة الـ ٥,٠٠٠ كم`
                    : `${kmRemainingOil.toLocaleString()} KM remaining before 5,000 KM threshold`}
                </p>
              </div>
            </div>
            <span className="font-mono tabular-nums text-xs font-extrabold text-[#7A4D00] shrink-0">
              {oilPercentUsed}% {isRtl ? 'مستهلك' : 'used'}
            </span>
          </div>

          <div className="w-full h-2 bg-[#F0F2F7] rounded-full overflow-hidden border border-[#E4E7EF]">
            <div
              className={`h-full rounded-full ${
                kmRemainingOil <= 500 ? 'bg-[#FFB547]' : 'bg-[#0B8A4E]'
              }`}
              style={{ width: `${oilPercentUsed}%` }}
            />
          </div>
        </Card>

        {/* 2. Moroor License & Insurance Expiry */}
        <Card padding="md" className="flex items-center justify-between gap-3 border-[#E4E7EF]">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-center text-[#0044FC] shrink-0">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-[#0A1230]">
                {isRtl ? 'تجديد رخصة تسيير السيارة والتأمين' : 'Moroor Registration & Insurance'}
              </h4>
              <p className="text-[11px] text-[#3D4466] mt-0.5">
                {isRtl
                  ? 'سارية حتى ١٥ أبريل ٢٠٢٧ · تأمين أليانز شامل'
                  : 'Valid until April 15, 2027 · Allianz Comprehensive'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMoroorGuide(!showMoroorGuide)}
            className="text-[11px] font-bold text-[#0044FC] hover:underline shrink-0 cursor-pointer"
          >
            {showMoroorGuide ? (isRtl ? 'إخفاء الدليل' : 'Hide') : isRtl ? 'دليل الفحص' : 'Checklist'}
          </button>
        </Card>

        {showMoroorGuide && (
          <div className="p-4 rounded-2xl bg-[#EBF0FF] border border-[#D6E0FF] space-y-2 text-xs">
            <h5 className="font-extrabold text-[#0A1230]">
              {isRtl ? 'متطلبات تجديد رخصة السيارة بوحدة المرور:' : 'Moroor Inspection Checklist:'}
            </h5>
            <ul className="space-y-1.5 text-[11px] text-[#3D4466]">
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
                <li key={idx} className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Service History Timeline Logs */}
      <Card padding="md" className="space-y-3 border-[#E4E7EF]">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-xs text-[#0A1230]">
            {isRtl ? 'سجل الصيانات والفواتير الموثقة:' : 'Itemized Maintenance History:'}
          </h4>
          <span className="text-[11px] text-[#5F6582] font-semibold tabular-nums">
            {garageVehicle.serviceLogs.length} {isRtl ? 'سجلات' : 'records'}
          </span>
        </div>

        {garageVehicle.serviceLogs.length === 0 ? (
          <EmptyState
            icon={<Wrench className="w-5 h-5" />}
            title={isRtl ? 'لا توجد سجلات صيانة بعد' : 'No Maintenance Logs Yet'}
            description={
              isRtl
                ? 'ابدأ بتوثيق صيانات سيارتك للحفاظ على قيمتها عند إعادة البيع.'
                : 'Log your first oil change or service invoice to track vehicle resale value.'
            }
            actionLabel={isRtl ? 'إضافة أول سجل' : 'Add First Record'}
            onAction={onOpenAddRecord}
          />
        ) : (
          <div className="space-y-2.5">
            {garageVehicle.serviceLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h5 className="font-bold text-xs text-[#0A1230]">
                      {isRtl ? log.titleAr : log.title}
                    </h5>
                    <span className="text-[11px] text-[#5F6582] block mt-0.5 tabular-nums">
                      {log.date} · {log.mileageKm.toLocaleString()} {isRtl ? 'كم' : 'KM'} ·{' '}
                      {isRtl ? log.serviceCenterAr || log.serviceCenter : log.serviceCenter}
                    </span>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-mono tabular-nums font-extrabold text-xs text-[#0044FC]">
                      {log.costEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                    </span>
                  </div>
                </div>

                {(isRtl ? log.notesAr || log.notes : log.notes) && (
                  <p className="text-[11px] text-[#3D4466] pt-1.5 border-t border-[#E4E7EF] leading-relaxed">
                    {isRtl ? log.notesAr || log.notes : log.notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
