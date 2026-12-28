import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { EmptyStateProps, ErrorStateProps, ErrorTextProps, SkeletonProps, SuccessStripProps, ToastProps } from '../core/types/components';
import { useGlobalLoading } from '../core/client/useGlobalLoading';
import { colors } from '../core/utils/designTokens';
import { translate } from '../helpers/translate';
import { useDirection } from '../hooks/useDirection';
import { DREVO_SHADOWS } from '../theme/drevoTheme';
import { AppText } from './AppText';
import { Button } from './Button';
import { getTopSafeOffset } from './CobaltWaveHeader';
import { Icon } from './Icon';
import { Loader } from './Loader';

/** `rows` for a list, `height` for one block. */
export function Skeleton({ rows = 3, height }: SkeletonProps) {
  const block = (h: number, key?: number) => <View key={key} style={{ height: h, borderRadius: 16, backgroundColor: colors.border, opacity: 0.7 }} />;
  return <View accessibilityLabel={translate('common.loading')} accessibilityState={{ busy: true }} style={{ gap: 10 }}>{height ? block(height) : Array.from({ length: rows }, (_, i) => block(76, i))}</View>;
}
export function EmptyState({ icon, title, description, actionText, onAction, look }: EmptyStateProps) {
  if (look === 'page') return (
    <View style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
      <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: colors.cobaltSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size="huge" color="cobalt" /></View>
      <AppText text={title} size="bodyXLarge" weight="extrabold" color="ink" />
      {description ? <View style={{ paddingHorizontal: 16 }}><AppText text={description} weight="regular" color="inkMuted" lineHeight={18} /></View> : null}
      {actionText && onAction ? <Button text={actionText} size="small" variant="outline" onPress={onAction} /> : null}
    </View>
  );
  if (look === 'plain') return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 8 }}>
      <Icon name={icon} size={38} color="borderStrong" />
      <AppText text={title} size="label" weight="bold" color="ink" align="center" />
      {description ? <AppText text={description} size="caption" weight="regular" color="inkMuted" align="center" lineHeight={17} /> : null}
    </View>
  );
  const isFramed = look === 'framed';
  return (
    <View style={[styles.empty, isFramed && styles.framed]}>
      <View style={[styles.emptyIcon, isFramed && styles.framedIcon]}><Icon name={icon} size="xlarge" color="inkMuted" /></View>
      <AppText text={title} size="bodyLarge" weight="extrabold" color="ink" align="center" />
      {description ? <AppText text={description} weight={isFramed ? 'regular' : undefined} color="inkMuted" align={isFramed ? 'start' : 'center'} lineHeight={18} /> : null}
      {actionText && onAction ? <Button text={actionText} size="small" variant="outline" onPress={onAction} /> : null}
    </View>
  );
}
/** What went wrong, and what the person can do about it. */
export function ErrorState({ message, onRetry, children, look, hideIcon, testId }: ErrorStateProps) {
  const { row } = useDirection();
  if (look === 'banner') return (
    <View testID={testId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={[row, styles.error, { borderRadius: 12, padding: 10, borderColor: colors.crimsonBorder, alignItems: 'center' }]}>
      <Icon name="alertCircle" color="crimson" />
      <View style={{ flex: 1 }}><AppText text={message} weight="semibold" color="crimson" /></View>
    </View>
  );
  if (look === 'compact') return (
    <View testID={testId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.crimsonSoft, borderWidth: 1, borderColor: colors.crimsonBorder }}><AppText text={message} size="caption" color="crimson" /></View>
  );
  if (look === 'payment') return (
    <View testID={testId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={[row, styles.error, { borderColor: colors.crimsonBorder, alignItems: 'center' }]}>
      {hideIcon ? null : <Icon name="alertCircle" color="crimson" />}
      <View style={{ flex: 1 }}><AppText text={message} size="label" weight="semibold" color="crimson" /></View>
    </View>
  );
  if (look) return (
    <View testID={testId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={[row, styles.error, { borderRadius: 14, alignItems: 'center' }, look === 'centred' && { padding: 12 }]}>
      {look === 'line' ? <Icon name="alertCircle" color="crimson" /> : null}
      <View style={{ flex: 1 }}><AppText text={message} weight="semibold" color="crimson" align={look === 'centred' ? 'center' : 'start'} /></View>
    </View>
  );
  return (
    <View testID={testId} accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>
      <View style={[row, { alignItems: 'flex-start', gap: 8 }]}>
        <View style={{ marginTop: 2 }}><Icon name="alertCircle" color="crimson" /></View>
        <View style={{ flex: 1 }}><AppText text={message} weight="semibold" color="crimson" lineHeight={17} /></View>
      </View>
      {onRetry ? <Button text={translate('common.retry')} variant="dangerOutline" size="small" fullWidth onPress={onRetry} /> : null}
      {children}
    </View>
  );
}
export const ErrorText = ({ text, size = 'label', weight = 'semibold' }: ErrorTextProps) => <View accessibilityRole="alert" accessibilityLiveRegion="polite"><AppText text={text} size={size} weight={weight} color="crimson" /></View>;
export function SuccessStrip({ text, testId }: SuccessStripProps) {
  const { row } = useDirection();
  return <View testID={testId} accessibilityLiveRegion="polite" style={[row, styles.strip]}><Icon name="sparkles" size="small" color="emeraldBright" /><AppText text={text} size="caption" weight="bold" color="emerald" direction="content" /></View>;
}
export function Toast({ text }: ToastProps) {
  const { row } = useDirection();
  if (!text) return null;
  return (
    <View pointerEvents="none" accessibilityLiveRegion="polite" style={[styles.toastPlace, { top: getTopSafeOffset() + 8 }]}>
      <View style={[styles.toast, row]}><Icon name="checkCircle2" size="large" color="cobalt" /><View style={{ flex: 1 }}><AppText text={text} weight="bold" color="ink" numberOfLines={2} lineHeight={17} /></View></View>
    </View>
  );
}

const SHOW_AFTER_MS = 300;
/** Sits once at the root. It covers the screen while a counted request runs, so nothing is pressed twice. Quick answers never show it. */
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
    <View accessibilityViewIsModal style={[StyleSheet.absoluteFill, styles.cover, visible && { backgroundColor: 'rgba(10, 18, 48, 0.56)' }]}>
      {visible ? <View style={styles.loaderCard}><Loader size="large" /></View> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  empty: { padding: 24, borderRadius: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: colors.surfaceMuted, alignItems: 'center', gap: 10 },
  emptyIcon: { width: 44, height: 44, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  framed: { borderStyle: 'solid', borderColor: colors.border, backgroundColor: colors.canvas, gap: 8 },
  framedIcon: { borderRadius: 14, borderWidth: 0, backgroundColor: colors.surfaceMuted },
  error: { padding: 14, borderRadius: 16, backgroundColor: colors.crimsonSoft, borderWidth: 1, borderColor: colors.crimsonBorderWarm, gap: 8 },
  strip: { paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.emeraldSoftAlt, borderBottomWidth: 1, borderBottomColor: colors.emeraldBorder, alignItems: 'center', justifyContent: 'center', gap: 6 },
  toastPlace: { position: 'absolute', left: 16, right: 16, zIndex: 999, alignItems: 'center' },
  toast: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.cobaltBorder, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', gap: 10, width: '100%', maxWidth: 420, ...DREVO_SHADOWS.card },
  cover: { zIndex: 1000, elevation: 1000, alignItems: 'center', justifyContent: 'center' },
  loaderCard: { width: 64, height: 64, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
});
