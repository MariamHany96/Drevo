import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  className = '',
}) => (
  <div
    className={`p-6 sm:p-8 rounded-2xl bg-[#F0F2F7]/70 border border-dashed border-[#C9CEDB] text-center space-y-2.5 ${className}`}
  >
    <div className="w-11 h-11 mx-auto rounded-2xl bg-white border border-[#E4E7EF] flex items-center justify-center text-[#5F6582] shadow-2xs">
      {icon}
    </div>
    <h4 className="text-sm font-extrabold text-[#0A1230]">{title}</h4>
    {description && (
      <p className="text-xs text-[#5F6582] max-w-sm mx-auto leading-relaxed">{description}</p>
    )}
    {actionLabel && onAction && (
      <div className="pt-1">
        <Button size="sm" variant="outline" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);

export const ErrorBanner: React.FC<{ message: string; className?: string }> = ({
  message,
  className = '',
}) => (
  <div
    role="alert"
    className={`p-3 rounded-xl bg-[#FDECEA] border border-[#F8C9C4] text-[#B42318] text-xs font-semibold flex items-start gap-2 ${className}`}
  >
    <AlertCircle className="w-4 h-4 text-[#B42318] shrink-0 mt-0.5" />
    <span>{message}</span>
  </div>
);

export const SkeletonBlock: React.FC<{ className?: string }> = ({ className = 'h-16 w-full' }) => (
  <div
    aria-hidden="true"
    className={`rounded-2xl bg-[#E4E7EF]/70 animate-pulse ${className}`}
  />
);

export const SkeletonList: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-2.5" aria-busy="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className="p-4 rounded-2xl bg-white border border-[#E4E7EF] flex items-center gap-3"
      >
        <div className="w-11 h-11 rounded-2xl bg-[#E4E7EF] animate-pulse shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 w-2/5 rounded-lg bg-[#E4E7EF] animate-pulse" />
          <div className="h-3 w-3/4 rounded-lg bg-[#F0F2F7] animate-pulse" />
        </div>
        <div className="h-8 w-20 rounded-xl bg-[#F0F2F7] animate-pulse shrink-0" />
      </div>
    ))}
  </div>
);
