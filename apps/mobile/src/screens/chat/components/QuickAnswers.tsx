import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Chip } from '../../../components';
import type { BookingChat } from '../../../core/client/useBookingChat';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';
import { useDirection } from '../../../hooks/useDirection';

/** Answers sent with one press. */
export function QuickAnswers({ answers }: { answers: BookingChat['quickAnswers'] }) {
  const { row } = useDirection();
  return (
    <View style={styles.bar}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[row, styles.answers]}>
        <AppText text={translate('chat.quick')} size="micro" weight="bold" color="inkMuted" direction="content" />
        {answers.map((answer) => <Chip key={answer.text} look="suggestion" size="small" text={answer.text} onPress={answer.send} />)}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { paddingHorizontal: 12, backgroundColor: colors.canvas, borderTopWidth: 1, borderTopColor: colors.border },
  answers: { alignItems: 'center', gap: 6, paddingVertical: 6 },
});
