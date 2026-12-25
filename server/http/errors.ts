/** An error that is safe to show to the caller. Anything else becomes a generic 500. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly messageAr: string;
  readonly extra?: Record<string, unknown>;
  constructor(status: number, code: string, messageEn: string, messageAr = '', extra?: Record<string, unknown>) {
    super(messageEn);
    this.status = status;
    this.code = code;
    this.messageAr = messageAr;
    this.extra = extra;
  }
}

export const badRequest = (en: string, ar = 'البيانات المرسلة غير صحيحة.', code = 'INVALID_INPUT') => new HttpError(400, code, en, ar);
export const unauthorized = () => new HttpError(401, 'SIGN_IN_REQUIRED', 'Please sign in to continue.', 'يرجى تسجيل الدخول للمتابعة.');
export const forbidden = () => new HttpError(403, 'NOT_ALLOWED', 'You do not have permission to do this.', 'ليس لديك صلاحية لتنفيذ هذا الإجراء.');
export const suspended = () => new HttpError(403, 'ACCOUNT_SUSPENDED', 'This account is suspended. Please contact Drevo.', 'هذا الحساب موقوف. يرجى التواصل مع دريفو.');
export const notFound = (en = 'Not found.', ar = 'العنصر المطلوب غير موجود.') => new HttpError(404, 'NOT_FOUND', en, ar);
export const conflict = (code: string, en: string, ar: string, extra?: Record<string, unknown>) => new HttpError(409, code, en, ar, extra);

export function errorBody(err: HttpError, requestId?: string) {
  return {
    success: false,
    code: err.code,
    error: err.message,
    errorAr: err.messageAr || err.message,
    messageEn: err.message,
    messageAr: err.messageAr || err.message,
    ...err.extra,
    requestId,
  };
}
