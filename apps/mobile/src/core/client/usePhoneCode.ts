import { useEffect, useState } from 'react';

const EMPTY_CODE = ['', '', '', '', '', ''];
const RESEND_AFTER_SECONDS = 45;

/** The texted code: its six digits, how it was sent, and the wait before it can be sent again. */
export function usePhoneCode(isWaiting: boolean) {
  const [code, setCode] = useState(EMPTY_CODE);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_AFTER_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [carrier, setCarrier] = useState('');
  const [isLiveMessage, setIsLiveMessage] = useState(false);
  const [testCode, setTestCode] = useState('');

  useEffect(() => {
    if (!isWaiting || secondsLeft <= 0) {
      if (isWaiting && secondsLeft === 0) setCanResend(true);
      return;
    }
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [isWaiting, secondsLeft]);

  return {
    code, setCode, secondsLeft, canResend, carrier, isLiveMessage, testCode,
    /** Starts over after the server has sent a code. */
    codeWasSent: (answer: { carrier?: string; deliveryMode?: string; testOtpCode?: string }, knownCarrier?: string) => {
      setCarrier(answer.carrier || knownCarrier || '');
      setIsLiveMessage(answer.deliveryMode === 'live_gateway');
      setTestCode(answer.deliveryMode === 'sandbox' && answer.testOtpCode ? answer.testOtpCode : '');
      setCode(EMPTY_CODE);
      setSecondsLeft(RESEND_AFTER_SECONDS);
      setCanResend(false);
    },
    enterTestCode: () => {
      const digits = testCode.replace(/\D/g, '');
      setCode(EMPTY_CODE.map((_, i) => digits[i] ?? ''));
    },
  };
}
