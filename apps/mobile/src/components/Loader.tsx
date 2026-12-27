import { ActivityIndicator } from 'react-native';
import type { LoaderProps } from '../core/types/components';
import { colors } from '../core/utils/designTokens';
import { translate } from '../helpers/translate';

export const Loader = ({ size = 'small', color = 'cobalt', label }: LoaderProps) => <ActivityIndicator size={size === 'large' ? 'large' : 'small'} color={colors[color]} accessibilityLabel={label ?? translate('common.loading')} />;
