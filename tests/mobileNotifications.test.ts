import { beforeEach, describe, expect, it, vi } from 'vitest';

// The real mobile hook, with only the app state around it replaced.
const app = vi.hoisted(() => ({ isRtl: false, partnerNotifications: [] as any[], markNotificationRead: vi.fn(), markAllStudentNotificationsRead: vi.fn(), markAllCoachNotificationsRead: vi.fn() }));
vi.mock('../apps/mobile/src/context/MobileAppContext', () => ({ useApp: () => app }));
const HOOK = '../apps/mobile/src/screens/notifications/hooks/useNotifications';
const read = async (role?: string) => (await import(/* @vite-ignore */ HOOK)).useNotifications(role);
const note = (id: string, recipientRole: string, isRead = false) => ({ id, recipientRole, isRead, eventType: 'test', titleEn: id, titleAr: id, messageEn: '', messageAr: '', createdAt: '' });

describe('notifications on mobile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    app.partnerNotifications = [note('own', 'independent_driver'), note('centre', 'center_driver'), note('seen', 'center_driver', true), note('learner', 'student'), note('office', 'center_manager')];
  });

  it('shows a coach what the server sends to independent and centre coaches', async () => {
    const list = await read('instructor');
    expect(list.items.map((n: any) => n.id)).toEqual(['own', 'centre', 'seen']);
    expect(list.unread).toBe(2);
    list.markAllRead();
    expect(app.markAllCoachNotificationsRead).toHaveBeenCalledOnce();
    expect(app.markAllStudentNotificationsRead).not.toHaveBeenCalled();
  });

  it('shows a student only their own', async () => {
    const list = await read();
    expect(list.items.map((n: any) => n.id)).toEqual(['learner']);
    list.markAllRead();
    expect(app.markAllStudentNotificationsRead).toHaveBeenCalledOnce();
    expect(app.markAllCoachNotificationsRead).not.toHaveBeenCalled();
  });
});
