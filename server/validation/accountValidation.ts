import { db } from '../db/client.ts';
import {
  hasInjectionRisk,
  isValidEntityId,
  normalizeEgyptianMobile,
  sanitizePlainText,
  validateEgyptCoordinates,
  validateEgyptianLicenseNumber,
  validateEgyptianNationalId,
  validateEgyptianPersonName,
  validateExperienceYears,
  validateGenderValue,
  validateSafeText,
  validateTransmissionValue,
  validateVehicleModel,
  validateVehicleYear,
} from '../../src/core/validation/egyptianValidation.ts';

export interface CrossRolePhoneConflict {
  conflict: boolean;
  ownerRole?: 'student' | 'instructor';
  ownerId?: string;
  code?: string;
  errorEn?: string;
  errorAr?: string;
}

export async function findPhoneConflictForRole(params: {
  localPhone: string;
  targetRole: 'student' | 'coach';
  excludeId?: string;
  allowSameRoleSelfUpdate?: boolean;
}): Promise<CrossRolePhoneConflict> {
  const { localPhone, targetRole, excludeId, allowSameRoleSelfUpdate } = params;

  // Phones are always stored in the +20 form, so an indexed lookup is enough.
  const phone = normalizeEgyptianMobile(localPhone).e164;
  const matchedStudent = await db.prepare('SELECT id FROM students WHERE phone = ?').get(phone);
  const matchedInstructor = await db.prepare('SELECT id FROM instructors WHERE phone = ?').get(phone);

  if (targetRole === 'coach') {
    if (matchedStudent) {
      return {
        conflict: true,
        ownerRole: 'student',
        ownerId: matchedStudent.id,
        code: 'PHONE_USED_BY_STUDENT',
        errorEn:
          'This number already belongs to a Student account. Please use a different mobile number to sign up as a Coach, or sign in with your Student account.',
        errorAr:
          'هذا الرقم مسجل بالفعل كحساب متدرب. من فضلك استخدم رقم موبايل آخر للتسجيل ككابتن، أو سجّل الدخول بحساب المتدرب.',
      };
    }
    if (matchedInstructor && (!allowSameRoleSelfUpdate || matchedInstructor.id !== excludeId)) {
      return {
        conflict: true,
        ownerRole: 'instructor',
        ownerId: matchedInstructor.id,
        code: 'COACH_PHONE_EXISTS',
        errorEn: 'This mobile number is already linked to a Coach account. Please sign in instead.',
        errorAr: 'هذا الرقم مرتبط بالفعل بحساب كابتن. من فضلك سجّل الدخول بدلاً من ذلك.',
      };
    }
  }

  if (targetRole === 'student') {
    if (matchedInstructor) {
      return {
        conflict: true,
        ownerRole: 'instructor',
        ownerId: matchedInstructor.id,
        code: 'PHONE_USED_BY_COACH',
        errorEn:
          'This number already belongs to a Coach account. Please use a different mobile number to sign up as a Student, or sign in as a Coach.',
        errorAr:
          'هذا الرقم مسجل بالفعل كحساب كابتن. من فضلك استخدم رقم موبايل آخر للتسجيل كمتدرب، أو سجّل الدخول بحساب الكابتن.',
      };
    }
    if (matchedStudent && (!allowSameRoleSelfUpdate || matchedStudent.id !== excludeId)) {
      return {
        conflict: true,
        ownerRole: 'student',
        ownerId: matchedStudent.id,
        code: 'STUDENT_PHONE_EXISTS',
        errorEn: 'This mobile number is already linked to a Student account. Please sign in instead.',
        errorAr: 'هذا الرقم مرتبط بالفعل بحساب متدرب. من فضلك سجّل الدخول بدلاً من ذلك.',
      };
    }
  }

  return { conflict: false };
}

