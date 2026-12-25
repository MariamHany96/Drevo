export interface ValidationResult<T = string> {
  valid: boolean;
  value: T;
  errorEn?: string;
  errorAr?: string;
}

export const EGYPTIAN_GOVERNORATE_CODES: Record<string, { en: string; ar: string }> = {
  '01': { en: 'Cairo', ar: 'القاهرة' },
  '02': { en: 'Alexandria', ar: 'الإسكندرية' },
  '03': { en: 'Port Said', ar: 'بورسعيد' },
  '04': { en: 'Suez', ar: 'السويس' },
  '11': { en: 'Damietta', ar: 'دمياط' },
  '12': { en: 'Dakahlia', ar: 'الدقهلية' },
  '13': { en: 'Sharqia', ar: 'الشرقية' },
  '14': { en: 'Qalyubia', ar: 'القليوبية' },
  '15': { en: 'Kafr El-Sheikh', ar: 'كفر الشيخ' },
  '16': { en: 'Gharbia', ar: 'الغربية' },
  '17': { en: 'Monufia', ar: 'المنوفية' },
  '18': { en: 'Beheira', ar: 'البحيرة' },
  '19': { en: 'Ismailia', ar: 'الإسماعيلية' },
  '21': { en: 'Giza', ar: 'الجيزة' },
  '22': { en: 'Beni Suef', ar: 'بني سويف' },
  '23': { en: 'Fayoum', ar: 'الفيوم' },
  '24': { en: 'Minya', ar: 'المنيا' },
  '25': { en: 'Asyut', ar: 'أسيوط' },
  '26': { en: 'Sohag', ar: 'سوهاج' },
  '27': { en: 'Qena', ar: 'قنا' },
  '28': { en: 'Aswan', ar: 'أسوان' },
  '29': { en: 'Luxor', ar: 'الأقصر' },
  '31': { en: 'Red Sea', ar: 'البحر الأحمر' },
  '32': { en: 'New Valley', ar: 'الوادي الجديد' },
  '33': { en: 'Matrouh', ar: 'مطروح' },
  '34': { en: 'North Sinai', ar: 'شمال سيناء' },
  '35': { en: 'South Sinai', ar: 'جنوب سيناء' },
  '88': { en: 'Born Abroad', ar: 'مواليد الخارج' },
};

const ARABIC_INDIC_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

export function toAsciiDigits(input: unknown): string {
  if (typeof input !== 'string' && typeof input !== 'number') return '';
  return String(input).replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_INDIC_MAP[ch] ?? ch);
}

export function isPlainPrimitiveString(value: unknown): value is string {
  return typeof value === 'string';
}

