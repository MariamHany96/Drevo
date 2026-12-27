import { useEffect, useState } from 'react';
import type { EmptyStateProps, ErrorStateProps, ErrorTextProps, SkeletonProps, ToastProps } from '@core/types/components';
import { useGlobalLoading } from '@core/client/useGlobalLoading';
import { translate } from '@helpers/translate';
import { EmptyState as EmptyBox, SkeletonBlock, SkeletonList } from '@shared/ui';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { Loader } from './Loader';

/** `rows` for a list, `height` for one block. */
export function Skeleton({ rows, height }: SkeletonProps) {
  return height ? <div style={{ height }}><SkeletonBlock className="h-full w-full" /></div> : <SkeletonList rows={rows} />;
}
export function EmptyState({ icon, title, description, actionText, onAction, look }: EmptyStateProps) {
  if (look === 'page') return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-12 px-4">
      <span className="w-[72px] h-[72px] rounded-card-lg bg-cobalt-soft flex items-center justify-center"><Icon name={icon} size={32} strokeWidth={1.8} color="cobalt" /></span>
      <div className="space-y-1 max-w-xs">
        <AppText text={title} size="titleMedium" weight="extrabold" color="ink" lineHeight={22} headingLevel={2} />
        {description && <AppText text={description} size="bodyLarge" weight="regular" color="inkMuted" lineHeight={22.75} />}
      </div>
      {actionText && onAction && <Button text={actionText} size="small" variant="outline" onPress={onAction} />}
    </div>
  );
  return <EmptyBox icon={<Icon name={icon} size="xlarge" />} title={title} description={description} actionLabel={actionText} onAction={onAction} />;
}
/** What went wrong, and what the person can do about it. */
export function ErrorState({ message, onRetry, children, look, textSize = 'body', testId }: ErrorStateProps) {
  if (look === 'banner') return (
    <div role="alert" data-testid={testId} className="p-3 rounded-medium bg-crimson-soft border border-crimson-border-light flex items-start gap-2">
      <span className="mt-0.5 shrink-0"><Icon name="alertCircle" color="crimson" /></span>
      <AppText text={message} weight="semibold" color="crimson" />
    </div>
  );
  if (look) return (
    <div role="alert" data-testid={testId} className={`rounded-[14px] bg-crimson-soft border border-crimson-border-warm flex items-center gap-2 ${look === 'centred' ? 'p-3 justify-center' : 'p-3.5'}`}>
      {look === 'line' && <Icon name="alertCircle" color="crimson" />}
      <AppText text={message} size={textSize} weight="semibold" color="crimson" align={look === 'centred' ? 'center' : undefined} lineHeight={textSize === 'body' ? 16 : 22} />
    </div>
  );
  return (
    <div role="alert" data-testid={testId} className="p-3.5 rounded-tile bg-crimson-soft border border-crimson-border-warm space-y-2">
      <div className="flex items-start gap-2">
        <span className="mt-0.5"><Icon name="alertCircle" color="crimson" /></span>
        <AppText text={message} weight="semibold" color="crimson" lineHeight={16.5} />
      </div>
      {onRetry && <Button text={translate('common.retry')} variant="dangerOutline" size="xsmall" fullWidth onPress={onRetry} />}
      {children}
    </div>
  );
}
export const ErrorText = ({ text, size = 'label', weight = 'semibold' }: ErrorTextProps) => <div role="alert"><AppText text={text} size={size} weight={weight} color="crimson" /></div>;
export function Toast({ text }: ToastProps) {
  return (
    <div aria-live="polite" className="fixed inset-x-4 top-4 z-[60] flex justify-center pointer-events-none">
      {text && <div className="yd-toast max-w-md w-full bg-white border border-cobalt-border rounded-[18px] px-4 py-3 flex items-center gap-2.5 yd-card-shadow"><Icon name="checkCircle2" size="large" color="cobalt" /><AppText text={text} weight="bold" color="ink" numberOfLines={2} lineHeight={17} /></div>}
    </div>
  );
}

const SHOW_AFTER_MS = 300;
/** Sits once at the root. It covers the page while a counted request runs, so nothing is pressed twice. Quick answers never show it. */
export function GlobalLoader() {
  const loading = useGlobalLoading();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!loading) { setVisible(false); return; }
    const timer = setTimeout(() => setVisible(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, [loading]);
  if (!loading) return null;
  return (
    <div data-testid="global-loader" className={`fixed inset-0 z-[70] flex items-center justify-center ${visible ? 'bg-ink/60' : ''}`}>
      {visible && <div className="w-16 h-16 rounded-tile bg-white flex items-center justify-center yd-card-shadow"><Loader size="large" color="cobalt" /></div>}
    </div>
  );
}
