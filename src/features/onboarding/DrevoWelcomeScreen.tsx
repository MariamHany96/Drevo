import { PREVIEW_FEATURES } from '@core/config';
import React from 'react';
import { useApp } from '@core/store/AppContext';
import { triggerHaptic } from '@platform/nativeBridge';
import { Building2, Globe, Presentation } from 'lucide-react';
import { isNativePlatform } from '@platform/nativeBridge';
import { PWAInstallButton } from '@platform/pwa/PWAInstallButton';
import welcomePhoto from '@assets/drevo/welcome.jpg';
import logoWhiteImg from '@assets/drevo/logoWhite.png';

interface DrevoWelcomeScreenProps {
  onGetStarted: () => void;
  onAlreadyHaveAccount: () => void;
  onContinueAsGuest: () => void;
}

export const DrevoWelcomeScreen: React.FC<DrevoWelcomeScreenProps> = ({
  onGetStarted,
  onAlreadyHaveAccount,
  onContinueAsGuest,
}) => {
  const { language, setLanguage, isRtl, setRole } = useApp();

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="yd-fade min-h-screen w-full bg-white flex flex-col justify-between overflow-hidden"
    >
      {/* Top Hero Photo extracted from Drevo-Prototype.html (470px with scrim fade) */}
      <div className="relative h-[52vh] min-h-[340px] max-h-[470px] w-full flex-none overflow-hidden bg-[#0A1230]">
        <img
          src={welcomePhoto}
          alt={
            isRtl
              ? 'متدربة تقود السيارة ومدربها بجانبها'
              : 'A driving student at the wheel with her instructor beside her'
          }
          className="absolute inset-0 w-full h-full object-cover object-[50%_40%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,18,48,0.55) 0%, rgba(10,18,48,0) 32%, rgba(255,255,255,0) 62%, #FFFFFF 100%)',
          }}
        />

        {/* Overlay Brand Logo & Language Toggle */}
        <div className="absolute top-[max(1.5rem,env(safe-area-inset-top))] sm:top-[56px] inset-x-6 flex items-center justify-between">
          <img
            src={logoWhiteImg}
            alt="Drevo"
            className="h-[34px] w-auto object-contain select-none"
          />

          <button
            type="button"
            data-testid="welcome-language-toggle-btn"
            aria-label={isRtl ? 'تغيير اللغة' : 'Switch language'}
            onClick={() => {
              triggerHaptic('light');
              setLanguage(language === 'en' ? 'ar' : 'en');
            }}
            className="yd-press h-[44px] px-[14px] rounded-[22px] border border-white/50 bg-white/12 hover:bg-white/22 backdrop-blur-md text-white text-[14px] font-bold flex items-center gap-[6px] cursor-pointer"
          >
            <Globe className="w-[18px] h-[18px] shrink-0" />
            <span>{language === 'en' ? 'عربي' : 'English'}</span>
          </button>
        </div>
      </div>

      {/* Prototype Content & Actions Container */}
      <div className="flex-1 bg-white px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col justify-between max-w-lg mx-auto w-full">
        <div className="yd-rise -mt-6 relative flex flex-col gap-3">
          <h1 className="m-0 text-[32px] leading-[38px] font-extrabold tracking-[-0.025em] text-[#0A1230]">
            {isRtl
              ? 'اتعلم السواقة مع مدرب تقدر تثق فيه'
              : 'Learn to drive with a coach you can trust'}
          </h1>

          <p className="m-0 text-[16px] leading-[24px] font-medium text-[#3D4466]">
            {isRtl
              ? 'مدربين موثقين قريبين منك، دفع آمن، وكل اللي محتاجه لاختبار المرور.'
              : 'Verified coaches near you, protected payments, and everything you need for the Moroor test.'}
          </p>
        </div>

        {/* Actions matching prototype: solid primary + clear transparent secondary */}
        <div className="flex flex-col gap-2 pt-6">
          <button
            type="button"
            data-testid="welcome-get-started-btn"
            onClick={() => {
              triggerHaptic('medium');
              onGetStarted();
            }}
            className="yd-press w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] border border-[#0044FC] text-white font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer text-center leading-snug break-words"
          >
            <span>{isRtl ? 'ابدأ الآن' : 'Get started'}</span>
          </button>

          <button
            type="button"
            data-testid="welcome-already-account-btn"
            onClick={() => {
              triggerHaptic('light');
              onAlreadyHaveAccount();
            }}
            className="yd-press w-full min-h-[52px] px-5 py-3 rounded-[14px] bg-transparent hover:bg-[#EBF0FF]/40 border border-transparent text-[#0044FC] font-bold text-[16px] flex items-center justify-center gap-2 cursor-pointer shadow-none text-center leading-snug break-words"
          >
            <span>{isRtl ? 'عندي حساب بالفعل' : 'I already have an account'}</span>
          </button>

          {/* Subtle Access & iOS Demo Install Row */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5 text-[13px] leading-[18px]">
            <button
              type="button"
              data-testid="welcome-guest-btn"
              onClick={onContinueAsGuest}
              className="py-2 px-3 text-[#5F6582] hover:text-[#0A1230] font-semibold cursor-pointer transition-colors"
            >
              {isRtl ? 'تصفح كزائر' : 'Browse as Guest'}
            </button>
            {!isNativePlatform() && <PWAInstallButton variant="pill" />}
            {PREVIEW_FEATURES && <button
              type="button"
              data-testid="welcome-center-demo-btn"
              onClick={() => {
                triggerHaptic('light');
                window.dispatchEvent(new CustomEvent('drevo-open-demo'));
              }}
              className="px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-xl bg-[#0A1230] hover:bg-[#141E46] text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer yd-press"
            >
              <Presentation className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
              <span>{isRtl ? 'عرض السنتر (PPTX / فيديو)' : 'Center Pitch & Video'}</span>
            </button>}
          </div>

          {/* Direct In-App Portals (Works inside iPhone & Preview without external links) */}
          <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              data-testid="welcome-open-center-btn"
              onClick={() => {
                triggerHaptic('light');
                setRole('center');
              }}
              className="px-3 py-1.5 min-h-[34px] text-xs font-bold rounded-xl bg-[#F0F2F7] hover:bg-[#E4E7EF] border border-[#E4E7EF] text-[#0A1230] flex items-center gap-1.5 cursor-pointer yd-press"
            >
              <Building2 className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span>{isRtl ? 'دخول المراكز' : 'Centre sign-in'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
