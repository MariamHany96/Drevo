import { Icon } from '@components/index';
import type { IconName } from '@core/types/components';

const TILE = {
  filled: 'bg-cobalt text-white', blue: 'bg-blue text-white', red: 'bg-crimson text-white', amber: 'bg-amber-deep text-white',
  soft: 'bg-cobalt-soft text-cobalt', softRed: 'bg-crimson-soft text-crimson', softAmber: 'bg-amber-soft text-amber-deep',
};
const SIZE = { small: { box: 'w-8 h-8 rounded-inner', icon: 'medium' }, medium: { box: 'w-10 h-10 shrink-0 rounded-medium', icon: 'xlarge' }, large: { box: 'w-11 h-11 shrink-0 rounded-button', icon: 'xlarge' } } as const;

/** An icon on a coloured square. */
export function IconTile({ icon, tone, size, glow }: { icon: IconName; tone: keyof typeof TILE; size: keyof typeof SIZE; glow?: boolean }) {
  return <span className={`flex items-center justify-center ${SIZE[size].box} ${TILE[tone]} ${glow ? 'shadow-[0_6px_18px_rgba(0,68,252,0.20)]' : ''}`}><Icon name={icon} size={SIZE[size].icon} /></span>;
}
