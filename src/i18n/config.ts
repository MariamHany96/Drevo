import { directionForLanguage, type TextLanguage } from './types';

export const DEFAULT_LANGUAGE: TextLanguage = 'en';
export const SUPPORTED_LANGUAGES: readonly TextLanguage[] = ['en', 'ar'];
export const LANGUAGE_STORAGE_KEY = 'drivemate_lang';

export function normalizeLanguage(value: unknown): TextLanguage {
  return value === 'ar' ? 'ar' : DEFAULT_LANGUAGE;
}

export function applyDocumentLanguage(language: TextLanguage): void {
  if (typeof document === 'undefined') return;
  const direction = directionForLanguage(language);
  document.documentElement.lang = language;
  document.documentElement.dir = direction;
  document.body.lang = language;
  document.body.dir = direction;
}
