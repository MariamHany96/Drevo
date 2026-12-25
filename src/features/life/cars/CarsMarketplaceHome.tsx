import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { MarketplaceCar } from '@core/types';
import {
  Search,
  ShieldCheck,
  CheckCircle2,
  Scale,
  Phone,
  Car,
} from 'lucide-react';
import { Button, DrevoLogo, EmptyState, TextInput } from '@shared/ui';
import markWhiteImg from '@assets/drevo/markWhite.png';
import marketplaceCarImg from '@assets/drevo/cars.jpg';

export const CarsMarketplaceHome: React.FC<{
  onOpenInspection: (car: MarketplaceCar) => void;
  onOpenComparison: () => void;
}> = ({ onOpenInspection, onOpenComparison }) => {
  const {
    cars,
    comparedCarIds,
    toggleCompareCar,
    language,
    setShowBookingSuccessToast,
  } = useApp();
  const isRtl = language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMake, setSelectedMake] = useState<string>('all');

  const filteredCars = cars.filter((c) => {
    if (selectedMake !== 'all' && c.make.toLowerCase() !== selectedMake.toLowerCase()) {
      return false;
    }
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.make.toLowerCase().includes(q) ||
      c.model.toLowerCase().includes(q) ||
      c.showroomName.toLowerCase().includes(q)
    );
  });

  const handleContactShowroom = (car: MarketplaceCar) => {
    setShowBookingSuccessToast(
      isRtl
        ? `تم طلب حجز موعد معاينة وتجربة قيادة لسيارة ${car.make} ${car.model} مع معرض ${car.showroomNameAr}!`
        : `Test drive & viewing request sent to ${car.showroomName} for ${car.make} ${car.model}!`
    );
  };

  return (
    <div className="space-y-4 pb-20 dm-animate-in max-w-lg mx-auto">
      {/* Drevo Cars Marketplace Header */}
      <div className="yd-herohead relative overflow-hidden rounded-[24px] p-5 text-white space-y-3.5 yd-card-shadow">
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

        <div className="relative z-10">
          <div className="flex items-center justify-between gap-2 mb-2">
            <DrevoLogo variant="light" size="xs" />
            <div className="flex items-center gap-1.5 text-xs text-[#DCE4FF] font-bold">
              <ShieldCheck className="w-4 h-4 text-[#FFB547] shrink-0" />
              <span>
                {isRtl ? 'سيارات معتمدة' : 'Drevo Cars'}
              </span>
            </div>
          </div>
          <h2 className="text-[22px] leading-[28px] font-extrabold text-white mt-1 tracking-[-0.015em]">
            {isRtl ? 'سيارات مفحوصة ١٥٠ نقطة من كبرى المعارض' : 'Certified Pre-Owned & Showrooms'}
          </h2>
          <p className="text-[14px] leading-[20px] text-[#DCE4FF] mt-1">
            {isRtl
              ? 'شراء مضمون بدون مفاجآت: فحص فني هندسي مستقل، أوراق مرورية سليمة، وفابريكا بالكامل.'
              : 'Buy with absolute peace of mind: mandatory 150-point technical report and verified Moroor titles.'}
          </p>
        </div>

        <div className="relative z-10 bg-white rounded-[14px] p-0.5 text-[#0A1230] shadow-xs">
          <TextInput
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            prefixIcon={<Search className="w-4 h-4 text-[#5F6582]" />}
            placeholder={
              isRtl
                ? 'ابحث بالماركة أو الموديل (تويوتا، هيونداي، إم جي)...'
                : 'Search make or model (Toyota, Tucson, MG)...'
            }
          />
        </div>
      </div>

      {/* Compare Bar if cars selected */}
      {comparedCarIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-[#0044FC] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
            <Scale className="w-4 h-4 shrink-0" />
            <span>
              {isRtl
                ? `تم تحديد (${comparedCarIds.length}/2) سيارة للمقارنة`
                : `${comparedCarIds.length}/2 Cars Selected to Compare`}
            </span>
          </div>

          <Button
            size="sm"
            variant="secondary"
            onClick={onOpenComparison}
            disabled={comparedCarIds.length < 2}
          >
            {isRtl ? 'قارن الآن' : 'Compare Now'}
          </Button>
        </div>
      )}

      {/* Make Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-xs pb-0.5">
        {[
          { id: 'all', label: isRtl ? 'كل الماركات' : 'All Makes' },
          { id: 'toyota', label: isRtl ? 'تويوتا' : 'Toyota' },
          { id: 'hyundai', label: isRtl ? 'هيونداي' : 'Hyundai' },
          { id: 'mg', label: isRtl ? 'إم جي' : 'MG' },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setSelectedMake(m.id)}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border whitespace-nowrap transition-colors font-semibold cursor-pointer dm-press ${
              selectedMake === m.id
                ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:bg-[#F6F7FA]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Car Cards Grid */}
      {filteredCars.length === 0 ? (
        <EmptyState
          icon={<Car className="w-5 h-5" />}
          title={isRtl ? 'لا توجد سيارات مطابقة لبحثك' : 'No Matching Vehicles Found'}
          description={
            isRtl
              ? 'جرب تغيير الماركة المختارة أو مسح كلمة البحث لعرض جميع السيارات المفحوصة.'
              : 'Try clearing your search or selecting All Makes to view all inspected cars.'
          }
          actionLabel={isRtl ? 'عرض كل السيارات' : 'Show All Cars'}
          onAction={() => {
            setSearchQuery('');
            setSelectedMake('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCars.map((car) => {
            const isComparing = comparedCarIds.includes(car.id);
            return (
              <div
                key={car.id}
                className="rounded-[24px] bg-white border border-[#E4E7EF] yd-card-subtle overflow-hidden hover:border-[#0044FC] transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Photo & Badges */}
                  <div className="relative h-44 bg-[#F0F2F7] overflow-hidden">
                    <img
                      src={car.imageUrl || marketplaceCarImg}
                      alt={`${car.make} ${car.model}`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = marketplaceCarImg;
                      }}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />

                    {/* Inspection Score */}
                    <div className="absolute top-3 start-3 px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-md border border-[#A6E2C4] text-[#0B7A4B] flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#0B7A4B]" />
                      <span className="font-mono tabular-nums text-xs font-extrabold" dir="ltr">
                        {car.inspectionScore}/100
                      </span>
                      <span className="text-[10px] text-[#3D4466] font-semibold">
                        {isRtl ? 'فحص معتمد' : 'Grade A'}
                      </span>
                    </div>

                    {/* Showroom Name */}
                    <div className="absolute bottom-3 end-3 px-2.5 py-1 rounded-lg bg-[#0A1230]/85 text-[10px] text-white font-semibold backdrop-blur-md">
                      {isRtl ? car.showroomNameAr : car.showroomName}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-extrabold text-[#0A1230]">
                          {car.year} {car.make} {car.model}
                        </h3>
                        <p className="text-xs text-[#5F6582] mt-0.5 tabular-nums">
                          {car.trim} ·{' '}
                          {isRtl
                            ? car.transmission.toLowerCase() === 'automatic'
                              ? 'أوتوماتيك'
                              : car.transmission.toLowerCase() === 'manual'
                              ? 'مانيوال'
                              : car.transmission
                            : car.transmission.toUpperCase()}{' '}
                          · {car.mileageKm.toLocaleString()} {isRtl ? 'كم' : 'KM'}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <span className="font-mono tabular-nums text-base sm:text-lg font-black text-[#0044FC] block">
                          {car.priceEgp.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-[#5F6582] block">
                          {isRtl ? 'ج.م كاش / تقسيط' : 'EGP Cash / Installment'}
                        </span>
                      </div>
                    </div>

                    {/* Highlights */}
                    <div className="space-y-1 text-xs text-[#3D4466] pt-2.5 border-t border-[#E4E7EF]">
                      {(isRtl ? car.highlightsAr : car.highlights).slice(0, 2).map((hl, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0" />
                          <span className="truncate">{hl}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="p-4 pt-2 border-t border-[#E4E7EF] flex items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="flex-1"
                    onClick={() => onOpenInspection(car)}
                    leftIcon={<ShieldCheck className="w-3.5 h-3.5 text-[#0B8A4E]" />}
                  >
                    {isRtl ? 'شهادة الفحص (١٥٠ نقطة)' : '150-Point Report'}
                  </Button>

                  <Button
                    size="sm"
                    variant={isComparing ? 'primary' : 'outline'}
                    onClick={() => toggleCompareCar(car.id)}
                    leftIcon={<Scale className="w-3.5 h-3.5" />}
                  >
                    {isComparing ? (isRtl ? 'محدد' : 'Added') : isRtl ? 'مقارنة' : 'Compare'}
                  </Button>

                  <Button
                    size="sm"
                    variant="emerald"
                    onClick={() => handleContactShowroom(car)}
                    title={isRtl ? 'حجز موعد بالمعرض' : 'Contact Showroom'}
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
