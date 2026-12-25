import { revokeAllSessions } from '../http/session.ts';
import { closeStreamsFor } from './notificationHub.ts';
import { db } from '../db/client.ts';

/** Every route that can suspend a coach calls this, so none of them leaves a session or a live stream open. */
export async function endCoachAccess(instructorId: string) {
  await revokeAllSessions('instructor', instructorId);
  closeStreamsFor(instructorId);
}
export async function endCenterAccess(centerId: string) {
  for (const u of await db.prepare('SELECT id FROM center_users WHERE center_id = ?').all(centerId) as { id: string }[]) await revokeAllSessions('center_user', u.id);
  closeStreamsFor(centerId);
}