export async function findInstructorCredentialConflict(params: {
  nationalId?: string;
  licenseNumber?: string;
  excludeInstructorId?: string;
}): Promise<{ conflict: boolean; code?: string; errorEn?: string; errorAr?: string }> {
  const { nationalId, licenseNumber, excludeInstructorId } = params;
  const rows = await db
    .prepare('SELECT id, national_id, license_number FROM instructors WHERE national_id = ? OR upper(license_number) = ?')
    .all(nationalId || '-', (licenseNumber || '-').trim().toUpperCase()) as Array<{ id: string; national_id: string; license_number: string }>;

  if (nationalId) {
    const nidOwner = rows.find((r) => r.id !== excludeInstructorId && String(r.national_id || '').trim() === nationalId);
    if (nidOwner) {
      return {
        conflict: true,
        code: 'DUPLICATE_NATIONAL_ID',
        errorEn: 'This 14-digit Egyptian National ID is already registered to another Coach account.',
        errorAr: 'الرقم القومي المصري ده مسجل بالفعل لحساب مدرب آخر.',
      };
    }
  }

  if (licenseNumber) {
    const licNorm = licenseNumber.trim().toUpperCase();
    const licOwner = rows.find(
      (r) => r.id !== excludeInstructorId && String(r.license_number || '').trim().toUpperCase() === licNorm
    );
    if (licOwner) {
      return {
        conflict: true,
        code: 'DUPLICATE_LICENSE_NUMBER',
        errorEn: 'This Moroor driving license number is already registered to another Coach account.',
        errorAr: 'رقم رخصة القيادة ده مسجل بالفعل لحساب مدرب آخر.',
      };
    }
  }

  return { conflict: false };
}

export function validateSafeMediaUrl(urlRaw: unknown, fallback = ''): { valid: boolean; value: string; errorEn?: string; errorAr?: string } {
  if (urlRaw === undefined || urlRaw === null || urlRaw === '') {
    return { valid: true, value: fallback };
  }
  if (typeof urlRaw !== 'string') {
    return {
      valid: false,
      value: fallback,
      errorEn: 'Media URL must be text.',
      errorAr: 'رابط الصورة يجب أن يكون نصاً صالحاً.',
    };
  }
  const trimmed = urlRaw.trim();
  if (!trimmed) return { valid: true, value: fallback };

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('vbscript:') || lower.startsWith('data:text/')) {
    return {
      valid: false,
      value: fallback,
      errorEn: 'Disallowed media URL scheme.',
      errorAr: 'صيغة رابط الصورة غير مسموح بها أمنياً.',
    };
  }

  const isAllowed =
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/') ||
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(trimmed);

  if (!isAllowed) {
    return {
      valid: false,
      value: fallback,
      errorEn: 'Media URL must use https://, http://, or a valid image upload.',
      errorAr: 'يجب أن يكون رابط الصورة صحيحاً (https أو صورة مرفوعة).',
    };
  }
  return { valid: true, value: trimmed };
}

