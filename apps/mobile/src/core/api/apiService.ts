import type { LoaderOption } from '../client/loadingStore';
import {
  Instructor,
  StudentPackagePass,
  RejectionLogRecord,
  DisputeRecord,
  EscrowLedgerEntry,
  AtomicBookingRequest,
  AtomicBookingResponse,
  SessionStatus,
  PaymentTransaction,
  PaymentProcessRequest,
  PaymentProcessResponse,
  CoursePackage,
  TrainingCenter,
  CenterBookingRequest,
  PartnerNotification,
  CenterProposedSlot,
  PlatformSettings,
  WhatsappOutboundLog,
  CenterPackagePriceConfig,
  CenterUser,
  CenterUserRole,
  CenterPackage,
  InstructorAssignedPackage,
  PackageLearnItem,
} from '../types';
import { apiFetch, endSession, getSessionToken, parseApiJson, resolveApiUrl, startSession } from './apiBase';
import { errorText } from '../utils/errorText';

function encodePathId(value: string): string {
  return encodeURIComponent(String(value || '').trim());
}

function enrichCenterApiError<T extends { success?: boolean; error?: string; errorAr?: string }>(
  res: Response,
  data: T,
  method: string,
  path: string
): T {
  const errText = String(data?.error || '').toLowerCase();
  if (res.status === 404 && errText.includes('api endpoint not found')) {
    const targetUrl = resolveApiUrl(path);
    return {
      ...data,
      success: false,
      error: `API endpoint not found (${method} ${targetUrl}). The backend server responding to this URL is running an older version without this route—republish/restart that server or update Account Switcher → Backend Server URL.`,
      errorAr: `نقطة الربط غير موجودة (${method} ${targetUrl}). السيرفر المتصل به التطبيق يعمل بنسخة قديمة لا تحتوي على هذا المسار — يرجى إعادة نشر/تشغيل السيرفر أو تحديث رابط السيرفر من إعدادات الحساب.`,
    };
  }
  return data;
}

const jsonHeaders = (withBody: boolean): Record<string, string> => (withBody ? { 'Content-Type': 'application/json' } : {});
/** The server knows who is calling from the session, so no role or centre is sent. */
function buildCenterHeaders(_actorRole: string, _centerId?: string, includeJsonContentType = false): Record<string, string> {
  return jsonHeaders(includeJsonContentType);
}

export interface AccountInfo {
  success: boolean;
  accountType?: 'student' | 'instructor' | 'admin' | 'center_user' | 'new';
  id?: string;
  name?: string;
  student?: any;
  instructor?: Instructor;
  error?: string;
  errorAr?: string;
}
type Result<T = {}> = { success: boolean; error?: string; errorAr?: string; code?: string } & Partial<T>;

