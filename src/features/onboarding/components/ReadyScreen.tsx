import { AppText, Button, ErrorState, Icon, ScreenContainer } from '@components/index';

interface ReadyScreenProps { title: string; text: string; actionText: string; onAction: () => void; isBusy?: boolean; error?: string | null; testId: string; actionTestId: string }

/** The end of a registration. */
export function ReadyScreen({ title, text, actionText, onAction, isBusy, error, testId, actionTestId }: ReadyScreenProps) {
  return (
    <div className="max-w-lg mx-auto w-full">
      <ScreenContainer background="white" entrance="fade" testId={testId}>
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-8">
          <span className="yd-pop w-24 h-24 rounded-full bg-emerald-soft flex items-center justify-center"><Icon name="check" size={48} strokeWidth={2.4} color="emerald" /></span>
          <AppText text={title} size="heading" weight="extrabold" color="ink" headingLevel={1} />
          <div className="max-w-xs"><AppText text={text} size="subtitle" lineHeight={24} color="inkSecondary" /></div>
        </div>
        <div className="px-6 pb-[max(2rem,env(safe-area-inset-bottom))] flex flex-col gap-3 shrink-0">
          {error && <ErrorState look="line" message={error} />}
          <Button size="large" textSize="subtitle" glow fullWidth disabledOpacity={55} text={actionText} disabled={isBusy} testId={actionTestId} onPress={onAction} />
        </div>
      </ScreenContainer>
    </div>
  );
}
