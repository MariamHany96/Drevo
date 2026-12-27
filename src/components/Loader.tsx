import type { LoaderProps } from '@core/types/components';
import { translate } from '@helpers/translate';
import { Icon } from './Icon';

export function Loader({ size = 'small', color, label }: LoaderProps) {
  return <span role="status" aria-label={label ?? translate('common.loading')} className="inline-flex animate-spin"><Icon name="refreshCw" size={size === 'large' ? 28 : 'medium'} color={color} /></span>;
}
