/** Addresses that come from other people or from a server answer are checked before they are opened. */
export const isWebUrl = (url?: string | null): url is string => /^https?:\/\//i.test((url ?? '').trim());
/** Web pages and phone calls. Anything else could start another app. */
export const isOpenableUrl = (url?: string | null): url is string => isWebUrl(url) || /^tel:[+\d\s().#*-]+$/i.test((url ?? '').trim());
export const isSecureUrl = (url?: string | null): url is string => /^https:\/\//i.test((url ?? '').trim());
/** The card form may only ever be Paymob's own page. */
export const isPaymobUrl = (url?: string | null): url is string => /^https:\/\/accept\.paymob\.com\//i.test((url ?? '').trim());
