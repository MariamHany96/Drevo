import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { AppProvider, useApp } from '@core/store/AppContext';
import { BookingMeetingPointChatModal } from '@features/chat/BookingMeetingPointChatModal';

const q = new URLSearchParams(location.search), who = q.get('who') ?? 'student';
const ids = { bookingId: 'b1', requestId: 'r1', driverId: 'c1', centerId: 'ctr1', studentId: 's1' };
const PEOPLE = {
  student: { currentRole: 'student', recipientRole: 'instructor', recipientId: 'c1', currentUserName: 'Laila Hassan', partnerName: 'Karim Mansour' },
  toCenter: { currentRole: 'student', recipientRole: 'center_manager', currentUserName: 'Laila Hassan', partnerName: 'Safe Drive' },
  coach: { currentRole: 'instructor', recipientRole: 'student', recipientId: 's1', currentUserName: 'Karim Mansour', partnerName: 'Laila Hassan' },
  centerCoach: { currentRole: 'center_driver', recipientRole: 'student', recipientId: 's1', currentUserName: 'Karim Mansour', partnerName: 'Laila Hassan' },
  center: { currentRole: 'center_manager', recipientRole: 'student', recipientId: 's1', currentUserName: 'Safe Drive', partnerName: 'Laila Hassan' },
} as const;
/** The chat over an empty page. It opens with the button, after the test has prepared the answers. */
function Page() {
  const [isOpen, setIsOpen] = useState(false), isRtl = useApp().language === 'ar';
  const language = { isRtl } as object; // the original asks for it, the moved one follows the app
  return (
    <>
      <button type="button" data-testid="open" onClick={() => setIsOpen(true)}>-</button>
      <BookingMeetingPointChatModal {...language} {...ids} {...PEOPLE[who as keyof typeof PEOPLE]} isOpen={isOpen} onClose={() => { document.title = 'closed'; setIsOpen(false); }}
        pickupLocation={q.get('long') ? 'Road 90 North, in front of the big fountain, Fifth Settlement, New Cairo' : 'Road 90 North'} />
    </>
  );
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>);
