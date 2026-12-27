import { StyleSheet, View } from 'react-native';
import { AppText, BottomSheet, Button } from '../../../components';
import { GUIDE_STEPS } from '../../../core/data/profileHelp';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

export function GuideWindow({ isOpen, onClose, onReplay }: { isOpen: boolean; onClose: () => void; onReplay: () => void }) {
  const { row } = useDirection();
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={translate('profile.guideTitle')} subtitle={translate('profile.guideSubtitle')}>
      <View style={{ gap: 10 }}>
        {GUIDE_STEPS.map((s) => (
          <View key={s.number} style={[row, styles.step]}>
            <AppText text={s.number} weight="extrabold" color="cobalt" direction="content" mono />
            <View style={{ flex: 1, gap: 2 }}>
              <AppText text={translate(s.title)} weight="extrabold" color="ink" />
              <AppText text={translate(s.text)} size="caption" weight="regular" color="inkMuted" lineHeight={16} />
            </View>
          </View>
        ))}
        <Button look="raised" size="large" fullWidth text={translate('profile.replay')} onPress={onReplay} />
      </View>
    </BottomSheet>
  );
}
const styles = StyleSheet.create({ step: { padding: 12, borderRadius: 12, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.border, gap: 12, alignItems: 'flex-start' } });
