import crypto from 'node:crypto';
import { db } from '../db/client.ts';

type EntryType = 'ESCROW_HOLD' | 'SESSION_CREDIT_MINT' | 'SESSION_RESERVED' | 'SESSION_CONFIRMED' | 'SESSION_SETTLED' | 'PENALTY_REFUND';

/** Adds one line of money history. The hash covers the line's own content, so an altered copy can be detected. */
export async function addLedgerEntry(p: {
  pass: any; type: EntryType; amountEgp: number; status: 'pending' | 'held_in_escrow' | 'settled' | 'refunded';
  studentName: string; paymentId?: string; sessionId?: string; sessionNumber?: number; en: string; ar: string;
}) {
  const id = `tx-${crypto.randomUUID()}`;
  const timestamp = new Date().toISOString();
  const hash = `SHA256:${crypto.createHash('sha256').update(JSON.stringify([id, timestamp, p.pass.id, p.type, p.amountEgp, p.paymentId ?? '', p.sessionId ?? '', p.status])).digest('hex')}`;
  await db
    .prepare(`INSERT INTO escrow_ledger (id, timestamp, package_pass_id, payment_id, session_id, student_id, student_name, instructor_id, instructor_name,
        entry_type, amount_egp, session_number, status, hash, description_en, description_ar)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, timestamp, p.pass.id, p.paymentId ?? null, p.sessionId ?? null, p.pass.student_id, p.studentName, p.pass.instructor_id, p.pass.instructor_name,
      p.type, p.amountEgp, p.sessionNumber ?? null, p.status, hash, p.en, p.ar);
}

export const mapLedger = (r: any) => ({
  id: r.id, timestamp: r.timestamp, packagePassId: r.package_pass_id, studentId: r.student_id, studentName: r.student_name,
  instructorId: r.instructor_id, instructorName: r.instructor_name, type: r.entry_type, amountEgp: r.amount_egp,
  sessionNumber: r.session_number ?? undefined, status: r.status, hash: r.hash, descriptionEn: r.description_en, descriptionAr: r.description_ar,
});
