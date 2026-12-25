import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { WARNING_LIGHTS, MAINTENANCE_SCHEDULE, SERVICE_CENTERS } from '@core/data/seedCatalog';
import { WarningLight, ServiceCenter } from '@core/types';
import {
  Search,
  AlertTriangle,
  Wrench,
  ChevronRight,
  MapPin,
  Star,
  CheckCircle2,
  Calendar,
  Clock,
  Lightbulb,
} from 'lucide-react';
import { Button, Card, DrevoLogo, EmptyState, TextInput } from '@shared/ui';
import markWhiteImg from '@assets/drevo/markWhite.png';
import carePhotoImg from '@assets/drevo/care.jpg';

export const CareDiagnosticsHome: React.FC<{
  onSelectWarningLight: (wl: WarningLight) => void;
  onSelectServiceCenter: (sc: ServiceCenter) => void;
}> = ({ onSelectWarningLight, onSelectServiceCenter }) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSeverity, setSelectedSeverity] = useState<'all' | 'red' | 'yellow'>('all');
  const [activeTab, setActiveTab] = useState<'lights' | 'schedule' | 'centers'>('lights');

  const filteredLights = WARNING_LIGHTS.filter((light) => {
    if (selectedSeverity !== 'all' && light.severity !== selectedSeverity) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      light.name.toLowerCase().includes(q) ||
      light.nameAr.includes(q) ||
      light.code.toLowerCase().includes(q) ||
      light.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4 pb-20 dm-animate-in max-w-lg mx-auto">
      {/* Drevo Care Header Banner */}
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
              <Wrench className="w-4 h-4 shrink-0 text-[#FFB547]" />
              <span>{isRtl ? 'دريفو كير' : 'Drevo Care'}</span>
            </div>
          </div>
          <h2 className="text-[22px] leading-[28px] font-extrabold text-white mt-1 tracking-[-0.015em]">
            {isRtl ? 'دليل إشارات التابلوه والصيانة الدورية' : 'Dashboard Warnings & Service Guide'}
          </h2>
          <p className="text-[14px] leading-[20px] text-[#DCE4FF] mt-1">
            {isRtl
              ? 'محرك بحث متطور للمبات الأعطال، جدول صيانات الكيلومترات، ومراكز الخدمة المعتمدة في مصر.'
              : 'Look up warning lights instantly, review mileage service intervals, and book vetted repair shops.'}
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
                ? 'ابحث باسم اللمبة أو الكود (مثال: لمبة الأعطال أو الزيت أو الفرامل)...'
                : 'Search by light name, symptom or code (e.g. Engine, Oil, ABS)...'
            }
          />
        </div>
      </div>

      <img
        src={carePhotoImg}
        alt={isRtl ? 'فحص السيارة في مركز الصيانة' : 'A technician checking a car at a service center'}
        className="w-full h-[150px] object-cover rounded-[20px] border border-[#E4E7EF]"
      />

      {/* Segmented Section Navigation */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-[#E9ECF3] rounded-[16px]">
        {[
          { id: 'lights' as const, en: 'Warning Lights', ar: 'إشارات التابلوه' },
          { id: 'schedule' as const, en: 'Maintenance', ar: 'جدول الصيانات' },
          { id: 'centers' as const, en: 'Service Centers', ar: 'مراكز الصيانة' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[42px] px-2 py-1.5 text-xs font-extrabold rounded-[12px] border transition-all cursor-pointer whitespace-nowrap truncate yd-press ${
              activeTab === tab.id
                ? 'bg-blue-100 border-[#0044FC] text-[#0044FC]'
                : 'border-transparent text-[#5F6582] hover:text-[#0A1230]'
            }`}
          >
            {isRtl ? tab.ar : tab.en}
          </button>
        ))}
      </div>

      {/* Tab 1: Warning Lights Lookup */}
      {activeTab === 'lights' && (
        <div className="space-y-3">
          <div className="flex gap-2 items-center text-xs overflow-x-auto no-scrollbar pb-0.5">
            <span className="text-[#5F6582] text-[11px] font-semibold shrink-0">
              {isRtl ? 'درجة الخطورة:' : 'Severity:'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedSeverity('all')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border transition-colors font-semibold shrink-0 cursor-pointer dm-press ${
                selectedSeverity === 'all'
                  ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
                  : 'bg-white text-[#3D4466] border-[#E4E7EF] hover:bg-[#F6F7FA]'
              }`}
            >
              {isRtl ? 'الكل' : 'All'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedSeverity('red')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl transition-colors font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dm-press ${
                selectedSeverity === 'red'
                  ? 'bg-[#B42318] text-white font-bold'
                  : 'bg-[#FDECEA] text-[#B42318] border border-[#F5C2C0] hover:bg-[#FADAD8]'
              }`}
            >
              <span>{isRtl ? 'أحمر (توقف فوري)' : 'Red (Critical Stop)'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedSeverity('yellow')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl transition-colors font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer dm-press ${
                selectedSeverity === 'yellow'
                  ? 'bg-[#FFB547] text-[#0A1230] font-bold'
                  : 'bg-[#FFF4DC] text-[#7A4D00] border border-[#F5DFA8] hover:bg-[#FDEBC2]'
              }`}
            >
              <span>{isRtl ? 'أصفر (تحذير)' : 'Yellow (Caution)'}</span>
            </button>
          </div>

          {filteredLights.length === 0 ? (
            <EmptyState
              icon={<Search className="w-5 h-5" />}
              title={isRtl ? 'لم يتم العثور على إشارة مطابقة' : 'No Matching Warning Lights'}
              description={
                isRtl
                  ? 'جرب مسح كلمة البحث أو اختيار كل درجات الخطورة لعرض كافة إشارات التابلوه.'
                  : 'Try clearing your search query or switching the severity filter.'
              }
              actionLabel={isRtl ? 'إعادة ضبط البحث' : 'Reset Filters'}
              onAction={() => {
                setSearchQuery('');
                setSelectedSeverity('all');
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {filteredLights.map((light) => {
                const isRed = light.severity === 'red';
                return (
                  <button
                    key={light.id}
                    type="button"
                    onClick={() => onSelectWarningLight(light)}
                    className="w-full text-start p-4 rounded-[20px] bg-white border border-[#E4E7EF] yd-card-subtle hover:border-[#0044FC] transition-all cursor-pointer flex items-center justify-between gap-3 group yd-press"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${
                          isRed
                            ? 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
                            : 'bg-[#FFF4DC] border-[#F5DFA8] text-[#C27803]'
                        }`}
                      >
                        <AlertTriangle className="w-5 h-5" />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-xs sm:text-sm text-[#0A1230] group-hover:text-[#0044FC] transition-colors">
                            {isRtl ? light.nameAr : light.name}
                          </h4>
                          <span className="font-mono text-[10px] text-[#5F6582]" dir="ltr">
                            {light.code}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#3D4466] line-clamp-1 mt-0.5">
                          {isRtl ? light.immediateActionAr : light.immediateAction}
                        </p>

                        <div className="flex items-center gap-1.5 mt-1.5 text-[10px] flex-wrap">
                          <span
                            className={`font-bold ${
                              isRed ? 'text-[#B42318]' : 'text-[#7A4D00]'
                            }`}
                          >
                            {light.safeToDrive
                              ? isRtl
                                ? 'قيادة بحذر إلى المركز'
                                : 'Drivable with caution'
                              : isRtl
                              ? 'توقف فوري واطلب ونش'
                              : 'Immediate Stop & Tow'}
                          </span>
                          <span className="text-[#C9CEDB]">·</span>
                          <span className="text-[#5F6582]">
                            {isRtl ? light.categoryAr : light.category}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-[#5F6582] group-hover:text-[#0044FC] transition-all shrink-0 rtl:rotate-180" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Maintenance Mileage Schedule */}
      {activeTab === 'schedule' && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-2xl bg-[#EBF0FF] border border-[#D6E0FF]">
            <span className="font-bold text-xs text-[#0A1230] block mb-0.5">
              {isRtl ? 'جدول الكيلومترات المعتمد في مصر:' : 'Egypt Periodic Maintenance Guidelines:'}
            </span>
            <span className="text-[#3D4466] text-[11px] leading-relaxed block">
              {isRtl
                ? 'مراعي للحرارة العالية صيفاً، وزحام إشارات القاهرة الكبرى، وأتربة الطرق السريعة.'
                : 'Optimized for high summer temperatures, Cairo stop-and-go traffic, and desert air filtration.'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {MAINTENANCE_SCHEDULE.map((item) => (
              <Card key={item.id} padding="md" className="space-y-3 border-[#E4E7EF]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono tabular-nums text-[10px] text-[#0044FC] uppercase font-bold tracking-wider">
                      {item.intervalKm.toLocaleString()} {isRtl ? 'كم · صيانة دورية' : 'KM MILESTONE'}
                    </span>
                    <h4 className="font-extrabold text-sm text-[#0A1230] mt-0.5">
                      {isRtl ? item.titleAr : item.title}
                    </h4>
                  </div>
                  <div className="text-end shrink-0">
                    <span className="font-mono tabular-nums font-extrabold text-[#0B8A4E] text-sm">
                      ~{item.estimatedCostEgp.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-[#5F6582] block">
                      {isRtl ? 'ج.م تقديري' : 'EGP est.'}
                    </span>
                  </div>
                </div>

                <ul className="space-y-1.5 text-xs text-[#3D4466] pt-2.5 border-t border-[#E4E7EF]">
                  {(isRtl ? item.itemsAr : item.items).map((itm, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#0044FC] shrink-0 mt-0.5" />
                      <span>{itm}</span>
                    </li>
                  ))}
                </ul>

                {item.recommendedSeasonTip && (
                  <div className="p-2.5 rounded-xl bg-[#FFF4DC] border border-[#F5DFA8] text-[11px] text-[#7A4D00] flex items-start gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-[#C27803] shrink-0 mt-0.5" />
                    <span>{isRtl ? item.recommendedSeasonTipAr : item.recommendedSeasonTip}</span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Service Centers Directory */}
      {activeTab === 'centers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {SERVICE_CENTERS.map((sc) => (
            <Card key={sc.id} padding="md" className="space-y-3 flex flex-col justify-between border-[#E4E7EF]">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h4 className="font-extrabold text-sm text-[#0A1230]">
                        {isRtl ? sc.nameAr : sc.name}
                      </h4>
                      {sc.verifiedPartner && (
                        <span className="text-[10px] font-bold text-[#0B8A4E]">
                          · ✓ {isRtl ? 'معتمد' : 'Verified'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#3D4466] flex items-center gap-1 mt-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B42318] shrink-0" />
                      <span>{isRtl ? sc.addressAr : sc.address}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-[#C27803] text-xs font-bold shrink-0">
                    <Star className="w-3.5 h-3.5 fill-[#FFB547] text-[#FFB547]" />
                    <span className="font-mono tabular-nums">{sc.rating}</span>
                    <span className="text-[10px] text-[#5F6582]">({sc.reviewsCount})</span>
                  </div>
                </div>

                {/* Quick service pricing tags */}
                <div className="flex flex-wrap gap-1.5">
                  {sc.servicesOffered.slice(0, 3).map((srv, si) => (
                    <span
                      key={si}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466]"
                    >
                      {isRtl ? srv.serviceNameAr : srv.serviceName} ·{' '}
                      <strong className="text-[#0044FC] font-mono tabular-nums">
                        {srv.priceEgp} {isRtl ? 'ج.م' : 'EGP'}
                      </strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#E4E7EF] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#5F6582] flex items-center gap-1" dir="ltr">
                  <Clock className="w-3.5 h-3.5 text-[#5F6582]" />
                  <span>{sc.openHours}</span>
                </span>

                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => onSelectServiceCenter(sc)}
                  leftIcon={<Calendar className="w-3.5 h-3.5" />}
                >
                  {isRtl ? 'حجز موعد' : 'Book Appointment'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
