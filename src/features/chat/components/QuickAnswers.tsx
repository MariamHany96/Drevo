import type { BookingChat } from '@core/client/useBookingChat';
import { AppText, Chip } from '@components/index';
import { translate } from '@helpers/translate';

/** Answers sent with one press. */
export function QuickAnswers({ answers }: { answers: BookingChat['quickAnswers'] }) {
  return (
    <div className="px-3 bg-canvas border-t border-border shrink-0">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span className="shrink-0"><AppText text={translate('chat.quick')} size="micro" weight="bold" color="inkMuted" lineHeight={22} /></span>
        {answers.map((answer) => <Chip key={answer.text} look="suggestion" size="small" text={answer.text} onPress={answer.send} />)}
      </div>
    </div>
  );
}