export async function validateStudentWritePayload(body: any): Promise<{
  valid: boolean;
  status?: number;
  code?: string;
  errorEn?: string;
  errorAr?: string;
  sanitized?: {
    id: string;
    name: string;
    phone: string;
    localPhone: string;
    gender: 'male' | 'female' | null;
    area: string;
    areaAr: string;
    transmission: 'automatic' | 'manual';
    goals: string[];
    idVerified: number;
    onboarded: number;
  };
}> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      valid: false,
      status: 400,
      errorEn: 'Invalid student payload.',
      errorAr: 'بيانات المتدرب غير صالحة.',
    };
  }

  const id = body.id !== undefined ? String(body.id).trim() : `std-${Date.now()}`;
  if (!isValidEntityId(id)) {
    return {
      valid: false,
      status: 400,
      errorEn: 'Invalid student account identifier.',
      errorAr: 'معرف حساب المتدرب غير صالح.',
    };
  }

  const nameCheck = validateEgyptianPersonName(body.name, 'student');
  if (!nameCheck.valid) {
    return { valid: false, status: 400, errorEn: nameCheck.errorEn, errorAr: nameCheck.errorAr };
  }

  const mobileCheck = normalizeEgyptianMobile(body.phone);
  if (!mobileCheck.valid) {
    return { valid: false, status: 400, errorEn: mobileCheck.errorEn, errorAr: mobileCheck.errorAr };
  }

  const isSelfUpdate = Boolean(await db.prepare('SELECT id FROM students WHERE id = ?').get(id));
  const conflict = await findPhoneConflictForRole({
    localPhone: mobileCheck.local,
    targetRole: 'student',
    excludeId: id,
    allowSameRoleSelfUpdate: isSelfUpdate,
  });
  if (conflict.conflict) {
    return {
      valid: false,
      status: 409,
      code: conflict.code,
      errorEn: conflict.errorEn,
      errorAr: conflict.errorAr,
    };
  }

  const genderCheck = validateGenderValue(body.gender, Boolean(body.onboarded));
  if (!genderCheck.valid) {
    return { valid: false, status: 400, errorEn: genderCheck.errorEn, errorAr: genderCheck.errorAr };
  }

  const areaCheck = validateSafeText(body.area || 'New Cairo & 5th Settlement', {
    labelEn: 'Training area',
    labelAr: 'منطقة التدريب',
    required: true,
    minLen: 2,
    maxLen: 160,
  });
  if (!areaCheck.valid) {
    return { valid: false, status: 400, errorEn: areaCheck.errorEn, errorAr: areaCheck.errorAr };
  }

  const areaArCheck = validateSafeText(body.areaAr || areaCheck.value, {
    labelEn: 'Training area (Arabic)',
    labelAr: 'منطقة التدريب',
    required: false,
    maxLen: 160,
  });
  if (!areaArCheck.valid) {
    return { valid: false, status: 400, errorEn: areaArCheck.errorEn, errorAr: areaArCheck.errorAr };
  }

  const transCheck = validateTransmissionValue(body.transmission || 'automatic', false);
  if (!transCheck.valid) {
    return { valid: false, status: 400, errorEn: transCheck.errorEn, errorAr: transCheck.errorAr };
  }

  const rawGoals = Array.isArray(body.goals) ? body.goals.slice(0, 15) : [];
  const cleanGoals: string[] = [];
  for (const g of rawGoals) {
    if (typeof g !== 'string' || hasInjectionRisk(g)) {
      return {
        valid: false,
        status: 400,
        errorEn: 'Training goals contain disallowed characters.',
        errorAr: 'أهداف التدريب تحتوي على رموز غير مسموح بها.',
      };
    }
    const clean = sanitizePlainText(g, 180);
    if (clean) cleanGoals.push(clean);
  }

  return {
    valid: true,
    sanitized: {
      id,
      name: nameCheck.value,
      phone: mobileCheck.e164,
      localPhone: mobileCheck.local,
      gender: genderCheck.value === 'male' || genderCheck.value === 'female' ? genderCheck.value : null,
      area: areaCheck.value,
      areaAr: areaArCheck.value || areaCheck.value,
      transmission: transCheck.value === 'manual' ? 'manual' : 'automatic',
      goals: cleanGoals,
      idVerified: body.idVerified ? 1 : 0,
      onboarded: body.onboarded ? 1 : 0,
    },
  };
}

