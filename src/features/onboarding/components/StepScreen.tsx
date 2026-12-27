import type { ReactNode } from 'react';
import { AppText, Button, IconButton, ScreenContainer } from '@components/index';
import { translate } from '@helpers/translate';
import { LanguageButton } from './LanguageButton';

interface StepScreenProps {
  title: string;
  text: string;
  onBack: () => void;
  withLanguage?: boolean;
  children: ReactNode;
  actionText: string;
  onAction: () => void;
  isBusy?: boolean;
  testId: string;
  actionTestId: string;
}

/** A white registration step: the way back on top, the form in the middle, and one button that stays at the bottom. */
export function StepScreen({ title, text, onBack, withLanguage, children, actionText, onAction, isBusy, testId, actionTestId }: StepScreenProps) {
  return (
    <ScreenContainer background="white" fitWindow testId={testId}>
      <header className="sticky top-0 z-20 bg-white px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-3 flex items-center justify-between gap-3 max-w-lg mx-auto w-full shrink-0">
        <IconButton icon="arrowBack" iconSize={22} variant="outline" accessibilityLabel={translate('common.back')} onPress={onBack} />
        {withLanguage && <LanguageButton onWhite />}
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-1 pb-6 space-y-5 max-w-lg mx-auto w-full">
        <div className="space-y-1.5">
          <AppText text={title} size="heading" weight="extrabold" color="ink" headingLevel={1} />
          <AppText text={text} size="bodyXLarge" color="inkSecondary" />
        </div>
        {children}
      </div>
      <footer className="px-5 pt-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] bg-white border-t border-border max-w-lg mx-auto w-full shrink-0">
        <Button size="large" textSize="subtitle" glow fullWidth disabledOpacity={55} text={actionText} disabled={isBusy} testId={actionTestId} onPress={onAction} />
      </footer>
    </ScreenContainer>
  );
}

/** A heading inside a step, with its choices below. `note` is on the other side. */
export function StepSection({ title, note, gap = 8, children }: { title: string; note?: string; gap?: number; children: ReactNode }) {
  return (
    <div className="flex flex-col" style={{ gap }}>
      <div className="flex items-center justify-between">
        <AppText text={title} size="bodyLarge" weight="bold" color="ink" />
        {note && <AppText text={note} size="caption" weight="bold" color="cobalt" lineHeight={22} tracking="wide" />}
      </div>
      {children}
    </div>
  );
}
