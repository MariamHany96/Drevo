import React from 'react';
import { RefreshCw } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'danger'
  | 'emerald'
  | 'dark';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0044FC] hover:bg-[#0030B8] text-white border border-[#0044FC] shadow-[0_8px_20px_-6px_rgba(0,68,252,0.4)] disabled:bg-[#E4E7EF] disabled:border-[#E4E7EF] disabled:text-[#5F6582] disabled:shadow-none',
  dark:
    'bg-[#0A1230] hover:bg-[#17214A] text-white border border-[#0A1230] shadow-xs disabled:bg-[#E4E7EF] disabled:border-[#E4E7EF] disabled:text-[#5F6582]',
  secondary:
    'bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#0A1230] border border-[#E4E7EF] disabled:opacity-50',
  outline:
    'bg-white hover:bg-[#F6F7FA] text-[#0A1230] border border-[#E4E7EF] hover:border-[#C9CEDB] shadow-2xs disabled:opacity-50',
  ghost:
    'bg-transparent hover:bg-[#F0F2F7] text-[#3D4466] hover:text-[#0A1230] border border-transparent disabled:opacity-50',
  danger:
    'bg-[#B42318] hover:bg-[#912018] text-white border border-[#B42318] shadow-xs disabled:opacity-50',
  emerald:
    'bg-[#0B8A4E] hover:bg-[#086E3E] text-white border border-[#0B8A4E] shadow-xs disabled:bg-[#E4E7EF] disabled:border-[#E4E7EF] disabled:text-[#5F6582]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'min-h-[38px] px-3.5 py-2 text-xs rounded-[12px] gap-1.5 leading-snug',
  sm: 'min-h-[42px] px-4 py-2 text-xs rounded-[14px] gap-1.5 leading-snug',
  md: 'min-h-[48px] px-5 py-2.5 text-sm rounded-[14px] gap-2 leading-snug',
  lg: 'min-h-[52px] px-6 py-3 text-[15px] sm:text-[16px] rounded-[14px] gap-2 leading-snug',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  children,
  className = '',
  disabled,
  type = 'button',
  ...props
}) => {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-bold text-center leading-snug break-words max-w-full box-border transition-all duration-150 dm-press cursor-pointer disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant]
      } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : leftIcon}
      <span className="min-w-0 break-words">{children}</span>
      {!loading && rightIcon}
    </button>
  );
};
