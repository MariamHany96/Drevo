import React from 'react';
import logoWhiteImg from '@assets/drevo/logoWhite.png';
import logoColourImg from '@assets/drevo/logoColour.png';
import markColourImg from '@assets/drevo/markColour.png';
import markWhiteImg from '@assets/drevo/markWhite.png';

interface DrevoLogoProps {
  variant?: 'dark' | 'light' | 'mark' | 'mark-light';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  subtitle?: string;
  className?: string;
}

export const DrevoLogo: React.FC<DrevoLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showTagline = false,
  subtitle,
  className = '',
}) => {
  const heightClass = {
    xs: 'h-7',
    sm: 'h-[34px]',
    md: 'h-[40px]',
    lg: 'h-[64px]',
  }[size];

  const markSizeClass = {
    xs: 'h-7 w-auto',
    sm: 'h-8 w-auto',
    md: 'h-10 w-auto',
    lg: 'h-14 w-auto',
  }[size];

  const isLight = variant === 'light' || variant === 'mark-light';

  if (variant === 'mark' || variant === 'mark-light') {
    return (
      <img
        src={variant === 'mark-light' ? markWhiteImg : markColourImg}
        alt="Drevo"
        className={`${markSizeClass} object-contain shrink-0 select-none ${className}`}
      />
    );
  }

  const logoSrc = isLight ? logoWhiteImg : logoColourImg;

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <img
        src={logoSrc}
        alt={showTagline ? 'Drevo. Learn. Drive. Go.' : 'Drevo'}
        className={`${heightClass} w-auto object-contain select-none`}
      />
      {subtitle && (
        <span
          className={`text-[11px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${
            isLight
              ? 'bg-white/15 text-white border border-white/25'
              : 'bg-[#EBF0FF] text-[#0044FC]'
          }`}
        >
          {subtitle}
        </span>
      )}
    </div>
  );
};
