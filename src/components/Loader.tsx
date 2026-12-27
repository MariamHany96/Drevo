import type { LoaderProps } from '@core/types/components';
import { translate } from '@helpers/translate';
import { Icon } from './Icon';

export function Loader({ size = 'small', color, label }: LoaderProps) {
  return <span role="status" aria-label={label ?? translate('common.loading')} className="inline-flex animate-spin"><Icon name="refreshCw" size={{ small: 16, medium: 24, large: 28 }[size]} color={color} /></span>;
}
