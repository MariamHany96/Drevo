import { textAccountAr } from '../data/textAccountAr';
import { textAccountEn } from '../data/textAccountEn';
import { textChatAr } from '../data/textChatAr';
import { textChatEn } from '../data/textChatEn';
import { textCommonAr } from '../data/textCommonAr';
import { textCommonEn } from '../data/textCommonEn';
import { textNotificationsAr } from '../data/textNotificationsAr';
import { textNotificationsEn } from '../data/textNotificationsEn';
import { textPaymentsAr } from '../data/textPaymentsAr';
import { textPaymentsEn } from '../data/textPaymentsEn';
import { textProfileAr } from '../data/textProfileAr';
import { textProfileEn } from '../data/textProfileEn';
import { textRegisterAr } from '../data/textRegisterAr';
import { textRegisterEn } from '../data/textRegisterEn';
import { textSignInAr } from '../data/textSignInAr';
import { textSignInEn } from '../data/textSignInEn';
import type { Plural, SameKeys, TextPath } from './textTypes';

export type TextLanguage = 'en' | 'ar';
const en = { account: textAccountEn, chat: textChatEn, common: textCommonEn, notifications: textNotificationsEn, payments: textPaymentsEn, profile: textProfileEn, register: textRegisterEn, signIn: textSignInEn };
const ar: SameKeys<typeof en> = { account: textAccountAr, chat: textChatAr, common: textCommonAr, notifications: textNotificationsAr, payments: textPaymentsAr, profile: textProfileAr, register: textRegisterAr, signIn: textSignInAr };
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
  let found: any = language === 'ar' ? ar : en;
  for (const part of key.split('.')) found = found[part];
  return formatText(found, values, language);
}
