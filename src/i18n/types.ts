export type TextLanguage = 'en' | 'ar';

export type TextDirection = 'ltr' | 'rtl';

export function directionForLanguage(language: TextLanguage): TextDirection {
  return language === 'ar' ? 'rtl' : 'ltr';
}
