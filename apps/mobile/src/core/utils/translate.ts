import accountAr from '../../i18n/locales/ar/account.json';
import chatAr from '../../i18n/locales/ar/chat.json';
import commonAr from '../../i18n/locales/ar/common.json';
import notificationsAr from '../../i18n/locales/ar/notifications.json';
import paymentsAr from '../../i18n/locales/ar/payments.json';
import profileAr from '../../i18n/locales/ar/profile.json';
import registerAr from '../../i18n/locales/ar/register.json';
import signInAr from '../../i18n/locales/ar/signIn.json';
import learningAr from '../../i18n/locales/ar/learning.json';
import accountEn from '../../i18n/locales/en/account.json';
import chatEn from '../../i18n/locales/en/chat.json';
import commonEn from '../../i18n/locales/en/common.json';
import notificationsEn from '../../i18n/locales/en/notifications.json';
import paymentsEn from '../../i18n/locales/en/payments.json';
import profileEn from '../../i18n/locales/en/profile.json';
import registerEn from '../../i18n/locales/en/register.json';
import signInEn from '../../i18n/locales/en/signIn.json';
import learningEn from '../../i18n/locales/en/learning.json';
import type { Plural, SameKeys, TextPath } from './textTypes';
import type { TextLanguage as I18nLanguage } from '../../i18n/types';

export type TextLanguage = I18nLanguage;
const en = { account: accountEn, chat: chatEn, common: commonEn, notifications: notificationsEn, payments: paymentsEn, profile: profileEn, register: registerEn, signIn: signInEn, learning: learningEn };
const ar: SameKeys<typeof en> = { account: accountAr, chat: chatAr, common: commonAr, notifications: notificationsAr, payments: paymentsAr, profile: profileAr, register: registerAr, signIn: signInAr, learning: learningAr };
export type TextKey = TextPath<typeof en>;
export type TextValues = Record<string, string | number>;

let current: TextLanguage = 'en';
/** The app's context calls this whenever the language changes. Nothing else should. */
export const setTextLanguage = (language: TextLanguage) => { current = language; };

/** Which plural form a whole number takes. Written out because the phone's JavaScript engine may not have Intl.PluralRules. */
export function pluralForm(n: number, language: TextLanguage): keyof Plural {
  if (language === 'en') return n === 1 ? 'one' : 'other';
  if (n === 0) return 'zero';
  if (n === 1) return 'one';
  if (n === 2) return 'two';
  if (!Number.isInteger(n)) return 'other';
  const rest = n % 100;
  return rest >= 3 && rest <= 10 ? 'few' : rest >= 11 ? 'many' : 'other';
}
/** Puts the values into {name} places and picks the plural form from {count}. */
export function formatText(text: string | Plural, values: TextValues = {}, language: TextLanguage = current): string {
  const words = typeof text === 'string' ? text : text[pluralForm(Number(values.count ?? 0), language)] ?? text.other;
  return words.replace(/\{(\w+)\}/g, (whole, name) => (name in values ? String(values[name]) : whole));
}
/** translate("common.close"). A key that does not exist is a type error. */
export function translate(key: TextKey, values?: TextValues, language: TextLanguage = current): string {
  let found: unknown = language === 'ar' ? ar : en;
  for (const part of key.split('.')) {
    if (typeof found !== 'object' || found === null || !(part in found)) return key;
    found = (found as Record<string, unknown>)[part];
  }
  if (typeof found !== 'string' && (typeof found !== 'object' || found === null)) return key;
  return formatText(found as string | Plural, values, language);
}
