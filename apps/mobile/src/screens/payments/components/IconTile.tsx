import { View } from 'react-native';
import { Icon } from '../../../components';
import type { IconName } from '../../../core/types/components';
import { colors, type ColorName } from '../../../core/utils/designTokens';
import { DREVO_SHADOWS } from '../../../theme/drevoTheme';

const TILE: Record<'filled' | 'blue' | 'red' | 'amber' | 'soft' | 'softRed' | 'softAmber', { box: ColorName; icon: ColorName }> = {
  filled: { box: 'cobalt', icon: 'white' }, blue: { box: 'blue', icon: 'white' }, red: { box: 'crimson', icon: 'white' }, amber: { box: 'amberIcon', icon: 'white' },
  soft: { box: 'cobaltSoft', icon: 'cobalt' }, softRed: { box: 'crimsonSoft', icon: 'crimson' }, softAmber: { box: 'amberSoft', icon: 'amberIcon' },
};
const SIZE = { small: { side: 32, radius: 10, icon: 'medium' }, medium: { side: 40, radius: 12, icon: 'large' }, large: { side: 44, radius: 14, icon: 'xlarge' } } as const;

/** An icon on a coloured square. */
export function IconTile({ icon, tone, size, glow }: { icon: IconName; tone: keyof typeof TILE; size: keyof typeof SIZE; glow?: boolean }) {
  const s = SIZE[size], t = TILE[tone];
  return <View style={[{ width: s.side, height: s.side, borderRadius: s.radius, backgroundColor: colors[t.box], alignItems: 'center', justifyContent: 'center' }, glow && DREVO_SHADOWS.button]}><Icon name={icon} size={s.icon} color={t.icon} /></View>;
}
