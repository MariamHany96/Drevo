import React from 'react';
import { useApp } from '@core/store/AppContext';
import { MarketplaceCar } from '@core/types';
import { Scale } from 'lucide-react';
import { Button, Modal } from '@shared/ui';
import marketplaceCarImg from '@assets/images/marketplace_car_1792693242183.jpg';

interface Props {
  cars: MarketplaceCar[];
  onClose: () => void;
  onOpenInspection: (car: MarketplaceCar) => void;
}

export const CarComparisonDrawer: React.FC<Props> = ({
  cars,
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
    return tx.toLowerCase() === 'automatic' ? 'أوتوماتيك' : tx.toLowerCase() === 'manual' ? 'مانيوال' : tx;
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
      valA: carA.year,
      valB: carB.year,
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
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? 'مقارنة فنية جنب إلى جنب' : 'Side-by-Side Model Comparison'}
      subtitle={isRtl ? 'مقارنة المواصفات والفحص الفني ١٥٠ نقطة' : 'Technical & 150-point audit comparison'}
      icon={<Scale className="w-4 h-4 text-[#0044FC]" />}
      maxWidth="2xl"
      footer={
        <Button fullWidth variant="primary" onClick={onClose}>
          {isRtl ? 'إغلاق المقارنة' : 'Close Comparison'}
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Cars Headers */}
        <div className="grid grid-cols-2 gap-3">
          {[carA, carB].map((car) => (
            <div
              key={car.id}
              className="p-3 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] text-center"
            >
              <img
                src={car.imageUrl || marketplaceCarImg}
                alt={car.model}
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = marketplaceCarImg;
                }}
                className="w-full h-24 object-cover rounded-xl mb-2"
              />
              <h4 className="font-extrabold text-[#0A1230]">
                {car.make} {car.model}
              </h4>
              <span className="font-mono tabular-nums text-[#0044FC] font-black block mt-0.5">
                {car.priceEgp.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
              </span>
              <button
                type="button"
                onClick={() => onOpenInspection(car)}
                className="mt-2 text-[11px] font-bold text-[#0B8A4E] hover:underline block mx-auto cursor-pointer"
              >
                {isRtl ? 'عرض تقرير الفحص' : 'View 150-Point Report'}
              </button>
            </div>
          ))}
        </div>

        {/* Comparison Matrix */}
        <div className="divide-y divide-[#E4E7EF] border border-[#E4E7EF] rounded-2xl bg-white px-3">
          {comparisonRows.map((row, idx) => (
            <div key={idx} className="py-2.5">
              <span className="block text-[10px] text-[#5F6582] uppercase font-mono tracking-wider mb-1 text-center font-semibold">
                {isRtl ? row.labelAr : row.labelEn}
              </span>
              <div className="grid grid-cols-2 gap-3 text-center">
                <span
                  className={`font-semibold ${
                    row.highlight ? 'text-[#0044FC] font-mono tabular-nums font-bold' : 'text-[#0A1230]'
                  }`}
                >
                  {row.valA}
                </span>
                <span
                  className={`font-semibold ${
                    row.highlight ? 'text-[#0044FC] font-mono tabular-nums font-bold' : 'text-[#0A1230]'
                  }`}
                >
                  {row.valB}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
