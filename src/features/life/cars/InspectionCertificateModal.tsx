import React from 'react';
import { useApp } from '@core/store/AppContext';
import { MarketplaceCar } from '@core/types';
import {
  ShieldCheck,
  CheckCircle2,
  FileText,
  Cpu,
  Activity,
  Award,
  Download,
} from 'lucide-react';
import { Button, Modal } from '@shared/ui';

interface Props {
  car: MarketplaceCar;
  onClose: () => void;
}

export const InspectionCertificateModal: React.FC<Props> = ({ car, onClose }) => {
  const { language, setShowBookingSuccessToast } = useApp();
  const isRtl = language === 'ar';

  const s = car.inspectionSummary;

  const handleDownloadReport = () => {
    setShowBookingSuccessToast(
      isRtl
        ? `تم تحميل شهادة الفحص الفني المعتمدة لسيارة ${car.make} ${car.model} بنجاح!`
        : `Downloaded certified 150-Point Inspection PDF for ${car.make} ${car.model}!`
    );
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${car.year} ${car.make} ${car.model} · ${car.trim}`}
      subtitle={`${isRtl ? car.showroomNameAr : car.showroomName} · ${car.mileageKm.toLocaleString()} ${isRtl ? 'كم' : 'KM'}`}
      icon={<ShieldCheck className="w-4 h-4 text-[#0B8A4E]" />}
      maxWidth="xl"
      footer={
        <div className="flex items-center justify-between gap-2.5">
          <Button
            className="flex-1"
            variant="secondary"
            onClick={handleDownloadReport}
            leftIcon={<Download className="w-4 h-4" />}
          >
            {isRtl ? 'تحميل التقرير الكامل' : 'Download Full PDF'}
          </Button>
          <Button variant="primary" onClick={onClose}>
            {isRtl ? 'إغلاق' : 'Done'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Certificate Hero Score Banner */}
        <div className="p-4 rounded-2xl bg-[#E6F6EE] border border-[#A6E2C4] flex items-center justify-between gap-3">
          <div>
            <span className="text-[10px] text-[#0B8A4E] block font-mono font-bold">
              {isRtl ? 'نتيجة اجتياز الفحص' : 'INSPECTION PASS SCORE'}
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-3xl font-black font-mono tabular-nums text-[#0B8A4E]">
                {car.inspectionScore}
              </span>
              <span className="text-xs text-[#0B8A4E]/75 font-bold">/ 100</span>
            </div>
            <span className="text-xs text-[#0A1230] font-bold mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E]" />
              <span>
                {isRtl
                  ? 'اجتازت الفحص الفني المعتمد بدون ملاحظات جوهرية'
                  : 'Certified Grade A · Zero Structural Defects'}
              </span>
            </span>
          </div>

          <div className="text-end shrink-0">
            <span className="font-mono text-[10px] text-[#5F6582] block">
              {isRtl ? 'رقم التقرير' : 'REPORT ID'}
            </span>
            <span className="font-mono text-xs font-extrabold text-[#0A1230]" dir="ltr">
              #EGY-TECH-9821
            </span>
            <span className="text-[10px] text-[#5F6582] block mt-1">
              {isRtl ? 'فحص أكتوبر ٢٠٢٦' : 'Oct 2026 Audit'}
            </span>
          </div>
        </div>

        {/* 5 Core Technical Pillars */}
        <div className="space-y-2.5">
          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-[#0044FC]" />
                <span>
                  {isRtl
                    ? '١. كفاءة المحرك وناقل الحركة'
                    : '1. Engine Compression & Powertrain'}
                </span>
              </span>
              <span className="font-mono tabular-nums text-xs font-bold text-[#0B8A4E]">
                {s.engineCompressionPercent}% {isRtl ? 'كفاءة ضغط' : 'Compression'}
              </span>
            </div>
            <p className="text-[#3D4466] text-[11px] leading-relaxed">
              {isRtl
                ? 'تم قياس ضغط البساتم الأربعة بجهاز الضغط الرقمي. لا يوجد أي تسريب زيت أو دخان عادم. الفتيس ينقل بسلاسة بدون نتعة.'
                : 'All cylinder pressures balanced within 2% variance. Dry seals, zero oil burning or catalytic deterioration.'}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#0044FC]" />
                <span>
                  {isRtl
                    ? '٢. الشاسيه والقوايم وسلامة الهيكل'
                    : '2. Chassis & Structural Integrity'}
                </span>
              </span>
              <span className="text-[11px] text-[#0B8A4E] font-bold">
                {isRtl ? 'سليم ١٠٠٪ فابريكا' : '100% Factory Welds'}
              </span>
            </div>
            <p className="text-[#3D4466] text-[11px]">
              {isRtl ? s.chassisConditionAr : s.chassisCondition}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#C27803]" />
                <span>
                  {isRtl
                    ? '٣. فحص سماكة الطلاء والمعادن'
                    : '3. Paint Thickness & Metal Inspection'}
                </span>
              </span>
              <span className="text-[11px] text-[#3D4466] font-mono font-bold" dir="ltr">
                85 - 110 µm
              </span>
            </div>
            <p className="text-[#3D4466] text-[11px]">
              {isRtl ? s.paintStatusAr : s.paintStatus}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-[#0044FC]" />
                <span>
                  {isRtl
                    ? '٤. فحص كمبيوتر السيارة الشامل'
                    : '4. OBD-II Full ECU Module Scan'}
                </span>
              </span>
              <span className="text-[11px] text-[#0B8A4E] font-bold">
                {isRtl ? 'صفر أعطال' : '0 Faults'}
              </span>
            </div>
            <p className="text-[#3D4466] text-[11px]">
              {isRtl ? s.obdScanStatusAr : s.obdScanStatus}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
            <div className="flex items-center justify-between mb-1.5 gap-2">
              <span className="font-extrabold text-[#0A1230] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#0B8A4E]" />
                <span>
                  {isRtl
                    ? '٥. تدقيق أوراق المرور والترخيص'
                    : '5. Legal Documents & Traffic Clearance'}
                </span>
              </span>
              <span className="text-[11px] text-[#0B8A4E] font-bold">
                {isRtl ? 'شهادة مخالفات نظيفة' : 'Mokhalafat Cleared'}
              </span>
            </div>
            <div className="space-y-1 text-[11px] text-[#3D4466]">
              <div className="flex items-center justify-between">
                <span>{isRtl ? 'صلاحية رخصة التسيير:' : 'Rokhsa Validity:'}</span>
                <span className="font-bold text-[#0A1230] tabular-nums">
                  {car.rokhsaValidMonths} {isRtl ? 'شهراً متبقية' : 'months'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>{isRtl ? 'تاريخ الشهادة الإلكترونية:' : 'Traffic Audit Date:'}</span>
                <span className="font-bold text-[#0A1230]">
                  {isRtl ? '٢٠٢٦-١٠-١٨ (موثق إلكترونياً بالنيابة)' : '2026-10-18 (Online Niyaba Verified)'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
