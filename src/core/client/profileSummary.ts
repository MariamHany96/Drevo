import type { LessonSession, PartnerNotification, StudentPackagePass, StudentProfile } from '../types';
import { translate } from '../utils/translate';

interface Account { isRtl: boolean; student: StudentProfile; packagePass: StudentPackagePass | null; activeSession: LessonSession | null; notifications: PartnerNotification[] }

/** What the profile page says about a student, in the language of the screen. */
export function profileSummary({ isRtl, student, packagePass, activeSession, notifications }: Account) {
  const unread = notifications.filter((n) => n.recipientRole === 'student' && !n.isRead).length;
  const coach = packagePass
    ? `${isRtl ? packagePass.instructorNameAr : packagePass.instructorName} · ${packagePass.sessions.filter((s) => s.status === 'completed').length}/${packagePass.totalSessions}`
    : activeSession ? `${(isRtl && activeSession.instructorNameAr) || activeSession.instructorName}` : translate('profile.noCoach');
  return {
    unread, coach,
    avatarName: student.name || 'DM',
    name: student.name?.trim() || translate('profile.learner'),
    phone: student.phone || translate('profile.noPhone'),
    isVerified: student.idVerified,
    // In pieces, because the browser spaces letters a little differently inside one long text.
    details: [(isRtl && student.areaAr) || student.area, ' · ', translate(student.transmission === 'manual' ? 'profile.manual' : 'profile.automatic'), ' · '],
    hours: [student.completedHours, '/', student.totalRequiredHours, ' ', translate('profile.hours')],
    notificationsText: unread > 0 ? translate('profile.unread', { number: unread }) : translate('profile.notificationsText'),
    /** Where "My coach" leads: to the lessons, or to the list of coaches. */
    coachTab: packagePass || activeSession ? 'lessons' as const : 'coaches' as const,
  };
}
export type ProfileSummary = ReturnType<typeof profileSummary>;
