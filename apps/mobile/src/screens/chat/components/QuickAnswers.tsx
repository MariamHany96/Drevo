import { StyleSheet, View } from 'react-native';
import { AppText, Chip, SideScroll } from '../../../components';
import type { BookingChat } from '../../../core/client/useBookingChat';
import { colors } from '../../../core/utils/designTokens';
import { translate } from '../../../helpers/translate';

/** Answers sent with one press. */
export function QuickAnswers({ answers }: { answers: BookingChat['quickAnswers'] }) {
  return (
    <View style={styles.bar}>
      <SideScroll>
        <AppText text={translate('chat.quick')} size="micro" weight="bold" color="inkMuted" direction="content" />
        {answers.map((answer) => <Chip key={answer.text} look="suggestion" size="small" text={answer.text} onPress={answer.send} />)}
      </SideScroll>
    </View>
  );
}
const styles = StyleSheet.create({
  bar: { paddingHorizontal: 12, backgroundColor: colors.canvas, borderTopWidth: 1, borderTopColor: colors.border },
});
