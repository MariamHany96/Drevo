import { AppText, Icon } from '@components/index';
import type { IconName } from '@core/types/components';
import { SHIFT_DEFINITIONS } from '@core/booking/shiftSchedule';
import type { ShiftId, TransmissionType } from '@core/types';
import { translate } from '@helpers/translate';

/** Two halves of one row: a student or a coach. */
export function AccountTypeChoice({ value, onChange }: { value: 'student' | 'coach'; onChange: (next: 'student' | 'coach') => void }) {
  const options = [{ id: 'student', text: translate('register.student'), icon: 'graduationCap' }, { id: 'coach', text: translate('register.coach'), icon: 'car' }] as const;
  return (
    <div className="space-y-2">
      <AppText text={translate('register.accountType')} size="label" weight="bold" color="ink" />
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const active = o.id === value, color = active ? 'cobalt' : 'inkSecondary';
          return (
            <button key={o.id} type="button" data-testid={`register-account-toggle-${o.id}`} aria-pressed={active} onClick={() => onChange(o.id)}
              className={`min-h-[46px] px-3 py-2 rounded-[14px] border flex items-center justify-center gap-2 transition-colors cursor-pointer yd-press ${active ? 'bg-selected border-cobalt' : 'bg-canvas border-border hover:bg-surface-muted'}`}>
              <Icon name={o.icon} color={color} />
              <AppText text={o.text} size="bodyLarge" weight="bold" color={color} lineHeight={22} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A wide card with a title, a line of explanation and a tick. */
export function ExperienceCard({ title, text, isChosen, onPress }: { title: string; text: string; isChosen: boolean; onPress: () => void }) {
  return (
    <button type="button" aria-pressed={isChosen} onClick={onPress} className={`w-full text-start px-4 py-3.5 rounded-tile border-2 min-h-[60px] flex items-center gap-3 transition-colors cursor-pointer yd-press ${isChosen ? 'bg-selected border-cobalt' : 'bg-white border-border hover:bg-canvas'}`}>
      <span className="flex-1 min-w-0 flex flex-col gap-0.5">
        <AppText text={title} size="bodyXLarge" weight="bold" color={isChosen ? 'cobalt' : 'ink'} />
        <AppText text={text} size="label" color={isChosen ? 'cobalt' : 'inkMuted'} opacity={isChosen ? 80 : undefined} />
      </span>
      {isChosen && <span className="w-6 h-6 rounded-medium bg-cobalt flex items-center justify-center shrink-0"><Icon name="check" strokeWidth={2.4} color="white" /></span>}
    </button>
  );
}

const GEARS: Array<{ id: TransmissionType; title: 'register.automatic' | 'register.manual'; icon: IconName }> = [{ id: 'automatic', title: 'register.automatic', icon: 'gauge' }, { id: 'manual', title: 'register.manual', icon: 'settings2' }];
/** Automatic or manual. The explanation differs for students and coaches. */
export function TransmissionChoice({ value, onChange, texts, testId }: { value: TransmissionType; onChange: (next: TransmissionType) => void; texts: { automatic: string; manual: string }; testId?: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      {GEARS.map((g) => {
        const active = g.id === value;
        return (
          <button key={g.id} type="button" data-testid={testId && `${testId}-${g.id}`} aria-pressed={active} onClick={() => onChange(g.id)}
            className={`w-full text-start px-4 py-4 rounded-[18px] border-2 min-h-[72px] flex items-center gap-3.5 transition-all cursor-pointer yd-press ${active ? 'bg-selected border-cobalt shadow-[0_6px_18px_-8px_rgba(0,68,252,0.35)]' : 'bg-unselected border-unselected-border hover:border-cobalt/50 hover:bg-white'}`}>
            <span className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 bg-white border ${active ? 'border-cobalt/25' : 'border-border'}`}><Icon name={g.icon} size="xlarge" color={active ? 'cobalt' : 'inkSecondary'} /></span>
            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <AppText text={translate(g.title)} size="subtitle" weight="extrabold" color={active ? 'cobalt' : 'ink'} />
              <AppText text={texts[g.id === 'manual' ? 'manual' : 'automatic']} lineHeight={17} color={active ? 'cobalt' : 'inkMuted'} opacity={active ? 85 : undefined} />
            </span>
            <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border ${active ? 'bg-cobalt border-cobalt' : 'bg-white border-border-strong'}`}>{active && <Icon name="check" size="small" strokeWidth={2.6} color="white" />}</span>
          </button>
        );
      })}
    </div>
  );
}

const SHIFT_ICON: Record<ShiftId, IconName> = { morning: 'sun', evening: 'sunset', night: 'moon' };
export function ShiftChoice({ chosen, onToggle, isRtl }: { chosen: ShiftId[]; onToggle: (shift: ShiftId) => void; isRtl: boolean }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {SHIFT_DEFINITIONS.map((s) => {
        const active = chosen.includes(s.id), color = active ? 'cobalt' : 'ink';
        return (
          <button key={s.id} type="button" aria-pressed={active} onClick={() => onToggle(s.id)} className={`min-h-[68px] p-3 rounded-tile border text-start flex flex-col justify-between transition-colors cursor-pointer yd-press ${active ? 'bg-selected border-cobalt' : 'bg-white border-border-strong hover:border-cobalt/50'}`}>
            <span className="w-full flex items-center justify-between gap-1"><AppText text={isRtl ? s.shortLabelAr : s.shortLabelEn} size="label" weight="bold" color={color} lineHeight={22} /><Icon name={SHIFT_ICON[s.id]} color={color} /></span>
            <span dir="ltr" className="font-mono tabular-nums"><AppText text={isRtl ? s.rangeAr : s.rangeEn} size="caption" weight="semibold" color={color} lineHeight={22} /></span>
          </button>
        );
      })}
    </div>
  );
}
