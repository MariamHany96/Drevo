import { useState } from 'react';
import { AppText, Icon, Modal } from '@components/index';
import { SUPPORT_PHONE } from '@core/config';
import { HELP_QUESTIONS } from '@core/data/profileHelp';
import { translate } from '@helpers/translate';

function Question({ question, answer, isOpen, onPress }: { question: string; answer: string; isOpen: boolean; onPress: () => void }) {
  return (
    <div className="border border-border rounded-medium overflow-hidden bg-white">
      <button type="button" aria-expanded={isOpen} onClick={onPress} className="w-full px-3.5 py-3 text-start flex items-center justify-between gap-2 cursor-pointer hover:bg-canvas">
        <AppText text={question} weight="bold" color="ink" />
        {/* The original arrow does not turn around in Arabic, so the turn of the icon is undone here. */}
        <span className={`transition-transform shrink-0 ${isOpen ? 'rotate-90' : ''}`}><span className="block rtl:-scale-x-100"><Icon name="chevronForward" color="inkMuted" /></span></span>
      </button>
      {isOpen && <div className="px-3.5 pb-3 border-t border-border pt-2 bg-canvas"><AppText text={answer} size="caption" weight="regular" color="inkMuted" lineHeight={17.875} /></div>}
    </div>
  );
}

export function HelpWindow({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [openQuestion, setOpenQuestion] = useState(0);
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={translate('profile.helpTitle')} subtitle={translate('profile.helpSubtitle')} icon="helpCircle" width="medium">
      <div className="space-y-3">
        {SUPPORT_PHONE && (
          <a href={`tel:${SUPPORT_PHONE}`} className="p-3.5 rounded-tile bg-cobalt-soft border border-cobalt-border flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-medium bg-cobalt flex items-center justify-center shrink-0"><Icon name="phone" color="white" /></span>
            <AppText text={<>{translate('profile.callSupport')} <span dir="ltr" className="font-mono text-cobalt">{SUPPORT_PHONE}</span></>} weight="extrabold" color="ink" />
          </a>
        )}
        <div className="space-y-2">
          {HELP_QUESTIONS.map((q, i) => <Question key={q.question} question={translate(q.question)} answer={translate(q.answer)} isOpen={openQuestion === i} onPress={() => setOpenQuestion(openQuestion === i ? -1 : i)} />)}
        </div>
      </div>
    </Modal>
  );
}
