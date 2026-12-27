import { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, BottomSheet, Button, Icon } from '../../../components';
import { SUPPORT_PHONE } from '../../../core/config';
import { HELP_QUESTIONS } from '../../../core/data/profileHelp';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';
import { openExternalUrl } from '../../../services/nativeBridge';

function Question({ question, answer, isOpen, onPress }: { question: string; answer: string; isOpen: boolean; onPress: () => void }) {
  const { row } = useDirection();
  return (
    <View style={styles.card}>
      <TouchableOpacity accessibilityRole="button" accessibilityState={{ expanded: isOpen }} activeOpacity={0.8} onPress={onPress} style={[row, styles.question]}>
        <View style={{ flex: 1 }}><AppText text={question} weight="bold" color="ink" /></View>
        <Icon name={isOpen ? 'chevronDown' : 'chevronForward'} color="inkMuted" />
      </TouchableOpacity>
      {isOpen ? <View style={styles.answer}><AppText text={answer} size="caption" weight="regular" color="inkMuted" lineHeight={17} /></View> : null}
    </View>
  );
}

export function HelpWindow({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [openQuestion, setOpenQuestion] = useState(0);
  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={translate('profile.helpTitle')} subtitle={translate('profile.helpSubtitle')}>
      {SUPPORT_PHONE ? <Button look="raised" text={`${translate('profile.callSupport')} ${SUPPORT_PHONE}`} startIcon="phone" onPress={() => void openExternalUrl(`tel:${SUPPORT_PHONE}`)} /> : null}
      <View style={{ gap: 8 }}>
        {HELP_QUESTIONS.map((q, i) => <Question key={q.question} question={translate(q.question)} answer={translate(q.answer)} isOpen={openQuestion === i} onPress={() => setOpenQuestion(openQuestion === i ? -1 : i)} />)}
      </View>
    </BottomSheet>
  );
}
const styles = StyleSheet.create({
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.white, overflow: 'hidden' },
  question: { paddingHorizontal: 14, paddingVertical: 12, alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  answer: { borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.canvas, paddingHorizontal: 14, paddingTop: 8, paddingBottom: 12 },
});
