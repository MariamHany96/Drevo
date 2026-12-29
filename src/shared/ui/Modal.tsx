import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { translate } from '@helpers/translate';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  footer?: React.ReactNode;
  testId?: string;
  isRtl?: boolean;
  children: React.ReactNode;
}

const WIDTH_CLASSES = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = 'lg',
  footer,
  testId,
  isRtl,
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!isOpen) return;
    const before = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); before?.focus?.(); };
  }, [isOpen]);
  if (!isOpen) return null;

  const resolvedRtl =
    isRtl ?? (typeof document !== 'undefined' && document.documentElement.lang === 'ar');

  // Drawn at the end of the page, so the bottom navigation can never cover its buttons.
  return createPortal(
    <div
      data-testid={testId}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      style={{ fontFamily: resolvedRtl ? "'Cairo', system-ui, sans-serif" : "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif" }}
      dir={resolvedRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/60 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`relative outline-none w-full ${WIDTH_CLASSES[maxWidth]} bg-white border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] p-4 sm:p-6 yd-card-shadow text-[#0A1230] max-h-[92vh] flex flex-col overflow-hidden dm-sheet-in`}
      >
        {/* Mobile sheet drag handle */}
        <div className="w-10 h-1 rounded-full bg-[#C9CEDB] mx-auto mb-3.5 sm:hidden shrink-0" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#E4E7EF] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="w-10 h-10 rounded-[14px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-center justify-center text-[#0044FC] shrink-0">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-base font-extrabold text-[#0A1230] truncate tracking-tight">
                {title}
              </h3>
              {subtitle && (
                <p className="text-xs text-[#5F6582] mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={translate('common.closeWindow')}
            className="w-9 h-9 rounded-full bg-[#F0F2F7] hover:bg-[#E4E7EF] text-[#5F6582] hover:text-[#0A1230] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto no-scrollbar py-4 space-y-4">
          {children}
        </div>

        {/* Optional Footer */}
        {footer && (
          <div className="pt-3.5 border-t border-[#E4E7EF] shrink-0">{footer}</div>
        )}
      </div>
    </div>,
    document.body
  );
};
