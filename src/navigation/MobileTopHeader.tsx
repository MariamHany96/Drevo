import React from 'react';
import { useApp } from '@core/store/AppContext';
import { triggerHaptic } from '@platform/nativeBridge';
import { DrevoLogo } from '@shared/ui';
import { useMobileNavigation } from './MobileNavigationContext';
import { ArrowLeft, ChevronDown, Globe, UserCircle2 } from 'lucide-react';

export const MobileTopHeader: React.FC = () => {
  const { role, language, setLanguage, isRtl, studentProfile, instructorProfile, onboardingType } = useApp();
  const { activeTab, setActiveTab, setShowAccountSheet } = useMobileNavigation();

  const tabTitles: Record<string, { en: string; ar: string }> = {
    home: { en: 'Home', ar: 'الرئيسية' },
    coaches: { en: 'Verified Coaches', ar: 'الكباتن المعتمدون' },
    lessons: { en: 'My Lessons', ar: 'حصصي التدريبية' },
    learn: { en: 'Learn', ar: 'تعلّم' },
    profile: { en: 'Profile & Settings', ar: 'حسابي والإعدادات' },
    care: { en: 'Car Diagnostics & Care', ar: 'فحص وصيانة السيارة' },
    rescue: { en: 'Roadside Rescue & SOS', ar: 'الإنقاذ والطوارئ' },
    cars: { en: 'Certified Cars Market', ar: 'سوق السيارات المعتمدة' },
    garage: { en: 'Digital Garage Log', ar: 'كراج سيارتي الرقمي' },
  };

  const isLifeSubRoute = ['care', 'rescue', 'cars', 'garage'].includes(activeTab) && role !== 'instructor';

  const roleBadge =
    role === 'instructor'
      ? isRtl
        ? 'كابتن'
        : 'Coach'
      : role === 'graduate'
      ? isRtl
        ? 'خريج'
        : 'Life'
      : isRtl
      ? 'متدرب'
      : 'Student';

  const subtitle =
    role === 'instructor'
      ? isRtl
        ? 'بوابة الكابتن المدرب'
        : 'Coach Console'
      : isRtl
      ? tabTitles[activeTab]?.ar || 'دريفو'
      : tabTitles[activeTab]?.en || 'Drevo';

  const displayName =
    role === 'instructor'
      ? instructorProfile.name?.split(' ')[0] || roleBadge
      : studentProfile.name?.split(' ')[0] || roleBadge;

  return (
    <header
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`sticky top-0 z-40 w-full px-5 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] shrink-0 ${
        isLifeSubRoute
          ? 'bg-[#F6F7FA]/95 backdrop-blur-xs'
          : 'bg-white border-b border-[#E4E7EF]'
      }`}
    >
      <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
        <div className="flex items-center gap-3 min-w-0">
          {isLifeSubRoute ? (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                aria-label={isRtl ? 'رجوع' : 'Back'}
                className="w-11 h-11 rounded-[14px] bg-white hover:bg-[#F0F2F7] border border-[#E4E7EF] text-[#0A1230] flex items-center justify-center shrink-0 cursor-pointer yd-press"
              >
                <ArrowLeft className="w-5 h-5 yd-flip" />
              </button>
              <div className="min-w-0">
                <h1 className="text-[20px] font-extrabold tracking-tight text-[#0A1230] truncate">
                  {subtitle}
                </h1>
              </div>
            </>
          ) : (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DrevoLogo variant="dark" size="xs" />
                <span className="text-[11px] font-bold text-[#0044FC] whitespace-nowrap">
                  · {roleBadge}
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#5F6582] block truncate mt-0.5">
                {subtitle}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onboardingType === 'instructor' && (
            <button
              type="button"
              data-testid="language-toggle-btn"
              onClick={() => {
                triggerHaptic('light');
                setLanguage(language === 'en' ? 'ar' : 'en');
              }}
              aria-label={isRtl ? 'تبديل اللغة' : 'Switch language'}
              className="h-11 px-3 rounded-[14px] bg-white hover:bg-[#F6F7FA] border border-[#E4E7EF] text-xs font-bold text-[#0A1230] flex items-center gap-1.5 cursor-pointer yd-press"
            >
              <Globe className="w-4 h-4 text-[#0044FC] shrink-0" />
              <span>{language === 'en' ? 'عربي' : 'EN'}</span>
            </button>
          )}

          {!isLifeSubRoute && (
            <button
              type="button"
              data-testid="mobile-account-switcher-btn"
              onClick={() => {
                triggerHaptic('light');
                setShowAccountSheet(true);
              }}
              className="h-11 ps-3 pe-2.5 rounded-[14px] bg-[#0A1230] hover:bg-[#19234D] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer yd-press shadow-2xs"
            >
              <UserCircle2 className="w-4 h-4 text-[#D6E0FF] shrink-0" />
              <span className="max-w-[78px] truncate">{displayName}</span>
              <ChevronDown className="w-3.5 h-3.5 text-[#C9CEDB] shrink-0" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
