import React, { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  verified?: boolean;
  ring?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-8 h-8 text-xs rounded-full',
  sm: 'w-10 h-10 text-xs rounded-2xl',
  md: 'w-12 h-12 text-sm rounded-2xl',
  lg: 'w-14 h-14 text-base rounded-2xl',
  xl: 'w-16 h-16 sm:w-20 sm:h-20 text-xl rounded-3xl',
};

const PALETTES = [
  'from-[#0044FC] to-[#0030B8]',
  'from-[#0B8A4E] to-[#086E3E]',
  'from-[#0A1230] to-[#1E3378]',
  'from-[#1E40AF] to-[#0044FC]',
];

function getInitials(name: string): string {
  const parts = (name || 'DR').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
  }
  return (parts[0] || 'DR').slice(0, 2).toUpperCase();
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  name,
  size = 'md',
  verified = false,
  ring = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const paletteIdx = (name || '').length % PALETTES.length;
  const showFallback = !src || imgFailed;

  return (
    <div className={`relative shrink-0 inline-flex ${className}`}>
      {showFallback ? (
        <div
          aria-label={name}
          className={`${SIZE_CLASSES[size]} bg-gradient-to-br ${
            PALETTES[paletteIdx]
          } text-white font-extrabold flex items-center justify-center select-none shadow-2xs ${
            ring ? 'ring-2 ring-[#0044FC] ring-offset-1' : 'border border-[#E4E7EF]'
          }`}
        >
          {getInitials(name)}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`${SIZE_CLASSES[size]} object-cover bg-[#F0F2F7] ${
            ring ? 'ring-2 ring-[#0044FC] ring-offset-1' : 'border border-[#E4E7EF]'
          }`}
        />
      )}
      {verified && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 -end-1 w-4 h-4 rounded-full bg-[#0B8A4E] border-2 border-white flex items-center justify-center text-[9px] text-white font-black shadow-2xs"
        >
          ✓
        </span>
      )}
    </div>
  );
};
