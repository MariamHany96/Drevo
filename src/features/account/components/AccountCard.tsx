import { AppText, Icon } from '@components/index';
import type { IconName } from '@core/types/components';

const LOOK = {
  light: { box: 'bg-white border border-border hover:bg-canvas yd-card-subtle transition-all', tile: 'bg-surface-muted', icon: 'inkMuted', title: 'ink' },
  dark: { box: 'bg-ink hover:bg-ink-hover transition-colors', tile: 'bg-cobalt', icon: 'white', title: 'white' },
} as const;
interface AccountCardProps { icon: IconName; title: string; text: string; onPress: () => void; look?: keyof typeof LOOK; /** A yellow label at the end. */ badge?: string; testId: string }

/** A wide card that starts something: a new account, or the demo for centres. */
export function AccountCard({ icon, title, text, onPress, look = 'light', badge, testId }: AccountCardProps) {
  const s = LOOK[look];
  return (
    <button type="button" data-testid={testId} onClick={onPress} className={`w-full p-3.5 rounded-card text-start flex items-center justify-between gap-3 cursor-pointer yd-press ${s.box}`}>
      <span className="flex items-center gap-3 min-w-0">
        <span className={`w-10 h-10 rounded-button flex items-center justify-center shrink-0 ${s.tile}`}><Icon name={icon} color={s.icon} /></span>
        <span className="min-w-0">
          <AppText text={title} weight="extrabold" color={s.title} />
          {look === 'dark' ? <AppText text={text} size="caption" weight="regular" color="white" opacity={75} lineHeight={22} numberOfLines={1} /> : <AppText text={text} size="caption" weight="regular" color="inkMuted" lineHeight={22} numberOfLines={1} />}
        </span>
      </span>
      {badge && <span className="px-2.5 py-1 rounded-badge bg-amber-vivid shrink-0"><AppText text={badge} size="micro" weight="extrabold" color="ink" lineHeight={22} /></span>}
    </button>
  );
}
