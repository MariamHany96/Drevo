import type { TextKey } from '../utils/translate';

export const HELP_QUESTIONS: ReadonlyArray<{ question: TextKey; answer: TextKey }> = [
  { question: 'profile.paymentQuestion', answer: 'profile.paymentAnswer' },
  { question: 'profile.cancelQuestion', answer: 'profile.cancelAnswer' },
];
export const GUIDE_STEPS: ReadonlyArray<{ number: string; title: TextKey; text: TextKey }> = [
  { number: '01', title: 'profile.step1', text: 'profile.step1Text' },
  { number: '02', title: 'profile.step2', text: 'profile.step2Text' },
  { number: '03', title: 'profile.step3', text: 'profile.step3Text' },
];
