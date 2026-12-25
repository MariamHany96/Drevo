import type {
  AtomicBookingRequest, AtomicBookingResponse, EscrowLedgerEntry, Instructor, LessonSession, PaymentProcessRequest, PaymentProcessResponse,
  PaymentTransaction, RejectionLogRecord, ReschedulePromptNotification, SkillItem, StudentPackagePass, StudentProfile,
} from '../types';
import { INITIAL_SKILLS } from '../data/seedCatalog';
import { ApiService } from '../api/apiService';
import { evaluateLessonChangePolicy, computePerLessonValueEgp } from '../booking/cancellationPolicy';
import { resolveAreaBilingualLabels } from '../booking/areaMatcher';

/**
 * Booking and account actions shared by the web and mobile stores.
 * The rule everywhere: ask the server, then show what the server saved. Nothing is changed on screen first.
 */
export interface StoreLink {
  ar: () => boolean;
  toast: (message: string) => void;
  state: () => { packagePass: StudentPackagePass | null; activeSession: LessonSession | null; lessons: LessonSession[] };
  setPackagePass: (p: StudentPackagePass | null) => void;
  setPayments: (fn: (prev: PaymentTransaction[]) => PaymentTransaction[]) => void;
  setLedger: (l: EscrowLedgerEntry[]) => void;
  /** Loads this account's lessons, package and requests again. */
  reload: () => Promise<void>;
}
type Answer = { success: boolean; error?: string; errorAr?: string };

const FAILED = { error: 'This did not work. Please try again.', errorAr: 'لم تتم العملية. حاول مرة أخرى.' };

/** A server lesson in the shape the screens use. Distances stay at -1 until they are really measured. */
export function toLessonSession(l: any): LessonSession {
  return {
    ...l,
    instructorNameAr: l.instructorName,
    time: String(l.timeSlot ?? '').split('-')[0].trim(),
    rescheduleRequestedDate: l.rescheduleNewDate, rescheduleRequestedTime: l.rescheduleNewTime,
    targetSkills: [], targetSkillsAr: [], studentProximityMeters: -1, instructorProximityMeters: -1, gpsVerified: false,
  };
}
const OPEN = ['in_progress', 'confirmed', 'reschedule_requested', 'requested'];
/** The lesson to show on the home screen: the one happening now, otherwise the next one. */
export function pickActiveSession(lessons: LessonSession[]): LessonSession | null {
  return lessons.filter((l) => OPEN.includes(l.status)).sort((a, b) => Date.parse(a.startsAt ?? '') - Date.parse(b.startsAt ?? ''))[0] ?? null;
}
export function reschedulePrompts(lessons: LessonSession[]): ReschedulePromptNotification[] {
  return lessons.filter((l) => l.status === 'reschedule_requested').map((l) => ({
    id: `resched-${l.id}`, sessionId: l.id, studentName: l.studentName, studentPhone: l.studentPhone ?? '', studentAvatar: '', instructorId: l.instructorId, instructorName: l.instructorName,
    originalDate: l.date, originalTime: l.timeSlot, proposedDate: l.rescheduleRequestedDate ?? '', proposedTime: l.rescheduleRequestedTime ?? '', reason: '', status: 'pending',
    createdAt: '', slotKey: `${l.rescheduleRequestedDate}_${l.rescheduleRequestedTime}`,
  }) as ReschedulePromptNotification);
}
export function toStudentProfile(s: any): StudentProfile {
  const area = resolveAreaBilingualLabels(s.area || 'New Cairo & 5th Settlement');
  const list = (v: string) => v.split(/[،,]+/).map((x) => x.trim()).filter(Boolean);
  const areaAr = s.areaAr || area.ar;
  return {
    id: s.id, name: s.name, phone: s.phone, gender: s.gender === 'male' || s.gender === 'female' ? s.gender : '', area: s.area || area.en, areaAr,
    areas: list(s.area || area.en), areasAr: list(areaAr), transmission: s.transmission || 'automatic', goals: s.goals ?? [], goalsAr: s.goalsAr ?? [],
    idVerified: Boolean(s.idVerified), onboarded: Boolean(s.onboarded), completedHours: 0, totalRequiredHours: 20,
  };
}
/** The student's skills with the newest mark from any completed lesson. A mark of 4 or 5 counts as mastered. */
export function skillsFromLessons(lessons: any[]): SkillItem[] {
  const done = lessons.filter((l) => l.status === 'completed' && l.skillScores).sort((a, b) => String(b.startsAt).localeCompare(String(a.startsAt)));
  return INITIAL_SKILLS.map((s) => {
    const l = done.find((x) => x.skillScores[s.id]);
    return l ? { ...s, score: l.skillScores[s.id], mastered: l.skillScores[s.id] >= 4, lastPracticed: String(l.startsAt).slice(0, 10) } : s;
  });
}