export function sanitizePlainText(input: unknown, maxLength = 500): string {
  if (typeof input !== 'string') return '';
  return input
  // eslint-disable-next-line no-control-regex -- removing control characters is the purpose
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

const SQL_INJECTION_PATTERNS: RegExp[] = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|ALTER|TRUNCATE|CREATE|EXEC|EXECUTE|UNION|MERGE|DECLARE|REPLACE)\b[\s\S]{0,60}\b(FROM|INTO|TABLE|DATABASE|SCHEMA|ALL|SELECT|SET|WHERE|VALUES)\b)/i,
  /(['"`]\s*(OR|AND)\s+['"`0-9]+\s*=\s*['"`0-9]+)/i,
  /(\b(OR|AND)\s+\d+\s*=\s*\d+\b)/i,
  /(;\s*(DROP|DELETE|INSERT|UPDATE|ALTER|SELECT|EXEC|SHUTDOWN|ATTACH|PRAGMA)\b)/i,
  /(\/\*[\s\S]*\*\/|--\s|\bxp_cmdshell\b|\bwaitfor\s+delay\b|\bsleep\s*\(\s*\d|\bbenchmark\s*\(|\bpragma\s+)/i,
];

const XSS_HTML_PATTERNS: RegExp[] = [
  /<\s*\/?\s*(script|iframe|object|embed|svg|style|link|meta|form)\b/i,
  /\b(javascript|vbscript)\s*:/i,
  /\bon(error|load|click|mouseover|focus|submit|input)\s*=/i,
];

export function hasInjectionRisk(input: unknown): boolean {
  if (input === null || input === undefined) return false;
  if (typeof input !== 'string') return true;
  const trimmed = input.trim();
  if (!trimmed) return false;
  return (
    SQL_INJECTION_PATTERNS.some((re) => re.test(trimmed)) ||
    XSS_HTML_PATTERNS.some((re) => re.test(trimmed))
  );
}

export function escapeSqlLike(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function isValidEntityId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{2,80}$/.test(id.trim());
}

export function validateSafeText(
  raw: unknown,
  opts: {
    labelEn: string;
    labelAr: string;
    required?: boolean;
    minLen?: number;
    maxLen?: number;
    pattern?: RegExp;
    patternMsgEn?: string;
    patternMsgAr?: string;
  }
): ValidationResult<string> {
  if (raw !== undefined && raw !== null && typeof raw !== 'string') {
    return {
      valid: false,
      value: '',
      errorEn: `${opts.labelEn} must be valid text.`,
      errorAr: `${opts.labelAr} يجب أن يكون نصاً صالحاً.`,
    };
  }
  const rawStr = typeof raw === 'string' ? raw : '';
  if (hasInjectionRisk(rawStr)) {
    return {
      valid: false,
      value: '',
      errorEn: `${opts.labelEn} contains disallowed characters or unsafe sequences.`,
      errorAr: `${opts.labelAr} يحتوي على رموز أو صيغ غير مسموح بها أمنياً.`,
    };
  }

  const cleaned = sanitizePlainText(rawStr, opts.maxLen ?? 300);
  if (opts.required && !cleaned) {
    return {
      valid: false,
      value: '',
      errorEn: `${opts.labelEn} is required.`,
      errorAr: `${opts.labelAr} مطلوب.`,
    };
  }
  if (cleaned && opts.minLen && cleaned.length < opts.minLen) {
    return {
      valid: false,
      value: cleaned,
      errorEn: `${opts.labelEn} must be at least ${opts.minLen} characters.`,
      errorAr: `${opts.labelAr} يجب ألا يقل عن ${opts.minLen} أحرف.`,
    };
  }
  if (cleaned && opts.maxLen && cleaned.length > opts.maxLen) {
    return {
      valid: false,
      value: cleaned,
      errorEn: `${opts.labelEn} must not exceed ${opts.maxLen} characters.`,
      errorAr: `${opts.labelAr} يجب ألا يتجاوز ${opts.maxLen} حرفاً.`,
    };
  }
  if (cleaned && opts.pattern && !opts.pattern.test(cleaned)) {
    return {
      valid: false,
      value: cleaned,
      errorEn: opts.patternMsgEn || `${opts.labelEn} format is invalid.`,
      errorAr: opts.patternMsgAr || `صيغة ${opts.labelAr} غير صحيحة.`,
    };
  }
  return { valid: true, value: cleaned };
}

export interface EgyptianMobileResult {
  valid: boolean;
  e164: string;
  local: string;
  subscriberDigits: string;
  carrier: 'Vodafone Egypt' | 'Orange Egypt' | 'Etisalat Egypt' | 'Telecom Egypt (WE)' | '';
  errorEn?: string;
  errorAr?: string;
}

export function normalizeEgyptianMobile(raw: unknown): EgyptianMobileResult {
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return {
      valid: false,
      e164: '',
      local: '',
      subscriberDigits: '',
      carrier: '',
      errorEn: 'Egyptian mobile number is required.',
      errorAr: 'يرجى إدخال رقم الموبايل المصري.',
    };
  }

  const rawText = toAsciiDigits(raw).trim();
  if (hasInjectionRisk(rawText) || /[a-zA-Z\u0621-\u064A;]/.test(rawText)) {
    return {
      valid: false,
      e164: '',
      local: '',
      subscriberDigits: '',
      carrier: '',
      errorEn: 'Mobile number must contain digits only.',
      errorAr: 'رقم الموبايل يجب أن يحتوي على أرقام فقط.',
    };
  }

  const digits = rawText.replace(/\D/g, '');
  let local = digits;
  if (digits.startsWith('0020') && digits.length >= 14) {
    const rest = digits.slice(4);
    local = rest.startsWith('0') ? rest : '0' + rest;
  } else if (digits.startsWith('20') && digits.length >= 12) {
    const rest = digits.slice(2);
    local = rest.startsWith('0') ? rest : '0' + rest;
  } else if (digits.startsWith('1') && digits.length === 10) {
    local = '0' + digits;
  }

  if (!/^01[0125]\d{8}$/.test(local)) {
    return {
      valid: false,
      e164: local ? `+20${local.replace(/^0/, '')}` : '',
      local,
      subscriberDigits: '',
      carrier: '',
      errorEn: 'Enter a valid 11-digit Egyptian mobile number starting with 010, 011, 012, or 015.',
      errorAr: 'يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً ويبدأ بـ 010 أو 011 أو 012 أو 015.',
    };
  }

  const subscriberDigits = local.slice(3);
  if (/^(\d)\1{7}$/.test(subscriberDigits)) {
    return {
      valid: false,
      e164: `+20${local.slice(1)}`,
      local,
      subscriberDigits,
      carrier: '',
      errorEn: 'Please enter a real Egyptian mobile number (repeated dummy digits are not allowed).',
      errorAr: 'يرجى إدخال رقم موبايل مصري حقيقي (الأرقام المكررة غير مسموحة).',
    };
  }

  let carrier: EgyptianMobileResult['carrier'] = 'Vodafone Egypt';
  if (local.startsWith('012')) carrier = 'Orange Egypt';
  else if (local.startsWith('011')) carrier = 'Etisalat Egypt';
  else if (local.startsWith('015')) carrier = 'Telecom Egypt (WE)';

  return {
    valid: true,
    e164: `+20${local.slice(1)}`,
    local,
    subscriberDigits,
    carrier,
  };
}

export function validateEgyptianPersonName(
  raw: unknown,
  role: 'student' | 'coach' = 'student'
): ValidationResult<string> {
  const labelEn = role === 'coach' ? 'Full legal name' : 'Full name';
  const labelAr = role === 'coach' ? 'الاسم القانوني بالكامل' : 'الاسم بالكامل';
  const base = validateSafeText(raw, {
    labelEn,
    labelAr,
    required: true,
    minLen: 2,
    maxLen: 60,
  });
  if (!base.valid) return base;

  const allowedNameRegex = /^[A-Za-z\u0621-\u064A\u0671-\u06D3\s.'-]+$/;
  if (!allowedNameRegex.test(base.value)) {
    return {
      valid: false,
      value: base.value,
      errorEn: `${labelEn} must contain Arabic or English letters only (no numbers or special symbols).`,
      errorAr: `${labelAr} يجب أن يحتوي على حروف عربية أو إنجليزية فقط بدون أرقام أو رموز.`,
    };
  }

  const letterCount = (base.value.match(/[A-Za-z\u0621-\u064A\u0671-\u06D3]/g) || []).length;
  if (letterCount < 2) {
    return {
      valid: false,
      value: base.value,
      errorEn: `${labelEn} must include at least 2 letters.`,
      errorAr: `${labelAr} يجب أن يحتوي على حرفين على الأقل.`,
    };
  }

  return { valid: true, value: base.value };
}

export function validateOtpCode(raw: unknown): ValidationResult<string> {
  if (raw === undefined || raw === null || (typeof raw !== 'string' && typeof raw !== 'number')) {
    return {
      valid: false,
      value: '',
      errorEn: 'Verification code is required.',
      errorAr: 'رمز التحقق مطلوب.',
    };
  }
  const ascii = toAsciiDigits(raw).replace(/\s+/g, '');
  if (!/^\d{6}$/.test(ascii)) {
    return {
      valid: false,
      value: ascii,
      errorEn: 'Verification code must be exactly 6 numeric digits.',
      errorAr: 'رمز التحقق يجب أن يتكون من ٦ أرقام فقط.',
    };
  }
  return { valid: true, value: ascii };
}

export interface EgyptianNationalIdResult {
  valid: boolean;
  value: string;
  birthDateIso?: string;
  age?: number;
  governorateEn?: string;
  governorateAr?: string;
  genderFromId?: 'male' | 'female';
  errorEn?: string;
  errorAr?: string;
}

export function validateEgyptianNationalId(
  raw: unknown,
  opts: { minAge?: number; maxAge?: number } = { minAge: 21, maxAge: 70 }
): EgyptianNationalIdResult {
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return {
      valid: false,
      value: '',
      errorEn: 'Egyptian National ID is required.',
      errorAr: 'الرقم القومي المصري مطلوب.',
    };
  }
  const rawAscii = toAsciiDigits(raw).trim();
  if (hasInjectionRisk(rawAscii) || /[a-zA-Z\u0621-\u064A]/.test(rawAscii)) {
    return {
      valid: false,
      value: '',
      errorEn: 'National ID must contain 14 numeric digits only.',
      errorAr: 'الرقم القومي يجب أن يتكون من ١٤ رقماً فقط بدون حروف أو رموز.',
    };
  }

  const clean = rawAscii.replace(/[\s-]/g, '');
  if (!/^[23]\d{13}$/.test(clean)) {
    return {
      valid: false,
      value: clean,
      errorEn: 'Invalid Egyptian National ID (must be 14 digits starting with 2 or 3).',
      errorAr: 'الرقم القومي المصري غير صحيح (يجب أن يبدأ بـ 2 أو 3 ويتكون من ١٤ رقماً).',
    };
  }

  const century = clean[0] === '2' ? 1900 : 2000;
  const year = century + Number(clean.slice(1, 3));
  const month = Number(clean.slice(3, 5));
  const day = Number(clean.slice(5, 7));

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return {
      valid: false,
      value: clean,
      errorEn: 'National ID contains an invalid birth month or day.',
      errorAr: 'تاريخ الميلاد داخل الرقم القومي غير صحيح.',
    };
  }

  const checkDate = new Date(Date.UTC(year, month - 1, day));
  if (
    checkDate.getUTCFullYear() !== year ||
    checkDate.getUTCMonth() !== month - 1 ||
    checkDate.getUTCDate() !== day
  ) {
    return {
      valid: false,
      value: clean,
      errorEn: 'National ID birth date is not a valid calendar date.',
      errorAr: 'تاريخ الميلاد في الرقم القومي غير مطابق للتقويم.',
    };
  }

  const now = new Date();
  if (checkDate.getTime() > now.getTime()) {
    return {
      valid: false,
      value: clean,
      errorEn: 'National ID birth date cannot be in the future.',
      errorAr: 'تاريخ الميلاد في الرقم القومي لا يمكن أن يكون في المستقبل.',
    };
  }

  let age = now.getUTCFullYear() - year;
  const mDiff = now.getUTCMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < day)) {
    age -= 1;
  }

  const minAge = opts.minAge ?? 21;
  const maxAge = opts.maxAge ?? 70;
  if (age < minAge || age > maxAge) {
    return {
      valid: false,
      value: clean,
      errorEn: `Coach age derived from National ID must be between ${minAge} and ${maxAge} years (Egyptian Moroor eligibility).`,
      errorAr: `عمر المدرب من الرقم القومي يجب أن يكون بين ${minAge} و ${maxAge} عاماً وفق اشتراطات المرور.`,
    };
  }

  const govCode = clean.slice(7, 9);
  const gov = EGYPTIAN_GOVERNORATE_CODES[govCode];
  if (!gov) {
    return {
      valid: false,
      value: clean,
      errorEn: `Invalid Egyptian governorate code (${govCode}) in National ID.`,
      errorAr: `كود المحافظة (${govCode}) داخل الرقم القومي المصري غير صحيح.`,
    };
  }

  const seqGenderDigit = Number(clean[12]);
  const genderFromId: 'male' | 'female' = seqGenderDigit % 2 === 1 ? 'male' : 'female';
  const birthDateIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    valid: true,
    value: clean,
    birthDateIso,
    age,
    governorateEn: gov.en,
    governorateAr: gov.ar,
    genderFromId,
  };
}

export function validateEgyptianLicenseNumber(raw: unknown): ValidationResult<string> {
  const safe = validateSafeText(raw, {
    labelEn: 'Moroor driving license number',
    labelAr: 'رقم رخصة القيادة المصرية',
    required: true,
    minLen: 6,
    maxLen: 20,
  });
  if (!safe.valid) return safe;

  const cleaned = toAsciiDigits(safe.value).toUpperCase().replace(/\s+/g, '');
  if (!/^[A-Z0-9\-/]{6,20}$/.test(cleaned)) {
    return {
      valid: false,
      value: cleaned,
      errorEn: 'License number must be 6–20 alphanumeric characters (e.g. EGY-DL-881290 or 14-digit Moroor ID).',
      errorAr: 'رقم رخصة القيادة يجب أن يكون من ٦ إلى ٢٠ خانة صحيحة (مثال: EGY-DL-881290 أو رقم الرخصة القومي).',
    };
  }

  const digitCount = (cleaned.match(/\d/g) || []).length;
  if (digitCount < 4) {
    return {
      valid: false,
      value: cleaned,
      errorEn: 'Driving license number must contain at least 4 numeric digits.',
      errorAr: 'رقم رخصة القيادة يجب أن يتضمن ٤ أرقام على الأقل.',
    };
  }

  return { valid: true, value: cleaned };
}

export function validateExperienceYears(
  raw: unknown,
  coachAge?: number
): ValidationResult<number> {
  const ascii = toAsciiDigits(raw).trim();
  if (!ascii || !/^\d{1,2}$/.test(ascii)) {
    return {
      valid: false,
      value: 0,
      errorEn: 'Years of experience must be a whole number between 1 and 50.',
      errorAr: 'سنوات الخبرة يجب أن تكون رقماً صحيحاً بين ١ و ٥٠ عاماً.',
    };
  }
  const num = Number(ascii);
  if (num < 1 || num > 50) {
    return {
      valid: false,
      value: num,
      errorEn: 'Years of teaching experience must be between 1 and 50 years.',
      errorAr: 'سنوات الخبرة في التدريب يجب أن تكون بين سنة واحدة و ٥٠ سنة.',
    };
  }
  if (coachAge !== undefined && num > Math.max(1, coachAge - 18)) {
    return {
      valid: false,
      value: num,
      errorEn: 'Years of driving experience cannot exceed your adult driving age (age - 18).',
      errorAr: 'سنوات الخبرة لا يمكن أن تتجاوز عدد سنوات حيازة الرخصة بعد سن ١٨ عاماً.',
    };
  }
  return { valid: true, value: num };
}

export function validateVehicleModel(raw: unknown): ValidationResult<string> {
  const safe = validateSafeText(raw, {
    labelEn: 'Training vehicle model',
    labelAr: 'موديل سيارة التدريب',
    required: true,
    minLen: 3,
    maxLen: 70,
  });
  if (!safe.valid) return safe;

  const modelRegex = /^[A-Za-z0-9\u0621-\u064A\s\-()./]+$/;
  if (!modelRegex.test(safe.value) || !/[A-Za-z\u0621-\u064A]{2,}/.test(safe.value)) {
    return {
      valid: false,
      value: safe.value,
      errorEn: 'Enter a valid vehicle make & model (e.g. Hyundai Elantra CN7).',
      errorAr: 'أدخل اسم وموديل سيارة تدريب صحيح (مثال: Hyundai Elantra CN7 أو هيونداي إلنترا).',
    };
  }

  return { valid: true, value: safe.value };
}

export function validateVehicleYear(raw: unknown): ValidationResult<number> {
  const ascii = toAsciiDigits(raw).trim();
  const maxYear = new Date().getFullYear() + 1;
  if (!/^\d{4}$/.test(ascii)) {
    return {
      valid: false,
      value: 0,
      errorEn: `Enter a valid 4-digit model year (2010–${maxYear}).`,
      errorAr: `أدخل سنة صنع صحيحة من ٤ أرقام (من ٢٠١٠ حتى ${maxYear}).`,
    };
  }
  const year = Number(ascii);
  if (year < 2010 || year > maxYear) {
    return {
      valid: false,
      value: year,
      errorEn: `Training vehicle year must be between 2010 and ${maxYear} for Egyptian safety standards.`,
      errorAr: `سنة صنع سيارة التدريب يجب أن تكون بين ٢٠١٠ و ${maxYear} وفق معايير الأمان.`,
    };
  }
  return { valid: true, value: year };
}

export function validateGenderValue(
  raw: unknown,
  required = true
): ValidationResult<'male' | 'female' | ''> {
  if (raw === 'male' || raw === 'female') {
    return { valid: true, value: raw };
  }
  if (!required && (raw === '' || raw === null || raw === undefined)) {
    return { valid: true, value: '' };
  }
  return {
    valid: false,
    value: '',
    errorEn: 'Please select gender (Male or Female).',
    errorAr: 'يرجى اختيار النوع (ذكر أو أنثى).',
  };
}

export function validateTransmissionValue(
  raw: unknown,
  allowBoth = false
): ValidationResult<'automatic' | 'manual' | 'both'> {
  if (raw === 'automatic' || raw === 'manual') {
    return { valid: true, value: raw };
  }
  if (allowBoth && raw === 'both') {
    return { valid: true, value: 'both' };
  }
  return {
    valid: false,
    value: 'automatic',
    errorEn: 'Please choose a valid transmission type (Automatic or Manual).',
    errorAr: 'يرجى اختيار نوع ناقل حركة صحيح (أوتوماتيك أو مانيوال).',
  };
}

export function validateEgyptCoordinates(
  latRaw: unknown,
  lngRaw: unknown
): ValidationResult<{ lat: number; lng: number }> {
  const lat = Number(latRaw);
  const lng = Number(lngRaw);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return {
      valid: false,
      value: { lat: 30.0444, lng: 31.2357 },
      errorEn: 'GPS coordinates must be valid numbers.',
      errorAr: 'إحداثيات الموقع الجغرافي يجب أن تكون أرقاماً صحيحة.',
    };
  }
  if (lat < 21.5 || lat > 31.9 || lng < 24.5 || lng > 37.0) {
    return {
      valid: false,
      value: { lat, lng },
      errorEn: 'Location coordinates must fall inside Egypt service boundaries.',
      errorAr: 'إحداثيات الموقع يجب أن تكون داخل النطاق الجغرافي لجمهورية مصر العربية.',
    };
  }
  return { valid: true, value: { lat, lng } };
}

export function validateEgyptianBankAccount(params: {
  bankName?: unknown;
  accountHolderName?: unknown;
  accountNumber?: unknown;
  iban?: unknown;
  instapayIpa?: unknown;
}): ValidationResult<{
  bankName: string;
  accountHolderName: string;
  accountNumber: string;
  iban: string;
  instapayIpa: string;
}> {
  const bankCheck = validateSafeText(params.bankName || 'Commercial International Bank (CIB)', {
    labelEn: 'Bank name',
    labelAr: 'اسم البنك',
    required: true,
    minLen: 2,
    maxLen: 80,
  });
  if (!bankCheck.valid) {
    return { valid: false, value: { bankName: '', accountHolderName: '', accountNumber: '', iban: '', instapayIpa: '' }, errorEn: bankCheck.errorEn, errorAr: bankCheck.errorAr };
  }

  const holderCheck = validateEgyptianPersonName(params.accountHolderName, 'coach');
  if (!holderCheck.valid) {
    return {
      valid: false,
      value: { bankName: bankCheck.value, accountHolderName: '', accountNumber: '', iban: '', instapayIpa: '' },
      errorEn: 'Account holder name must contain letters only (2–60 characters).',
      errorAr: 'اسم صاحب الحساب البنكي يجب أن يحتوي على حروف فقط (من ٢ إلى ٦٠ حرفاً).',
    };
  }

  const accDigits = toAsciiDigits(params.accountNumber).replace(/\s+/g, '');
  if (!/^\d{8,20}$/.test(accDigits)) {
    return {
      valid: false,
      value: { bankName: bankCheck.value, accountHolderName: holderCheck.value, accountNumber: accDigits, iban: '', instapayIpa: '' },
      errorEn: 'Egyptian bank account number must be 8 to 20 numeric digits.',
      errorAr: 'رقم الحساب البنكي المصري يجب أن يتكون من ٨ إلى ٢٠ رقماً.',
    };
  }

  const ibanClean = toAsciiDigits(params.iban).toUpperCase().replace(/\s+/g, '');
  if (!/^EG\d{27}$/.test(ibanClean)) {
    return {
      valid: false,
      value: { bankName: bankCheck.value, accountHolderName: holderCheck.value, accountNumber: accDigits, iban: ibanClean, instapayIpa: '' },
      errorEn: 'Invalid Egyptian IBAN (must start with EG followed by 27 digits, 29 characters total).',
      errorAr: 'رقم الـ IBAN المصري غير صحيح (يجب أن يبدأ بـ EG يليه ٢٧ رقماً بإجمالي ٢٩ خانة).',
    };
  }

  const ipaRaw = typeof params.instapayIpa === 'string' ? toAsciiDigits(params.instapayIpa).trim() : '';
  if (ipaRaw) {
    if (hasInjectionRisk(ipaRaw)) {
      return {
        valid: false,
        value: { bankName: bankCheck.value, accountHolderName: holderCheck.value, accountNumber: accDigits, iban: ibanClean, instapayIpa: '' },
        errorEn: 'InstaPay address contains disallowed characters.',
        errorAr: 'عنوان إنستاباي يحتوي على رموز غير مسموح بها.',
      };
    }
    const isValidIpaHandle = /^[a-zA-Z0-9._-]{3,40}@[a-zA-Z0-9.-]{2,30}$/.test(ipaRaw);
    const isValidIpaPhone = normalizeEgyptianMobile(ipaRaw).valid;
    if (!isValidIpaHandle && !isValidIpaPhone) {
      return {
        valid: false,
        value: { bankName: bankCheck.value, accountHolderName: holderCheck.value, accountNumber: accDigits, iban: ibanClean, instapayIpa: ipaRaw },
        errorEn: 'Enter a valid InstaPay IPA (e.g. name@instapay) or Egyptian mobile number.',
        errorAr: 'أدخل عنوان إنستاباي صحيحاً (مثال: name@instapay) أو رقم موبايل مصري.',
      };
    }
  }

  return {
    valid: true,
    value: {
      bankName: bankCheck.value,
      accountHolderName: holderCheck.value,
      accountNumber: accDigits,
      iban: ibanClean,
      instapayIpa: ipaRaw,
    },
  };
}
