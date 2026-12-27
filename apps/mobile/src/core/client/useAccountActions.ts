import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';

type Answer = { success: boolean; error?: string; errorAr?: string };
interface Options { isRtl: boolean; accountKind: string; deleteAccount: () => Promise<Answer>; showMessage: (text: string) => void }
export const isSignedIn = (accountKind: string) => accountKind === 'student' || accountKind === 'instructor';

/** Report a problem and delete the account. Only one of the two is open at a time. */
export function useAccountActions({ isRtl, accountKind, deleteAccount, showMessage }: Options) {
  const [open, setOpen] = useState<'report' | 'delete' | null>(null);
  const [reason, setReason] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (next: 'report' | 'delete') => { setError(''); setOpen(open === next ? null : next); };
  const run = async (action: () => Promise<Answer>, done: string) => {
    setIsBusy(true);
    setError('');
    const res = await action();
    setIsBusy(false);
    if (!res.success) { setError((isRtl ? res.errorAr : res.error) || translate('account.notSent')); return; }
    setOpen(null);
    setReason('');
    showMessage(done);
  };
  const sendReport = () => {
    if (reason.trim().length < 5) { setError(translate('account.writeWhatHappened')); return; }
    void run(() => ApiService.sendReport(reason.trim()), translate('account.reportReceived'));
  };

  return {
    isSignedIn: isSignedIn(accountKind), open, reason, isBusy, error, changeReason: setReason, sendReport,
    toggleReport: () => toggle('report'),
    toggleDelete: () => toggle('delete'),
    keepAccount: () => setOpen(null),
    removeAccount: () => void run(deleteAccount, translate('account.deleted')),
  };
}
