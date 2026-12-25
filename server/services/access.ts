import { db } from '../db/client.ts';
import type { Actor } from '../http/session.ts';

/** Finds what a chat or booking id refers to and who belongs to it. Null when it does not exist. */
export async function bookingParties(id: string): Promise<{ studentId: string; instructorId: string | null; centerId: string | null; lesson?: any; request?: any } | null> {
  const s = await db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
  if (s) return { studentId: s.student_id, instructorId: s.instructor_id, centerId: s.center_id, lesson: s };
  const r = await db.prepare('SELECT * FROM center_booking_requests WHERE id = ?').get(id);
  if (r) return { studentId: r.student_id, instructorId: r.selected_driver_id, centerId: r.center_id, request: r };
  const p = await db.prepare("SELECT p.*, i.center_id FROM package_passes p JOIN instructors i ON i.id = p.instructor_id WHERE p.id = ? AND p.status <> 'pending_payment'").get(id);
  if (p) return { studentId: p.student_id, instructorId: p.instructor_id, centerId: p.center_id };
  return null;
}
export const isParty = (a: Actor, p: { studentId: string; instructorId: string | null; centerId: string | null }) =>
  a.type === 'admin' || (a.type === 'student' && a.id === p.studentId) || (a.type === 'instructor' && a.id === p.instructorId) || (a.type === 'center_user' && Boolean(p.centerId) && a.centerId === p.centerId);

/** Where this person's notifications are addressed. */
export function mailbox(a: Actor): { role: 'student' | 'admin' | 'center_manager' | 'center_driver' | 'independent_driver'; id: string } {
  if (a.type === 'student') return { role: 'student', id: a.id };
  if (a.type === 'admin') return { role: 'admin', id: 'admin' };
  if (a.type === 'center_user') return { role: 'center_manager', id: a.centerId! };
  return { role: a.instructor?.provider_type === 'center_driver' ? 'center_driver' : 'independent_driver', id: a.id };
}
