import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';

/** The two buttons of the notifications card. `enable` asks for permission in the way of this app and returns what to tell the person. */
export function usePushSettings({ enable, testFailed }: { enable: () => Promise<string>; testFailed: () => string }) {
  const [busy, setBusy] = useState<'enable' | 'test' | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const run = async (name: 'enable' | 'test', action: () => Promise<string>) => {
    setBusy(name);
    setMessage(null);
    const said = await action();
    setBusy(null);
    setMessage(said);
  };
  return {
    /** Which button is working, so only that one shows it. */
    busy, message,
    enable: () => void run('enable', enable),
    sendTest: () => void run('test', async () => {
      const res = await ApiService.sendTestPush();
      return res.success ? translate('account.testSent') : res.error || testFailed();
    }),
  };
}
