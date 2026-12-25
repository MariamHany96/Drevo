import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
  tone?: 'default' | 'subtle' | 'blue' | 'emerald' | 'amber' | 'rose';
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3.5',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

const TONE_MAP = {
  default: 'bg-white border-[#E4E7EF]',
  subtle: 'bg-[#F0F2F7] border-[#E4E7EF]',
  blue: 'bg-[#EBF0FF] border-[#D6E0FF]',
  emerald: 'bg-[#E6F6EE] border-[#B6E4CC]',
  amber: 'bg-[#FFF4DC] border-[#FCE0A6]',
  rose: 'bg-[#FDECEA] border-[#F8C9C4]',
};

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  interactive = false,
  tone = 'default',
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={`rounded-[20px] border yd-card-subtle transition-all duration-150 ${TONE_MAP[tone]} ${
        PADDING_MAP[padding]
      } ${
        interactive ? 'hover:border-[#0044FC]/50 hover:shadow-md cursor-pointer dm-press' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
