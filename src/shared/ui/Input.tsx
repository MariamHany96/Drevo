import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  prefixIcon?: React.ReactNode;
  forceLtr?: boolean;
}

export const TextInput: React.FC<InputProps> = ({
  label,
  error,
  hint,
  prefixIcon,
  forceLtr = false,
  className = '',
  id,
  ...props
}) => {
  const inputId = id || (label ? `input-${label.toLowerCase().replace(/[^a-z0-9]/g, '-')}` : undefined);

  return (
    <div className="space-y-1.5 w-full">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-bold text-[#0A1230]">
          {label}
        </label>
      )}
      <div className="relative">
        {prefixIcon && (
          <div className="absolute start-3.5 top-1/2 -translate-y-1/2 text-[#5F6582] pointer-events-none flex items-center">
            {prefixIcon}
          </div>
        )}
        <input
          id={inputId}
          dir={forceLtr ? 'ltr' : undefined}
          className={`w-full min-h-[52px] ${
            prefixIcon ? 'ps-11 pe-4' : 'px-4'
          } py-2.5 rounded-[14px] bg-white border text-[15px] font-medium text-[#0A1230] placeholder:text-[#5F6582]/75 transition-all focus:outline-none ${
            error
              ? 'border-[#B42318] focus:border-[#B42318] bg-[#FDECEA]/40'
              : 'border-[#C9CEDB] hover:border-[#5F6582] focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]'
          } ${forceLtr ? 'text-start font-mono' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs font-semibold text-[#B42318]">{error}</p>}
      {!error && hint && <p className="text-[11px] text-[#5F6582]">{hint}</p>}
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
}

export const SelectInput: React.FC<SelectProps> = ({
  label,
  error,
  className = '',
  children,
  ...props
}) => (
  <div className="space-y-1.5 w-full">
    {label && <label className="block text-xs font-bold text-[#0A1230]">{label}</label>}
    <select
      className={`w-full min-h-[52px] px-4 py-2.5 rounded-[14px] bg-white border text-[15px] font-medium text-[#0A1230] transition-all focus:outline-none ${
        error
          ? 'border-[#B42318] focus:border-[#B42318]'
          : 'border-[#C9CEDB] hover:border-[#5F6582] focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
    {error && <p className="text-xs font-semibold text-[#B42318]">{error}</p>}
  </div>
);