export const newAttemptKey = () => {
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID() as string;
  return Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 12).padEnd(10, '0')).join('-');
};

export function createStoreActions(link: StoreLink) {
  const say = (en?: string, ar?: string) => link.toast((link.ar() ? ar || en : en) || '');
  const fail = (r: Answer) => { say(r.error || FAILED.error, r.errorAr || FAILED.errorAr); return { success: false, error: r.error || FAILED.error, errorAr: r.errorAr || FAILED.errorAr }; };
  const passSession = (sessionId?: string, sessionNumber?: number) => {
    const { lessons, activeSession } = link.state();
    return lessons.find((l) => l.id === sessionId) ?? (sessionNumber ? lessons.find((l) => l.sessionNumber === sessionNumber && OPEN.includes(l.status)) : undefined) ?? activeSession;
  };
  const policyOf = (l: LessonSession) => {
    const p = link.state().packagePass;
    return evaluateLessonChangePolicy({ date: l.date, timeSlot: l.timeSlot, status: l.status, perLessonEgp: computePerLessonValueEgp(p?.totalPaidEgp, p?.totalSessions) });
  };

  return {
    async executePaymentCheckout(req: PaymentProcessRequest, attemptKey: string): Promise<PaymentProcessResponse> {
      const res = await ApiService.processPayment(req, attemptKey);
      if (!res.success) return res;
      if (res.packagePass) link.setPackagePass(res.packagePass);
      if (res.payment) link.setPayments((prev) => [res.payment!, ...prev.filter((p) => p.id !== res.payment!.id)]);
      say(res.messageEn, res.messageAr);
      await link.reload();
      return res;
    },
    /** Asks the server whether a payment finished. Used while the bank page is open. */
    async refreshPayment(paymentId: string): Promise<{ done: boolean; failed: boolean }> {
      const r: any = await ApiService.getPaymentStatus(paymentId);
      if (r?.isPaid) { await link.reload(); say(r.messageEn, r.messageAr); }
      return { done: Boolean(r?.isPaid), failed: ['failed', 'expired'].includes(r?.gatewayStatus) };
    },
    async bookNextSessionSlot(slot: { date: string; isoDate?: string; time: string; sessionNumber?: number; pickupLocation?: string; targetFocus?: string; targetFocusAr?: string }): Promise<Answer & { status?: 'requested' | 'confirmed' }> {
      const pass = link.state().packagePass;
      if (!pass) return fail({ success: false, error: 'You need an active package first.', errorAr: 'تحتاج إلى باقة نشطة أولاً.' });
      const r = await ApiService.scheduleNextPackageLesson({ packagePassId: pass.id, sessionNumber: slot.sessionNumber, date: slot.date, isoDate: slot.isoDate, timeSlot: slot.time, pickupLocation: slot.pickupLocation } as any);
      if (!r.success) return fail(r as Answer);
      say(r.messageEn, r.messageAr);
      await link.reload();
      return { success: true, status: 'requested' };
    },
    async executeAtomicMultiBooking(request: AtomicBookingRequest): Promise<AtomicBookingResponse> {
      const r = await ApiService.bookAtomicPackage(request);
      say(r.messageEn, r.messageAr);
      if (r.success) await link.reload();
      return r;
    },
    async confirmSessionByCoach(sessionId: string): Promise<Answer> {
      const r: any = await ApiService.respondNextLessonSlot({ sessionId, action: 'confirm' } as any);
      if (!r.success) return fail(r);
      say(r.messageEn, r.messageAr);
      await link.reload();
      return { success: true };
    },
    async declineReschedule(sessionId: string, reason?: string): Promise<Answer> {
      const r: any = await ApiService.respondNextLessonSlot({ sessionId, action: 'decline', reason } as any);
      if (!r.success) return fail(r);
      say(r.messageEn, r.messageAr);
      await link.reload();
      return { success: true };
    },
    async requestRescheduleSession(sessionId: string, newDate: string, newTime: string, options?: { sessionNumber?: number; isoDate?: string; currentDate?: string; currentTime?: string; status?: string }): Promise<Answer & { policy?: any }> {
      const l = passSession(sessionId, options?.sessionNumber);
      if (!l) return fail({ success: false, error: 'This lesson was not found.', errorAr: 'لم يتم العثور على هذه الحصة.' });
      const r: any = await ApiService.studentRescheduleSession(l.id, { newDate, newTime, isoDate: options?.isoDate } as any);
      if (!r.success) return { ...fail(r), policy: r.policy ?? policyOf(l) };
      say('Your new time was sent to the coach. Your current time stays reserved until they accept.', 'تم إرسال الموعد الجديد للمدرب. موعدك الحالي محجوز حتى يوافق.');
      await link.reload();
      return { success: true, policy: r.policy };
    },
    async cancelStudentSession(sessionId: string, reason: string, options?: { sessionNumber?: number; date?: string; timeSlot?: string; status?: string }): Promise<Answer & { policy?: any }> {
      const l = passSession(sessionId, options?.sessionNumber);
      if (!l) return fail({ success: false, error: 'This lesson was not found.', errorAr: 'لم يتم العثور على هذه الحصة.' });
      const r: any = await ApiService.studentCancelSession(l.id, { reason } as any);
      if (!r.success) return { ...fail(r), policy: r.policy ?? policyOf(l) };
      if (r.creditRestored) say('Lesson cancelled. The credit is back in your package.', 'تم إلغاء الحصة وعاد رصيدها إلى باقتك.');
      else say(`Lesson cancelled. A refund of ${r.refundRequestedEgp} EGP was requested for you.`, `تم إلغاء الحصة وطلب استرداد ${r.refundRequestedEgp} ج.م لك.`);
      await link.reload();
      return { success: true, policy: r.policy };
    },
    async rejectOrCancelSession(params: { sessionId: string; reasonId: string; customNote?: string; proofUrl?: string }): Promise<Answer> {
      const r: any = await ApiService.cancelSession({ sessionId: params.sessionId, reasonCategory: params.reasonId, reasonDescription: params.customNote ?? '', proofDocumentUrl: params.proofUrl } as unknown as RejectionLogRecord);
      if (!r.success) return fail(r);
      say(r.penaltyAppliedEgp > 0 ? `Lesson cancelled. A ${r.penaltyAppliedEgp} EGP fine was recorded.` : 'Lesson cancelled.', r.penaltyAppliedEgp > 0 ? `تم إلغاء الحصة وتسجيل غرامة ${r.penaltyAppliedEgp} ج.م.` : 'تم إلغاء الحصة.');
      await link.reload();
      return { success: true };
    },
    async setLessonStatus(sessionId: string, status: 'in_progress' | 'completed' | 'no_show', notes?: string, skillScores?: Record<string, number>): Promise<Answer> {
      const r: any = await ApiService.updateSessionStatus(sessionId, status as any, notes, skillScores);
      if (!r.success) return fail(r);
      if (status === 'completed') say('Lesson completed.', 'تم إنهاء الحصة.');
      else if (status === 'in_progress') say('Lesson started.', 'بدأت الحصة.');
      else say('No-show recorded.', 'تم تسجيل الغياب.');
      await link.reload();
      return { success: true };
    },
    async adminReviewRejection(rejectionId: string, action: 'uphold_fine' | 'waive_fine'): Promise<Answer> {
      const r: any = await ApiService.reviewCancellation(rejectionId, action);
      if (!r.success) return fail(r);
      say(action === 'uphold_fine' ? 'Fine kept.' : 'Fine removed.', action === 'uphold_fine' ? 'تم تثبيت الغرامة.' : 'تم إلغاء الغرامة.');
      await link.reload();
      return { success: true };
    },
  };
}

/** Who is signed in, or null for a guest. */
export async function loadIdentity(): Promise<{ kind: 'student'; student: StudentProfile } | { kind: 'instructor'; instructor: Instructor } | { kind: 'admin' | 'center_user' | 'new' } | null> {
  const me = await ApiService.getMe();
  if (!me.success || !me.accountType) return null;
  if (me.accountType === 'student') return { kind: 'student', student: toStudentProfile(me.student) };
  if (me.accountType === 'instructor') return { kind: 'instructor', instructor: me.instructor! };
  return { kind: me.accountType };
}
