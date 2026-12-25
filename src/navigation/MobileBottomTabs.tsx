import React from 'react';
import { useApp } from '@core/store/AppContext';
import { MobileTab, useMobileNavigation } from './MobileNavigationContext';
import { Calendar, GraduationCap, Home, User, Users } from 'lucide-react';

export const MobileBottomTabs: React.FC = () => {
  const { isRtl, activeRescue } = useApp();
  const { activeTab, setActiveTab } = useMobileNavigation();

  const isLifeSubRoute =
    activeTab === 'care' || activeTab === 'rescue' || activeTab === 'cars' || activeTab === 'garage';

  const tabs: {
    id: MobileTab;
    labelEn: string;
    labelAr: string;
    icon: (active: boolean) => React.ReactNode;
    badge?: boolean;
  }[] = [
    {
      id: 'home',
      labelEn: 'Home',
      labelAr: 'الرئيسية',
      icon: (active) => <Home className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
    },
    {
      id: 'coaches',
      labelEn: 'Coaches',
      labelAr: 'المدربون',
      icon: (active) => <Users className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
    },
    {
      id: 'lessons',
      labelEn: 'Lessons',
      labelAr: 'الحصص',
      icon: (active) => <Calendar className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
    },
    {
      id: 'learn',
      labelEn: 'Learn',
      labelAr: 'تعلّم',
      icon: (active) => <GraduationCap className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
    },
    {
      id: 'profile',
      labelEn: 'Profile',
      labelAr: 'حسابي',
      badge: Boolean(activeRescue),
      icon: (active) => <User className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />,
    },
  ];

  return (
    <nav
      aria-label={isRtl ? 'القائمة السفلية' : 'Bottom navigation'}
      className="shrink-0 z-40 bg-white border-t border-[#E4E7EF] px-2 pt-1.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 items-center max-w-lg mx-auto">
        {tabs.map((tab) => {
          const isActive =
            activeTab === tab.id || (tab.id === 'profile' && isLifeSubRoute);

          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`bottom-tab-${tab.id}`}
              onClick={() => {
                setActiveTab(tab.id);
                const scroller = document.querySelector('[data-mobile-scroll-container]');
                if (scroller) {
                  scroller.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className="relative h-14 flex flex-col items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap yd-press"
            >
              <div
                className={`w-[52px] h-[30px] rounded-[15px] flex items-center justify-center transition-colors relative ${
                  isActive ? 'bg-[#EBF0FF] text-[#0044FC]' : 'bg-transparent text-[#5F6582]'
                }`}
              >
                {tab.icon(isActive)}
                {tab.badge && (
                  <span className="absolute top-1.5 end-3 w-2 h-2 rounded-full bg-[#B42318] ring-2 ring-white" />
                )}
              </div>
              <span
                className={`text-[12px] leading-[16px] font-bold tracking-tight transition-colors ${
                  isActive ? 'text-[#0044FC]' : 'text-[#5F6582]'
                }`}
              >
                {isRtl ? tab.labelAr : tab.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

