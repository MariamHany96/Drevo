import { AppText, Avatar, Icon } from '@components/index';
import type { ProfileSummary } from '@core/client/profileSummary';

/** The student's name, number and progress. Opens the window to change them. */
export function ProfileCard({ summary, onPress }: { summary: ProfileSummary; onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className="w-full text-start bg-white border border-border rounded-card p-4 flex items-center gap-3.5 hover:bg-surface-hover transition-colors cursor-pointer yd-press yd-card-shadow">
      <span className="w-[60px] h-[60px] rounded-full bg-cobalt flex items-center justify-center shrink-0 overflow-hidden"><Avatar name={summary.avatarName} size="lg" verified={summary.isVerified} /></span>
      <span className="min-w-0 flex-1 flex flex-col gap-0.5">
        <AppText text={summary.name} size="titleMedium" weight="extrabold" color="ink" numberOfLines={1} headingLevel={2} />
        <AppText text={summary.phone} size="label" weight="regular" color="inkMuted" lineHeight={22} direction="ltr" mono />
        <AppText text={<>{summary.details}<span className="font-mono tabular-nums text-cobalt">{summary.hours}</span></>} weight="semibold" color="inkMuted" lineHeight={22} numberOfLines={1} />
      </span>
      <span className="w-9 h-9 rounded-medium bg-cobalt-soft flex items-center justify-center shrink-0"><Icon name="edit3" color="cobalt" /></span>
    </button>
  );
}