export async function validateInstructorCreatePayload(
  inst: any,
  opts: { allowSelfUpdate?: boolean } = {}
): Promise<{
  valid: boolean;
  status?: number;
  code?: string;
  errorEn?: string;
  errorAr?: string;
  sanitized?: {
    id: string;
    name: string;
    nameAr: string;
    gender: 'male' | 'female';
    phone: string;
    nationalIdNumber: string;
    licenseNumber: string;
    experienceYears: number;
    vehicleModel: string;
    vehicleYear: number;
    transmission: 'automatic' | 'manual' | 'both';
    locationArea: string;
    bio: string;
    bioAr: string;
    address: string;
    addressAr: string;
    lat: number | null;
    lng: number | null;
    avatar: string;
  };
}> {
  if (!inst || typeof inst !== 'object' || Array.isArray(inst)) {
    return { valid: false, status: 400, errorEn: 'Invalid coach payload.', errorAr: 'بيانات المدرب غير صالحة.' };
  }

  const id = inst.id !== undefined ? String(inst.id).trim() : `inst-${Date.now()}`;
  if (!isValidEntityId(id)) {
    return { valid: false, status: 400, errorEn: 'Invalid coach identifier.', errorAr: 'معرف المدرب غير صالح.' };
  }

  const nameCheck = validateEgyptianPersonName(inst.name, 'coach');
  if (!nameCheck.valid) {
    return { valid: false, status: 400, errorEn: nameCheck.errorEn, errorAr: nameCheck.errorAr };
  }

  const nameArCheck = inst.nameAr
    ? validateEgyptianPersonName(inst.nameAr, 'coach')
    : { valid: true, value: nameCheck.value };
  if (!nameArCheck.valid) {
    return { valid: false, status: 400, errorEn: nameArCheck.errorEn, errorAr: nameArCheck.errorAr };
  }

  const mobileCheck = normalizeEgyptianMobile(inst.phone);
  if (!mobileCheck.valid) {
    return { valid: false, status: 400, errorEn: mobileCheck.errorEn, errorAr: mobileCheck.errorAr };
  }

  const isExistingCoach = Boolean(await db.prepare('SELECT id FROM instructors WHERE id = ?').get(id));
  const phoneConflict = await findPhoneConflictForRole({
    localPhone: mobileCheck.local,
    targetRole: 'coach',
    excludeId: id,
    allowSameRoleSelfUpdate: Boolean(opts.allowSelfUpdate && isExistingCoach),
  });
  if (phoneConflict.conflict) {
    return {
      valid: false,
      status: 409,
      code: phoneConflict.code,
      errorEn: phoneConflict.errorEn,
      errorAr: phoneConflict.errorAr,
    };
  }

  const genderCheck = validateGenderValue(inst.gender, true);
  if (!genderCheck.valid) {
    return { valid: false, status: 400, errorEn: genderCheck.errorEn, errorAr: genderCheck.errorAr };
  }

  const nidCheck = validateEgyptianNationalId(inst.nationalIdNumber, { minAge: 21, maxAge: 70 });
  if (!nidCheck.valid) {
    return { valid: false, status: 400, errorEn: nidCheck.errorEn, errorAr: nidCheck.errorAr };
  }

  const licenseCheck = validateEgyptianLicenseNumber(inst.licenseNumber);
  if (!licenseCheck.valid) {
    return { valid: false, status: 400, errorEn: licenseCheck.errorEn, errorAr: licenseCheck.errorAr };
  }

  const credConflict = await findInstructorCredentialConflict({
    nationalId: nidCheck.value,
    licenseNumber: licenseCheck.value,
    excludeInstructorId: id,
  });
  if (credConflict.conflict) {
    return {
      valid: false,
      status: 409,
      code: credConflict.code,
      errorEn: credConflict.errorEn,
      errorAr: credConflict.errorAr,
    };
  }

  const expCheck = validateExperienceYears(inst.experienceYears ?? 3, nidCheck.age);
  if (!expCheck.valid) {
    return { valid: false, status: 400, errorEn: expCheck.errorEn, errorAr: expCheck.errorAr };
  }

  const vehicleCheck = validateVehicleModel(inst.vehicleModel);
  if (!vehicleCheck.valid) {
    return { valid: false, status: 400, errorEn: vehicleCheck.errorEn, errorAr: vehicleCheck.errorAr };
  }

  const yearCheck = validateVehicleYear(inst.vehicleYear ?? 2024);
  if (!yearCheck.valid) {
    return { valid: false, status: 400, errorEn: yearCheck.errorEn, errorAr: yearCheck.errorAr };
  }

  const transCheck = validateTransmissionValue(inst.transmission || 'automatic', true);
  if (!transCheck.valid) {
    return { valid: false, status: 400, errorEn: transCheck.errorEn, errorAr: transCheck.errorAr };
  }

  const areaCheck = validateSafeText(inst.locationArea || 'New Cairo & 5th Settlement', {
    labelEn: 'Coverage area',
    labelAr: 'منطقة التدريب',
    required: true,
    minLen: 2,
    maxLen: 160,
  });
  if (!areaCheck.valid) {
    return { valid: false, status: 400, errorEn: areaCheck.errorEn, errorAr: areaCheck.errorAr };
  }

  const bioCheck = validateSafeText(inst.bio || '', {
    labelEn: 'Bio (English)',
    labelAr: 'النبذة التعريفية',
    required: false,
    maxLen: 500,
  });
  if (!bioCheck.valid) {
    return { valid: false, status: 400, errorEn: bioCheck.errorEn, errorAr: bioCheck.errorAr };
  }

  const bioArCheck = validateSafeText(inst.bioAr || '', {
    labelEn: 'Bio (Arabic)',
    labelAr: 'النبذة التعريفية بالعربية',
    required: false,
    maxLen: 500,
  });
  if (!bioArCheck.valid) {
    return { valid: false, status: 400, errorEn: bioArCheck.errorEn, errorAr: bioArCheck.errorAr };
  }

  const addrCheck = validateSafeText(inst.address || '', {
    labelEn: 'Address',
    labelAr: 'العنوان',
    required: false,
    maxLen: 220,
  });
  if (!addrCheck.valid) {
    return { valid: false, status: 400, errorEn: addrCheck.errorEn, errorAr: addrCheck.errorAr };
  }

  const addrArCheck = validateSafeText(inst.addressAr || addrCheck.value, {
    labelEn: 'Address (Arabic)',
    labelAr: 'العنوان بالعربية',
    required: false,
    maxLen: 220,
  });
  if (!addrArCheck.valid) {
    return { valid: false, status: 400, errorEn: addrArCheck.errorEn, errorAr: addrArCheck.errorAr };
  }

  let latVal: number | null = null;
  let lngVal: number | null = null;
  const rawLat = inst.lat ?? inst.coordinates?.lat;
  const rawLng = inst.lng ?? inst.coordinates?.lng;
  if (rawLat !== undefined && rawLat !== null && rawLng !== undefined && rawLng !== null) {
    const coordCheck = validateEgyptCoordinates(rawLat, rawLng);
    if (!coordCheck.valid) {
      return { valid: false, status: 400, errorEn: coordCheck.errorEn, errorAr: coordCheck.errorAr };
    }
    latVal = coordCheck.value.lat;
    lngVal = coordCheck.value.lng;
  }

  const avatarCheck = validateSafeMediaUrl(inst.avatar);
  if (!avatarCheck.valid) {
    return { valid: false, status: 400, errorEn: avatarCheck.errorEn, errorAr: avatarCheck.errorAr };
  }

  return {
    valid: true,
    sanitized: {
      id,
      name: nameCheck.value,
      nameAr: nameArCheck.value || nameCheck.value,
      gender: genderCheck.value === 'female' ? 'female' : 'male',
      phone: mobileCheck.e164,
      nationalIdNumber: nidCheck.value,
      licenseNumber: licenseCheck.value,
      experienceYears: expCheck.value,
      vehicleModel: vehicleCheck.value,
      vehicleYear: yearCheck.value,
      transmission: transCheck.value,
      locationArea: areaCheck.value,
      bio: bioCheck.value,
      bioAr: bioArCheck.value,
      address: addrCheck.value,
      addressAr: addrArCheck.value || addrCheck.value,
      lat: latVal,
      lng: lngVal,
      avatar: avatarCheck.value,
    },
  };
}
