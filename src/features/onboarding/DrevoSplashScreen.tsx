import React from 'react';
import logoWhiteImg from '@assets/drevo/logoWhite.png';

interface DrevoSplashScreenProps {
  isRtl: boolean;
  onContinue: () => void;
}

export const DrevoSplashScreen: React.FC<DrevoSplashScreenProps> = ({ isRtl, onContinue }) => {
  return (
    <div
      onClick={onContinue}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onContinue();
      }}
      className="yd-fade min-h-screen w-full flex flex-col items-center justify-center relative overflow-hidden px-6 py-12 text-white cursor-pointer select-none"
      style={{
        background: 'linear-gradient(160deg, #0030B8 0%, #0044FC 55%, #2F63FF 100%)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 390 844"
        preserveAspectRatio="none"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <path d="M-60 560C80 470 240 450 460 380V900H-60Z" fill="#FFFFFF" fillOpacity=".06" />
        <path d="M-60 260C100 210 260 160 460 70V-20H-60Z" fill="#001E8C" fillOpacity=".25" />
      </svg>

      <div className="relative z-10 flex flex-col items-center justify-center gap-12 text-center">
        <img
          src={logoWhiteImg}
          alt="Drevo. Learn. Drive. Go."
          className="yd-mark w-[248px] h-auto object-contain"
        />

        <div className="flex flex-col items-center gap-3">
          <span
            aria-hidden="true"
            className="w-24 h-1 rounded-[2px] bg-white/25 overflow-hidden block relative"
          >
            <span className="yd-load block h-1 rounded-[2px] bg-[#FFB547]" />
          </span>
          <span className="text-[13px] leading-[18px] font-medium text-white/75">
            {isRtl ? 'اضغط للمتابعة' : 'Tap to continue'}
          </span>
        </div>
      </div>
    </div>
  );
};