/** One request, one answer. Network trouble becomes a readable message instead of a crash. */
async function call<T = {}>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, loading?: LoaderOption): Promise<Result<T>> {
  try {
    const res = await apiFetch(path, { ...loading, method, headers: jsonHeaders(body !== undefined), ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
    const data = await parseApiJson(res);
    return Array.isArray(data) ? ({ success: res.ok, items: data } as any) : { ...data, success: res.ok && data?.success !== false };
  } catch (e: any) {
    return { success: false, error: 'Could not reach Drevo. Check your internet and try again.', errorAr: 'تعذر الاتصال بدريفو. تحقق من الإنترنت وحاول مرة أخرى.' } as Result<T>;
  }
}

export interface FinanceTotals { collectedEgp: number; keptForLessonsEgp: number; settledEgp: number; refundedEgp: number }
export interface OpenTime { label: string; shiftId: 'morning' | 'evening' | 'night'; open: boolean; reason?: 'past' | 'off' | 'taken' }

export const ApiService = {
  // --- Account and session
  getMe: () => call<AccountInfo>('GET', '/api/auth/me') as Promise<AccountInfo>,
  async signOut(deviceToken?: string): Promise<void> {
    if (getSessionToken()) await call('POST', '/api/auth/logout', { deviceToken }, { loader: true });
    await endSession();
  },
  async adminLogin(email: string, password: string, code: string) {
    const r = await call<{ token: string; admin: { id: string; name: string } }>('POST', '/api/admin/auth/login', { email, password, code });
    if (r.success && r.token) await startSession(r.token, 'visit');
    return r;
  },
  async changePassword(currentPassword: string, newPassword: string) {
    const r = await call<{ token: string }>('POST', '/api/auth/change-password', { currentPassword, newPassword });
    if (r.success && r.token) await startSession(r.token, 'visit');
    return r;
  },
  async deleteAccount() {
    const r = await call('DELETE', '/api/account', { confirm: true });
    if (r.success) await endSession();
    return r;
  },
  async getMyLessons(): Promise<any[] | null> {
    const r = await call<{ items: any[] }>('GET', '/api/sessions');
    return r.success ? r.items ?? [] : null;
  },
  getPaymentCapabilities: () => call<{ testMode: boolean; methods: Record<'instapay' | 'paymob_card' | 'vodafone_cash' | 'fawry', boolean>; instapayIpa: string }>('GET', '/api/payments/capabilities'),
  sendReport: (reason: string, sessionId?: string) => call<{ messageEn: string; messageAr: string }>('POST', '/api/reports', { reason, sessionId }),

  // --- Administrator
  getFinanceDesk: () => call<{ totals: FinanceTotals; paymentsToReview: any[]; payouts: any[]; refunds: any[]; bankAccounts: any[]; centerEarnings: any[] }>('GET', '/api/admin/finance'),
  reviewPayment: (id: string, action: 'confirm' | 'reject') => call('POST', `/api/admin/payments/${encodePathId(id)}/${action}`),
  handlePayout: (id: string, action: 'approve' | 'complete' | 'reject', reference?: string) => call('POST', `/api/admin/payouts/${encodePathId(id)}`, { action, reference }),
  handleRefund: (id: string, action: 'paid' | 'reject', reference?: string) => call('POST', `/api/admin/refunds/${encodePathId(id)}`, { action, reference }),
  verifyBankAccount: (instructorId: string, iban: string) => call('POST', `/api/admin/bank-accounts/${encodePathId(instructorId)}/verify`, { iban }),
  getUserReports: async () => (await call<{ items: any[] }>('GET', '/api/admin/reports')).items ?? null,
  getAuditLog: async () => (await call<{ items: any[] }>('GET', '/api/admin/audit-log')).items ?? null,
  getDeliveryStatus: async () => { const r = await call<{ waiting: number; failed: number; sms: any[] }>('GET', '/api/admin/delivery'); return r.success ? r : null; },

  async getHealth() {
    try {
      const res = await apiFetch('/api/health');
      const data = await parseApiJson(res);
      if (!res.ok) {
        return {
          status: 'error',
          databaseConnected: false,
          error: data?.error || `Health check failed (HTTP ${res.status})`,
        };
      }
      return data;
    } catch (e: any) {
      console.warn('API health check failed:', errorText(e));
      return { status: 'error', databaseConnected: false, error: e?.message || 'Backend unreachable' };
    }
  },

  async getStats() {
    try {
      const res = await apiFetch('/api/stats');
      if (!res.ok) throw new Error('Stats fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getInstructors(filters?: {
    area?: string;
    areaAr?: string;
    areas?: string;
    studentId?: string;
    transmission?: string;
    audience?: 'student' | 'admin' | 'center';
    studentGender?: string;
    instructorGender?: string;
  }): Promise<Instructor[] | null> {
    try {
      const params = new URLSearchParams();
      if (filters?.area) params.set('area', filters.area);
      if (filters?.areaAr) params.set('areaAr', filters.areaAr);
      if (filters?.areas) params.set('areas', filters.areas);
      if (filters?.studentId) params.set('studentId', filters.studentId);
      if (filters?.transmission) params.set('transmission', filters.transmission);
      if (filters?.audience) params.set('audience', filters.audience);
      if (filters?.studentGender) params.set('studentGender', filters.studentGender);
      if (filters?.instructorGender) params.set('instructorGender', filters.instructorGender);
      const qs = params.toString();
      const res = await apiFetch(`/api/instructors${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error('Instructors fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getPackagePass(): Promise<StudentPackagePass | null> {
    try {
      const res = await apiFetch('/api/package-pass');
      if (!res.ok) throw new Error('Package pass fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  cancelSession: (record: RejectionLogRecord) => call<{ penaltyAppliedEgp: number; studentCompensationEgp: number }>('POST', '/api/sessions/cancel-reject', { record }),

  reviewCancellation: (id: string, action: 'uphold_fine' | 'waive_fine') => call('POST', `/api/cancellations/${encodePathId(id)}/review`, { action }),

  async resolveDispute(id: string, action: 'refund' | 'dismiss'): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/disputes/${id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async getCancellations(): Promise<RejectionLogRecord[] | null> {
    try {
      const res = await apiFetch('/api/cancellations');
      if (!res.ok) throw new Error('Cancellations fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getDisputes(): Promise<DisputeRecord[] | null> {
    try {
      const res = await apiFetch('/api/disputes');
      if (!res.ok) throw new Error('Disputes fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getLedgerEntries(passId?: string): Promise<EscrowLedgerEntry[] | null> {
    try {
      const url = passId ? `/api/ledger/${passId}` : '/api/ledger';
      const res = await apiFetch(url);
      if (!res.ok) throw new Error('Ledger fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async bookAtomicPackage(request: AtomicBookingRequest): Promise<AtomicBookingResponse> {
    try {
      const res = await apiFetch('/api/bookings/atomic-package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const data = await res.json();
      return data;
    } catch (e: any) {
      return {
        success: false,
        messageEn: e.message || 'Network error during atomic booking',
        messageAr: 'خطأ في الاتصال أثناء تأكيد الحجز',
      };
    }
  },

  updateSessionStatus: (sessionId: string, status: SessionStatus | 'no_show', coachNotes?: string, skillScores?: Record<string, number>) => call('POST', `/api/sessions/${encodePathId(sessionId)}/update-status`, { status, coachNotes, skillScores }),

  studentCancelSession: (sessionId: string, payload: { reason: string }) => call<{ creditRestored: boolean; refundRequestedEgp: number; policy: any }>('POST', `/api/sessions/${encodePathId(sessionId)}/student-cancel`, payload),

  studentRescheduleSession: (sessionId: string, payload: { newDate: string; isoDate?: string; newTime: string }) => call<{ policy: any }>('POST', `/api/sessions/${encodePathId(sessionId)}/student-reschedule`, payload),

  /** `attemptKey` stays the same when one attempt is sent again, so a double tap or a retry never charges twice. */
  async processPayment(request: PaymentProcessRequest, attemptKey: string): Promise<PaymentProcessResponse> {
    try {
      const { priceEgp: _server, studentId: _session, ...order } = request;
      const res = await apiFetch('/api/payments/process', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': attemptKey }, body: JSON.stringify(order) });
      return await parseApiJson(res);
    } catch (e: any) {
      return {
        success: false, gatewayStatus: 'unknown',
        messageEn: 'We could not confirm your payment. Check your bookings before you try again.', messageAr: 'لم نتمكن من تأكيد الدفع. راجع حجوزاتك قبل المحاولة مرة أخرى.',
      };
    }
  },

  async getPayments(): Promise<PaymentTransaction[] | null> {
    try {
      const res = await apiFetch('/api/payments');
      if (!res.ok) throw new Error('Payments fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getPaymentStatus(paymentId: string): Promise<{
    success: boolean;
    id?: string;
    referenceCode?: string;
    gatewayStatus?: string;
    gatewayMode?: 'live_paymob' | 'live_fawry' | 'live_instapay' | 'sandbox_escrow';
    gatewayProvider?: string;
    paidAt?: string;
  } | null> {
    try {
      const res = await apiFetch(`/api/payments/${paymentId}/status`);
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async createInstructor(instructor: Partial<Instructor>): Promise<boolean> {
    const res = await this.createInstructorWithResult(instructor);
    return res.success;
  },

  async createInstructorWithResult(
    instructor: Partial<Instructor>
  ): Promise<{ success: boolean; id?: string; instructor?: Instructor; code?: string; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch('/api/instructors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(instructor),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        return {
          success: false,
          code: data.code,
          error: data.error || 'Could not submit coach registration',
          errorAr: data.errorAr || data.error || 'تعذر تسجيل حساب المدرب',
        };
      }
      if (data.token) await startSession(data.token, 'device');
      return { success: true, id: data.id, instructor: data.instructor };
    } catch (e: any) {
      return {
        success: false,
        error: e?.message || 'Could not reach the Drevo backend server to register coach.',
        errorAr: 'تعذر الاتصال بخادم دريفو لتسجيل حساب المدرب في قاعدة البيانات.',
      };
    }
  },

  async updateInstructorProfile(
    id: string,
    payload: Partial<Instructor>
  ): Promise<{ success: boolean; instructor?: Instructor; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/instructors/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        return {
          success: false,
          error: data.error || 'Failed to update instructor profile',
          errorAr: data.errorAr || data.error || 'تعذر تحديث ملف الكابتن',
        };
      }
      return { success: true, instructor: data.instructor };
    } catch (e: any) {
      return {
        success: false,
        error: e?.message || 'Could not reach the Drevo backend server to update coach profile.',
        errorAr: 'تعذر الاتصال بخادم دريفو لتحديث ملف الكابتن.',
      };
    }
  },

  async updateInstructorStatus(id: string, status: string, verified?: boolean, notes?: string): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/instructors/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, verified, notes }),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async updateInstructorSchedule(
    id: string,
    schedule: {
      workingHours?: any[];
      availableSlots?: any[];
      sessionDurationMinutes?: number;
    }
  ): Promise<{ success: boolean; workingHours?: any[]; availableSlots?: any[]; sessionDurationMinutes?: number }> {
    try {
      const res = await apiFetch(`/api/instructors/${id}/schedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule),
      });
      if (!res.ok) return { success: false };
      return await res.json();
    } catch (e) {
      return { success: false };
    }
  },

  async getRecommendations(filters?: {
    area?: string;
    areaAr?: string;
    areas?: string;
    studentId?: string;
    day?: string;
    date?: string;
    shift?: string;
    time?: string;
    transmission?: string;
    studentGender?: string;
    instructorGender?: string;
  }): Promise<any | null> {
    try {
      const params = new URLSearchParams();
      if (filters?.area) params.set('area', filters.area);
      if (filters?.areaAr) params.set('areaAr', filters.areaAr);
      if (filters?.areas) params.set('areas', filters.areas);
      if (filters?.studentId) params.set('studentId', filters.studentId);
      if (filters?.day) params.set('day', filters.day);
      if (filters?.date) params.set('date', filters.date);
      if (filters?.shift) params.set('shift', filters.shift);
      if (filters?.time) params.set('time', filters.time);
      if (filters?.transmission) params.set('transmission', filters.transmission);
      if (filters?.studentGender) params.set('studentGender', filters.studentGender);
      if (filters?.instructorGender) params.set('instructorGender', filters.instructorGender);
      const qs = params.toString();
      const res = await apiFetch(`/api/recommendations${qs ? `?${qs}` : ''}`);
      if (!res.ok) return null;
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async deleteInstructor(id: string): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/instructors/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async checkPhoneEligibility(
    phone: string,
    intentRole: 'student' | 'coach',
    flow: 'register' | 'login' = 'register'
  ): Promise<{
    success: boolean;
    allowed: boolean;
    code?: string;
    ownerRole?: 'student' | 'coach';
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/auth/check-phone', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, intentRole, flow }),
      });
      const data = await parseApiJson(res);
      return {
        ...data,
        allowed: res.ok && Boolean(data.allowed ?? data.eligible ?? data.success),
      };
    } catch (e: any) {
      return {
        success: false,
        allowed: false,
        error: e?.message || 'Could not reach the Drevo backend server to verify phone number.',
        errorAr: 'تعذر الاتصال بخادم دريفو للتحقق من رقم الموبايل.',
      };
    }
  },

  async sendSmsOtp(
    phone: string,
    opts?: { intentRole?: 'student' | 'coach'; flow?: 'register' | 'login' }
  ): Promise<{
    success: boolean;
    provider?: string;
    deliveryMode?: 'live_gateway' | 'sandbox';
    gatewayMessageId?: string;
    testOtpCode?: string;
    carrier?: string;
    message?: string;
    messageAr?: string;
    code?: string;
    ownerRole?: 'student' | 'coach';
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/sms/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          ...(opts?.intentRole ? { intentRole: opts.intentRole } : {}),
          ...(opts?.flow ? { flow: opts.flow } : {}),
        }),
      });
      return await parseApiJson(res);
    } catch (e: any) {
      return {
        success: false,
        message: e?.message || 'Could not reach the Drevo backend server to send OTP.',
        error: e?.message || 'Could not reach the Drevo backend server to send OTP.',
        errorAr: 'تعذر الاتصال بخادم دريفو لإرسال رمز التحقق.',
      };
    }
  },

  async verifySmsOtp(
    phone: string,
    otpCode: string
  ): Promise<{ success: boolean; verified?: boolean; accountType?: 'student' | 'instructor' | 'new'; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch('/api/sms/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otpCode }),
      });
      const data = await parseApiJson(res);
      if (res.ok && data?.token) await startSession(data.token, 'device');
      return data;
    } catch (e: any) {
      return {
        success: false,
        error: e?.message || 'Could not reach the Drevo backend server to verify OTP.',
        errorAr: 'تعذر الاتصال بخادم دريفو للتحقق من الرمز.',
      };
    }
  },

  async saveStudentWithResult(student: any): Promise<{
    success: boolean;
    student?: any;
    code?: string;
    ownerRole?: 'student' | 'coach';
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(student),
      });
      const data = await parseApiJson(res);
      if (!res.ok) {
        return {
          success: false,
          code: data?.code,
          ownerRole: data?.ownerRole,
          error: data?.error || 'Could not save student profile.',
          errorAr: data?.errorAr || 'تعذر حفظ بيانات المتدرب.',
        };
      }
      if (data?.token) await startSession(data.token, 'device');
      return { success: true, ...data };
    } catch (e: any) {
      return {
        success: false,
        error: e?.message || 'Could not reach the Drevo backend server to save student profile.',
        errorAr: 'تعذر الاتصال بخادم دريفو لحفظ بيانات المتدرب.',
      };
    }
  },

  async saveStudent(student: any): Promise<boolean> {
    const res = await this.saveStudentWithResult(student);
    return res.success;
  },

  async getStudents(): Promise<any[] | null> {
    try {
      const res = await apiFetch('/api/students');
      if (!res.ok) throw new Error('Students fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getPlatformSettings(): Promise<PlatformSettings | null> {
    try {
      const res = await apiFetch('/api/platform-settings');
      if (!res.ok) throw new Error('Platform settings fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async updatePlatformSettings(
    payload: Partial<PlatformSettings>
  ): Promise<{ success: boolean; pricingDisplayMode?: PlatformSettings['pricingDisplayMode']; centerSlaSeconds?: number }> {
    try {
      const res = await apiFetch('/api/platform-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e) {
      return { success: false };
    }
  },

  async getPackages(activeOnly?: boolean, region?: string): Promise<CoursePackage[] | null> {
    try {
      const params = new URLSearchParams();
      if (activeOnly) params.set('activeOnly', 'true');
      if (region && region !== 'all') params.set('region', region);
      const qs = params.toString();
      const res = await apiFetch(`/api/packages${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error('Packages fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async savePackage(pkg: Partial<CoursePackage>): Promise<{ success: boolean; id?: string }> {
    try {
      const res = await apiFetch('/api/packages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pkg),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false };
    }
  },

  async updatePackage(id: string, updates: Partial<CoursePackage>): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/packages/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async deletePackage(id: string): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/packages/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  // --- Dynamic Earnings & Platform Commission API ---
  async getInstructorEarnings(instructorId: string): Promise<any | null> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/earnings`);
      if (!res.ok) throw new Error('Earnings fetch failed');
      return await res.json();
    } catch (e) {
      console.warn('Earnings fetch error:', errorText(e));
      return null;
    }
  },

  async getInstructorTransfers(instructorId: string): Promise<any[] | null> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/transfers`);
      if (!res.ok) throw new Error('Transfers fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async requestInstructorPayout(
    instructorId: string,
    payload: {
      amountEgp: number;
      method: string;
      bankName?: string;
      accountNumber?: string;
      iban?: string;
      instapayIpa?: string;
    }
  ): Promise<{ success: boolean; messageEn?: string; messageAr?: string; error?: string; errorAr?: string; newAvailableBalanceEgp?: number }> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/payout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getInstructorBankAccount(instructorId: string): Promise<any | null> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/bank-account`);
      if (!res.ok) throw new Error('Bank account fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async saveInstructorBankAccountWithResult(
    instructorId: string,
    account: any
  ): Promise<{ success: boolean; bankAccount?: any; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/bank-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(account),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          error: data?.error || 'Failed to save bank account details.',
          errorAr: data?.errorAr || 'تعذر حفظ بيانات الحساب البنكي.',
        };
      }
      return { success: true, ...data };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error updating bank account.' };
    }
  },

  async saveInstructorBankAccount(instructorId: string, account: any): Promise<boolean> {
    const res = await this.saveInstructorBankAccountWithResult(instructorId, account);
    return res.success;
  },

  // --- Rating & Review System API ---
  async getInstructorRatings(instructorId: string): Promise<any | null> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/ratings`);
      if (!res.ok) throw new Error('Ratings fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async submitInstructorRating(
    instructorId: string,
    ratingData: {
      sessionId?: string;
      sessionNumber?: number;
      packagePassId?: string;
      studentId?: string;
      studentName?: string;
      rating: number;
      tags: string[];
      comment: string;
    }
  ): Promise<{
    success: boolean;
    error?: string;
    errorAr?: string;
    sessionNumber?: number;
    packagePassId?: string;
    newAverageRating?: number;
    newReviewsCount?: number;
  }> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/ratings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(ratingData),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  },

  async shareSessionLiveLocation(
    sessionId: string,
    payload: {
      lat: number;
      lng: number;
      sharingEnabled?: boolean;
      studentId?: string;
      studentName?: string;
      pickupLocation?: string;
    }
  ): Promise<{
    success: boolean;
    lat?: number;
    lng?: number;
    updatedAt?: string;
    mapUrl?: string;
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch(`/api/sessions/${sessionId}/live-location`, {
        loader: false, // quiet: nobody waits for this
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  },

  getOpenTimes: (instructorId: string, isoDate: string, durationMinutes: number) =>
    call<{ times: OpenTime[] }>('GET', `/api/instructors/${encodePathId(instructorId)}/open-times?date=${isoDate}&duration=${durationMinutes}`),
  async getInstructorAvailabilitySnapshot(instructorId: string): Promise<{
    instructorId: string;
    workingHours: any[];
    availableSlots: any[];
    bookedSessions: Array<{ id: string; date: string; dayKey: string; timeSlot: string; pickupLocation: string; status: string; sessionNumber?: number }>;
    blockedSlots: Array<{ slotKey: string; date: string; dayKey: string; timeSlot: string; reason?: string }>;
  } | null> {
    try {
      const res = await apiFetch(`/api/instructors/${instructorId}/availability-check`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  async getNextSlotRequests(filters?: { instructorId?: string; centerId?: string }): Promise<any[]> {
    try {
      const params = new URLSearchParams();
      if (filters?.instructorId) params.set('instructorId', filters.instructorId);
      if (filters?.centerId) params.set('centerId', filters.centerId);
      const qs = params.toString();
      const res = await apiFetch(`/api/next-slot-requests${qs ? `?${qs}` : ''}`);
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  },

  async scheduleNextPackageLesson(payload: {
    packagePassId?: string;
    sessionNumber?: number;
    date: string;
    isoDate?: string;
    timeSlot: string;
    pickupLocation?: string;
    pickupLocationAr?: string;
    targetFocus?: string;
    targetFocusAr?: string;
    studentId?: string;
    studentName?: string;
    studentPhone?: string;
  }): Promise<{
    success: boolean;
    conflictType?: string;
    sessionId?: string;
    sessionNumber?: number;
    status?: 'requested' | 'confirmed';
    scheduledDate?: string;
    scheduledTime?: string;
    sessions?: any[];
    messageEn?: string;
    messageAr?: string;
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/bookings/schedule-next', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  },

  respondNextLessonSlot: (payload: { sessionId?: string; packagePassId?: string; sessionNumber?: number; instructorId?: string; action: 'confirm' | 'decline'; reason?: string }) =>
    call<{ status: string; sessions: any[]; messageEn: string; messageAr: string }>('POST', '/api/bookings/respond-next-slot', payload),

  // --- Real-Time Meeting Point Messaging API ---
  async getBookingMessages(bookingId: string): Promise<any[] | null> {
    try {
      const res = await apiFetch(`/api/messages/${bookingId}`);
      if (!res.ok) throw new Error('Messages fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async sendBookingMessage(
    bookingId: string,
    messageData: {
      senderRole: 'student' | 'instructor' | 'center_driver' | 'center_manager';
      senderName: string;
      messageText: string;
      messageType?: 'text' | 'landmark_pickup' | 'arrival_notice' | 'gps_pin';
      meetingPointName?: string;
      lat?: number;
      lng?: number;
      recipientRole?: 'student' | 'instructor' | 'center_driver' | 'center_manager';
      recipientId?: string;
      requestId?: string;
      driverId?: string;
      centerId?: string;
      studentId?: string;
    }
  ): Promise<any | null> {
    try {
      const res = await apiFetch(`/api/messages/${bookingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(messageData),
      });
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  // --- Emergency SOS Safety & Roadside Dispatch API ---
  async triggerEmergencySos(data: {
    studentId?: string;
    studentName?: string;
    studentPhone?: string;
    instructorId?: string;
    instructorName?: string;
    lat?: number;
    lng?: number;
    accuracyMeters?: number;
    locationAddress?: string;
    locationAddressAr?: string;
    emergencyType?: string;
    roadsideServiceCalled?: string;
    roadsideServicePhone?: string;
  }): Promise<any | null> {
    try {
      const res = await apiFetch('/api/emergency/sos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      return await res.json();
    } catch (e) {
      console.error('Failed to trigger emergency SOS:', errorText(e));
      return null;
    }
  },

  async resolveEmergencySos(id: string): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/emergency/sos/${id}/resolve`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  // --- Training Center Authentication & Sub-Users API ---
  getCenterMe: () => call<{ user: CenterUser; center: TrainingCenter }>('GET', '/api/center/auth/me'),
  async loginCenterUser(
    username: string,
    password: string
  ): Promise<{
    success: boolean;
    token?: string;
    user?: CenterUser;
    center?: TrainingCenter;
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/center/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await parseApiJson(res);
      if (data?.success && data?.token) await startSession(data.token, 'visit');
      return data;
    } catch (e: any) {
      return { success: false, error: e?.message || 'Center sign-in failed.' };
    }
  },

  async getCenterUsers(
    centerId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<CenterUser[] | null> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/users`, {
        headers: buildCenterHeaders(actorRole, centerId),
      });
      if (!res.ok) throw new Error('Center users fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async createCenterUser(
    centerId: string,
    payload: { username: string; password: string; displayName?: string; role: CenterUserRole },
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; user?: CenterUser; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/users`, {
        method: 'POST',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  },

  async deleteCenterUser(
    centerId: string,
    userId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/users/${userId}`, {
        method: 'DELETE',
        headers: buildCenterHeaders(actorRole, centerId),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message };
    }
  },

  // --- Multi-Tenant Training Centers & Partner Management API ---
  async registerTrainingCenter(
    payload: Partial<TrainingCenter> & {
      adminAccount?: { username: string; password: string; displayName?: string };
    },
    actorRole: 'admin' | 'center' = 'center'
  ): Promise<{ success: boolean; center?: TrainingCenter; centerAdminUser?: CenterUser; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch('/api/centers/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getTrainingCenters(filters?: { status?: string; area?: string; transmission?: string; service?: string }): Promise<TrainingCenter[] | null> {
    try {
      const params = new URLSearchParams();
      if (filters?.status) params.set('status', filters.status);
      if (filters?.area) params.set('area', filters.area);
      if (filters?.transmission) params.set('transmission', filters.transmission);
      if (filters?.service) params.set('service', filters.service);
      const qs = params.toString();
      const res = await apiFetch(`/api/centers${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error('Centers fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async updateTrainingCenterProfile(
    centerId: string,
    payload: Partial<TrainingCenter>,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; center?: TrainingCenter; error?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}`, {
        method: 'PUT',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async adminUpdateTrainingCenter(
    centerId: string,
    payload: {
      status?: string;
      adminNotes?: string;
      basePriceEgp?: number;
      commissionRate?: number;
      packagePricing?: Record<string, CenterPackagePriceConfig>;
      agreementTerms?: string;
      logoUrl?: string;
      name?: string;
      nameAr?: string;
      locationArea?: string;
      locationAreaAr?: string;
      address?: string;
      addressAr?: string;
      coordinates?: { lat: number; lng: number };
      points?: Array<{
        id: string;
        nameEn: string;
        nameAr: string;
        addressEn: string;
        addressAr: string;
        coordinates: { lat: number; lng: number };
      }>;
      sessionDurationMinutes?: number;
    }
  ): Promise<{ success: boolean; center?: TrainingCenter; error?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/admin`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getCenterDrivers(
    centerId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<Instructor[] | null> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/drivers`, {
        headers: buildCenterHeaders(actorRole, centerId),
      });
      if (!res.ok) throw new Error('Center drivers fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async addCenterDriver(
    centerId: string,
    driver: Partial<Instructor> & { existingInstructorId?: string; shifts?: string[] },
    actorRole: 'admin' | 'center_manager' = 'admin'
  ): Promise<{ success: boolean; driver?: Instructor; center?: TrainingCenter; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/drivers`, {
        method: 'POST',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(driver),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async updateCenterDriver(
    centerId: string,
    driverId: string,
    updates: Partial<Instructor>,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; driver?: Instructor; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/drivers/${driverId}`, {
        method: 'PUT',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(updates),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteCenterDriver(
    centerId: string,
    driverId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; deletedId?: string; error?: string; errorAr?: string }> {
    const cid = encodePathId(centerId);
    const did = encodePathId(driverId);
    if (!cid || !did) {
      return {
        success: false,
        error: 'Missing center or instructor ID.',
        errorAr: 'معرف المركز أو المدرب غير متوفر.',
      };
    }
    const path = `/api/centers/${cid}/drivers/${did}`;
    try {
      const res = await apiFetch(path, {
        method: 'DELETE',
        headers: buildCenterHeaders(actorRole, centerId),
      });
      const data = await parseApiJson(res);
      return enrichCenterApiError(res, data, 'DELETE', path);
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getCenterPackages(
    centerId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<CenterPackage[] | null> {
    const cid = encodePathId(centerId);
    if (!cid) return null;
    try {
      const res = await apiFetch(`/api/centers/${cid}/packages`, {
        headers: buildCenterHeaders(actorRole, centerId),
      });
      if (!res.ok) throw new Error('Center packages fetch failed');
      return await parseApiJson(res);
    } catch {
      return null;
    }
  },

  async createCenterPackage(
    centerId: string,
    payload: {
      title?: string;
      titleAr?: string;
      description?: string;
      descriptionAr?: string;
      sessionDurationMinutes: number;
      sessionsCount: number;
      priceEgp: number;
      learnItems: PackageLearnItem[];
      transmission?: 'both' | 'automatic' | 'manual';
      active?: boolean;
    },
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; package?: CenterPackage; error?: string; errorAr?: string }> {
    const cid = encodePathId(centerId);
    if (!cid) {
      return {
        success: false,
        error: 'Missing training center ID. Please sign in to your center again.',
        errorAr: 'معرف المركز غير متوفر. يرجى تسجيل الدخول للمركز مرة أخرى.',
      };
    }
    const path = `/api/centers/${cid}/packages`;
    try {
      const res = await apiFetch(path, {
        method: 'POST',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(payload),
      });
      const data = await parseApiJson(res);
      return enrichCenterApiError(res, data, 'POST', path);
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async updateCenterPackage(
    centerId: string,
    packageId: string,
    payload: Partial<CenterPackage>,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; package?: CenterPackage; error?: string; errorAr?: string }> {
    const cid = encodePathId(centerId);
    const pid = encodePathId(packageId);
    if (!cid || !pid) {
      return {
        success: false,
        error: 'Missing center or package ID.',
        errorAr: 'معرف المركز أو الباقة غير متوفر.',
      };
    }
    const path = `/api/centers/${cid}/packages/${pid}`;
    try {
      const res = await apiFetch(path, {
        method: 'PUT',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify(payload),
      });
      const data = await parseApiJson(res);
      return enrichCenterApiError(res, data, 'PUT', path);
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async deleteCenterPackage(
    centerId: string,
    packageId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; deletedId?: string; error?: string; errorAr?: string }> {
    const cid = encodePathId(centerId);
    const pid = encodePathId(packageId);
    if (!cid || !pid) {
      return {
        success: false,
        error: 'Missing center or package ID.',
        errorAr: 'معرف المركز أو الباقة غير متوفر.',
      };
    }
    const path = `/api/centers/${cid}/packages/${pid}`;
    try {
      const res = await apiFetch(path, {
        method: 'DELETE',
        headers: buildCenterHeaders(actorRole, centerId),
      });
      const data = await parseApiJson(res);
      return enrichCenterApiError(res, data, 'DELETE', path);
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getCenterDriverPackages(
    centerId: string,
    driverId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<InstructorAssignedPackage[] | null> {
    const cid = encodePathId(centerId);
    const did = encodePathId(driverId);
    if (!cid || !did) return null;
    try {
      const res = await apiFetch(`/api/centers/${cid}/drivers/${did}/packages`, {
        headers: buildCenterHeaders(actorRole, centerId),
      });
      if (!res.ok) return null;
      const data = await parseApiJson(res);
      return Array.isArray(data?.packages) ? data.packages : null;
    } catch {
      return null;
    }
  },

  async saveCenterDriverPackages(
    centerId: string,
    driverId: string,
    assignments: Array<{
      packageId: string;
      enabled?: boolean;
      resetToDefault?: boolean;
      customTitle?: string | null;
      customTitleAr?: string | null;
      customSessionDurationMinutes?: number | null;
      customSessionsCount?: number | null;
      customPriceEgp?: number | null;
      customLearnItems?: PackageLearnItem[] | null;
    }>,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<{ success: boolean; packages?: InstructorAssignedPackage[]; error?: string; errorAr?: string }> {
    const cid = encodePathId(centerId);
    const did = encodePathId(driverId);
    if (!cid || !did) {
      return {
        success: false,
        error: 'Missing center or instructor ID.',
        errorAr: 'معرف المركز أو المدرب غير متوفر.',
      };
    }
    const path = `/api/centers/${cid}/drivers/${did}/packages`;
    try {
      const res = await apiFetch(path, {
        method: 'PUT',
        headers: buildCenterHeaders(actorRole, centerId, true),
        body: JSON.stringify({ assignments }),
      });
      const data = await parseApiJson(res);
      return enrichCenterApiError(res, data, 'PUT', path);
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getInstructorPackagesResult(
    instructorId: string
  ): Promise<{
    ok: boolean;
    packages: InstructorAssignedPackage[];
    error?: string;
    errorAr?: string;
  }> {
    const iid = encodePathId(instructorId);
    if (!iid) {
      return {
        ok: false,
        packages: [],
        error: 'Missing instructor ID.',
        errorAr: 'معرف المدرب غير متوفر.',
      };
    }
    const path = `/api/instructors/${iid}/packages`;
    try {
      const res = await apiFetch(path);
      const rawData = await parseApiJson<any>(res);
      const data = enrichCenterApiError(res, rawData, 'GET', path);
      if (!res.ok) {
        return {
          ok: false,
          packages: [],
          error: data?.error || `Failed to load instructor packages (HTTP ${res.status}).`,
          errorAr: data?.errorAr || `تعذر تحميل باقات المدرب (HTTP ${res.status}).`,
        };
      }
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.packages)
        ? data.packages
        : [];
      return { ok: true, packages: list };
    } catch (e: any) {
      return {
        ok: false,
        packages: [],
        error: e?.message || 'Failed to load instructor packages.',
        errorAr: 'تعذر الاتصال بالسيرفر لتحميل باقات المدرب.',
      };
    }
  },

  async getInstructorPackages(instructorId: string): Promise<InstructorAssignedPackage[] | null> {
    const res = await this.getInstructorPackagesResult(instructorId);
    return res.ok ? res.packages : null;
  },

  async getCenterBookings(
    centerId: string,
    actorRole: 'center_manager' | 'admin' = 'center_manager'
  ): Promise<any[] | null> {
    try {
      const res = await apiFetch(`/api/centers/${centerId}/bookings`, {
        headers: buildCenterHeaders(actorRole, centerId),
      });
      if (!res.ok) throw new Error('Center bookings fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getCenterRequests(
    filters?: { centerId?: string; studentId?: string; studentPhone?: string; driverId?: string; status?: string },
    actorRole: 'center_manager' | 'admin' | 'student' | 'center_driver' = 'admin'
  ): Promise<CenterBookingRequest[] | null> {
    try {
      const params = new URLSearchParams();
      if (filters?.centerId) params.set('centerId', filters.centerId);
      if (filters?.studentId) params.set('studentId', filters.studentId);
      if (filters?.studentPhone) params.set('studentPhone', filters.studentPhone);
      if (filters?.driverId) params.set('driverId', filters.driverId);
      if (filters?.status) params.set('status', filters.status);
      const qs = params.toString();
      const res = await apiFetch(`/api/center-requests${qs ? `?${qs}` : ''}`, {
        headers: buildCenterHeaders(actorRole, filters?.centerId),
      });
      if (!res.ok) throw new Error('Center requests fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async createCenterRequest(payload: {
    centerId: string;
    broadcast?: boolean;
    studentId: string;
    studentName: string;
    studentPhone?: string;
    packageId?: string;
    packageTitle: string;
    packageTitleAr?: string;
    amountEgp?: number;
    serviceType: string;
    transmission: string;
    locationArea: string;
    locationAreaAr?: string;
    preferredDate: string;
    preferredTime: string;
    notes?: string;
  }): Promise<{
    success: boolean;
    noCentersInArea?: boolean;
    request?: CenterBookingRequest;
    broadcastGroupId?: string;
    dispatchedCenterCount?: number;
    dispatchedDriverCount?: number;
    totalTargets?: number;
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/center-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getDriverOpenRequests(driverId: string): Promise<CenterBookingRequest[] | null> {
    try {
      const res = await apiFetch(`/api/drivers/${driverId}/open-requests`, {
      });
      if (!res.ok) throw new Error('Driver open requests fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async respondDriverOpenRequest(
    requestId: string,
    payload: {
      driverId: string;
      action: 'accept' | 'decline';
      preferredSlot?: { slotId?: string; date: string; timeSlot: string };
    }
  ): Promise<{ success: boolean; declined?: boolean; request?: CenterBookingRequest; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/driver-requests/${requestId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getTheorySigns(): Promise<{
    success: boolean;
    count: number;
    signs: Array<{
      signCode: string;
      category: string;
      titleEn: string;
      titleAr: string;
      meaningEn: string;
      meaningAr: string;
      moroorRuleEn: string;
      moroorRuleAr: string;
    }>;
  } | null> {
    try {
      const res = await apiFetch('/api/theory/signs');
      if (!res.ok) throw new Error('Signs fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async getSignRecognitionQuiz(params?: {
    category?: string;
    limit?: number;
  }): Promise<{
    success: boolean;
    apiVersion?: string;
    totalSignsInCatalog?: number;
    challenges: Array<{
      id: string;
      signCode: string;
      category: string;
      questionEn: string;
      questionAr: string;
      correctOptionId: string;
      moroorRuleEn: string;
      moroorRuleAr: string;
      options: Array<{
        id: string;
        titleEn: string;
        titleAr: string;
        meaningEn: string;
        meaningAr: string;
      }>;
    }>;
  } | null> {
    try {
      const qs = new URLSearchParams();
      if (params?.category) qs.set('category', params.category);
      if (params?.limit) qs.set('limit', String(params.limit));
      const res = await apiFetch(`/api/theory/sign-recognition/quiz${qs.toString() ? `?${qs.toString()}` : ''}`);
      if (!res.ok) throw new Error('Sign recognition quiz fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async verifyTrafficSignRecognition(payload: {
    signCode?: string;
    selectedOptionCode?: string;
    queryText?: string;
  }): Promise<{
    success: boolean;
    recognized?: boolean;
    isCorrect?: boolean;
    confidence?: number;
    sign?: {
      signCode: string;
      category: string;
      titleEn: string;
      titleAr: string;
      meaningEn: string;
      meaningAr: string;
      moroorRuleEn: string;
      moroorRuleAr: string;
    };
    explanationEn?: string;
    explanationAr?: string;
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch('/api/theory/sign-recognition/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e?.message || 'Verification failed' };
    }
  },

  async getTheoryQuestions(params?: {
    category?: 'all' | 'signs' | 'rules' | 'faults';
    limit?: number;
  }): Promise<{
    success: boolean;
    source: string;
    totalCatalogSize: number;
    category: string;
    questions: Array<{
      id: string;
      source: string;
      category: string;
      heading: string;
      headingAr?: string;
      signCode?: string;
      imageUrl?: string;
      questionEn: string;
      questionAr?: string;
      options: Array<{ id: string; en: string; ar?: string }>;
      correctOptionId: string;
      explanationEn: string;
      explanationAr?: string;
    }>;
  } | null> {
    try {
      const qs = new URLSearchParams();
      if (params?.category) qs.set('category', params.category);
      if (params?.limit) qs.set('limit', String(params.limit));
      const res = await apiFetch(`/api/theory/questions${qs.toString() ? `?${qs.toString()}` : ''}`);
      if (!res.ok) throw new Error('Theory questions fetch failed');
      return await res.json();
    } catch {
      return null;
    }
  },

  async submitBookingRequest(selection: {
    studentId: string;
    studentName: string;
    studentPhone?: string;
    centerId?: string;
    instructorId?: string;
    broadcast?: boolean;
    packageId?: string;
    packageTitle: string;
    packageTitleAr?: string;
    amountEgp?: number;
    serviceType?: string;
    transmission: string;
    locationArea: string;
    locationAreaAr?: string;
    preferredDate: string;
    preferredTime: string;
    notes?: string;
  }): Promise<{
    success: boolean;
    requestId?: string;
    status?: string;
    validationPassed?: boolean;
    conflictReason?: string;
    noCentersInArea?: boolean;
    request?: CenterBookingRequest;
    broadcastGroupId?: string;
    dispatchedCenterCount?: number;
    dispatchedDriverCount?: number;
    totalTargets?: number;
    error?: string;
    errorAr?: string;
  }> {
    if (!selection.locationArea && !selection.locationAreaAr) {
      return {
        success: false,
        validationPassed: false,
        error: 'Please select a training area before submitting a booking request.',
        errorAr: 'يرجى اختيار المنطقة التدريبية قبل إرسال الطلب.',
      };
    }

    // Optional live coach schedule & conflict validation when targeting a specific instructor
    if (selection.instructorId) {
      const snap = await ApiService.getInstructorAvailabilitySnapshot(selection.instructorId);
      if (snap && Array.isArray(snap.bookedSessions)) {
        const slotConflict = snap.bookedSessions.some(
          (s) =>
            s.status !== 'cancelled' &&
            s.status !== 'rejected' &&
            (s.date === selection.preferredDate || s.dayKey === selection.preferredDate) &&
            s.timeSlot === selection.preferredTime
        );
        if (slotConflict) {
          return {
            success: false,
            validationPassed: false,
            conflictReason: 'slot_already_booked',
            error: 'This coach is already booked during the selected time slot. Pick another slot or broadcast to your area.',
            errorAr: 'هذا المدرب محجوز بالفعل في الموعد المختار. اختر موعداً آخر أو أرسل طلباً للمنطقة.',
          };
        }
      }
    }

    const res = await ApiService.createCenterRequest({
      centerId: selection.centerId || 'auto',
      broadcast: selection.broadcast ?? (!selection.centerId || selection.centerId === 'auto'),
      studentId: selection.studentId,
      studentName: selection.studentName,
      studentPhone: selection.studentPhone,
      packageId: selection.packageId,
      packageTitle: selection.packageTitle,
      packageTitleAr: selection.packageTitleAr,
      amountEgp: selection.amountEgp,
      serviceType: selection.serviceType || 'Preferred Area & Slot Broadcast',
      transmission: selection.transmission,
      locationArea: selection.locationArea,
      locationAreaAr: selection.locationAreaAr,
      preferredDate: selection.preferredDate,
      preferredTime: selection.preferredTime,
      notes: selection.notes,
    });

    return {
      ...res,
      requestId: res.request?.id,
      status: res.request?.status || (res.success ? 'pending' : undefined),
      validationPassed: res.success,
    };
  },

  async trackBookingRequestStatus(params: {
    requestId?: string;
    studentId?: string;
  }): Promise<{
    success: boolean;
    status?: string;
    isPending: boolean;
    isAcceptedByPartner: boolean;
    isDriverProposed: boolean;
    isConfirmed: boolean;
    proposedDrivers: any[];
    activeRequest?: CenterBookingRequest;
    allRequests?: CenterBookingRequest[];
  }> {
    try {
      if (params.requestId) {
        const res = await apiFetch(`/api/center-requests/${encodeURIComponent(params.requestId)}/status`, {
        });
        if (!res.ok) throw new Error('Request status lookup failed');
        const data = await res.json();
        const st = String(data.status || 'pending');
        return {
          success: true,
          status: st,
          isPending: st === 'pending',
          isAcceptedByPartner: st === 'accepted' || st === 'awaiting_driver_selection',
          isDriverProposed: st === 'driver_proposed',
          isConfirmed: st === 'confirmed' || st === 'completed',
          proposedDrivers: Array.isArray(data.proposedDrivers) ? data.proposedDrivers : [],
          activeRequest: data.request,
        };
      }

      if (params.studentId) {
        const list = await ApiService.getCenterRequests({ studentId: params.studentId }, 'student');
        const activeList = (list || []).filter(
          (r) => !['cancelled', 'completed', 'claimed_by_other'].includes(r.status)
        );
        const latest = activeList[0];
        const st = latest?.status || '';
        return {
          success: true,
          status: latest?.status,
          isPending: st === 'pending',
          isAcceptedByPartner: st === 'accepted' || st === 'awaiting_driver_selection',
          isDriverProposed: st === 'driver_proposed',
          isConfirmed: st === 'confirmed' || st === 'completed',
          proposedDrivers: latest?.proposedDrivers || [],
          activeRequest: latest,
          allRequests: list || [],
        };
      }

      return {
        success: false,
        isPending: false,
        isAcceptedByPartner: false,
        isDriverProposed: false,
        isConfirmed: false,
        proposedDrivers: [],
      };
    } catch {
      return {
        success: false,
        isPending: false,
        isAcceptedByPartner: false,
        isDriverProposed: false,
        isConfirmed: false,
        proposedDrivers: [],
      };
    }
  },

  async respondToCenterRequest(
    requestId: string,
    centerId: string,
    action: 'accept' | 'reject',
    rejectionReason?: string
  ): Promise<{ success: boolean; request?: CenterBookingRequest; error?: string }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/respond`, {
        method: 'POST',
        headers: buildCenterHeaders('center_manager', centerId, true),
        body: JSON.stringify({ action, rejectionReason }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async proposeCenterDrivers(
    requestId: string,
    centerId: string,
    proposals: Array<{ driverId: string; confirmedSlots: CenterProposedSlot[] }>
  ): Promise<{ success: boolean; request?: CenterBookingRequest; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/propose-drivers`, {
        method: 'POST',
        headers: buildCenterHeaders('center_manager', centerId, true),
        body: JSON.stringify({ proposals }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async selectProposedDriverForCenterRequest(
    requestId: string,
    selection: {
      driverId: string;
      slotId?: string;
      date: string;
      timeSlot: string;
      selectedPoint?: {
        id: string;
        nameEn: string;
        nameAr: string;
        addressEn: string;
        addressAr: string;
        coordinates: { lat: number; lng: number };
      };
      pickupLocation?: string;
      pickupLocationAr?: string;
      pickupCoordinates?: { lat: number; lng: number };
    }
  ): Promise<{
    success: boolean;
    request?: CenterBookingRequest;
    requiresPayment?: boolean;
    checkout?: { requestId: string; driverId: string; driverName: string; slotId?: string; date: string; timeSlot: string; amountEgp: number; packageId: string; packageTitle: string; packageTitleAr: string };
    error?: string;
    errorAr?: string;
  }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/select-driver`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(selection),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async completeCenterRequestSession(
    requestId: string,
    centerId: string,
    notes?: string
  ): Promise<{ success: boolean; request?: CenterBookingRequest; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/complete-session`, {
        method: 'POST',
        headers: buildCenterHeaders('center_manager', centerId, true),
        body: JSON.stringify({ notes }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async escalateCenterRequestWhatsapp(requestId: string): Promise<{
    success: boolean;
    request?: CenterBookingRequest;
    escalation?: any;
    error?: string;
  }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/escalate-whatsapp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getWhatsappLogs(centerId?: string): Promise<WhatsappOutboundLog[] | null> {
    try {
      const qs = centerId ? `?centerId=${encodeURIComponent(centerId)}` : '';
      const res = await apiFetch(`/api/whatsapp/logs${qs}`, {
        headers: buildCenterHeaders(centerId ? 'center_manager' : 'admin', centerId),
      });
      if (!res.ok) throw new Error('WhatsApp logs fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async updateCenterBookingStatus(
    requestId: string,
    status: 'completed' | 'cancelled',
    reason?: string,
    cancelledBy?: string
  ): Promise<{ success: boolean; request?: CenterBookingRequest; error?: string; errorAr?: string }> {
    try {
      const res = await apiFetch(`/api/center-requests/${requestId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reason, cancelledBy }),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },

  async getDriverCenterAssignments(driverId: string): Promise<any | null> {
    try {
      const res = await apiFetch(`/api/drivers/${driverId}/center-assignments`, {
      });
      if (!res.ok) throw new Error('Driver assignments fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async getPartnerNotifications(role?: string, recipientId?: string): Promise<PartnerNotification[] | null> {
    try {
      const params = new URLSearchParams();
      if (role) params.set('role', role);
      if (recipientId) params.set('recipientId', recipientId);
      const qs = params.toString();
      const res = await apiFetch(`/api/notifications${qs ? `?${qs}` : ''}`);
      if (!res.ok) throw new Error('Notifications fetch failed');
      return await res.json();
    } catch (e) {
      return null;
    }
  },

  async markNotificationRead(id: string): Promise<boolean> {
    try {
      const res = await apiFetch(`/api/notifications/${id}/read`, { method: 'POST', loader: false });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async markAllNotificationsRead(role?: string, recipientId?: string): Promise<boolean> {
    try {
      const res = await apiFetch('/api/notifications/mark-all-read', {
        loader: false, // quiet: nobody waits for this
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, recipientId }),
      });
      return res.ok;
    } catch (e) {
      return false;
    }
  },

  async sendTestPush(params?: {
    userId?: string;
    role?: 'student' | 'instructor' | 'graduate';
    instructorName?: string;
    language?: 'en' | 'ar';
  }): Promise<{ success: boolean; notificationId?: string; fcm?: any; error?: string }> {
    try {
      const res = await apiFetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params || {}),
      });
      return await res.json();
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  },
};

export const submitBookingRequest = ApiService.submitBookingRequest;
export const trackBookingRequestStatus = ApiService.trackBookingRequestStatus;
