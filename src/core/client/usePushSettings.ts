import { useState } from 'react';
import { ApiService } from '../api/apiService';
import { translate } from '../utils/translate';

/** The two buttons of the notifications card. `enable` asks for permission in the way of this app and returns what to tell the person. */
export function usePushSettings({ enable, testFailed }: { enable: () => Promise<string>; testFailed: () => string }) {
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const run = async (action: () => Promise<string>) => {
    setIsBusy(true);
    setMessage(null);
    const said = await action();
    setIsBusy(false);
    setMessage(said);
  };
  return {
    isBusy, message,
    enable: () => void run(enable),
    sendTest: () => void run(async () => {
      const res = await ApiService.sendTestPush();
      return res.success ? translate('account.testSent') : res.error || testFailed();
    }),
  };
}
