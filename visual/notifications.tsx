import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { AppProvider, useApp } from '@core/store/AppContext';
import { DrevoNotificationsOverlay } from '@features/notifications/NotificationsModalOrDrawer';

const role = new URLSearchParams(location.search).get('role') === 'instructor' ? 'instructor' : 'student';
/** The notifications page over an empty one. The last message the app would show is under it, as plain text. */
function Page() {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <>
      <button type="button" data-testid="reopen" onClick={() => setIsOpen(true)}>-</button>
      <DrevoNotificationsOverlay isOpen={isOpen} onClose={() => { document.title = 'closed'; setIsOpen(false); }} roleFilter={role} onOpenCoachOrSession={() => { document.title = 'opened'; }} />
      <p data-testid="message">{useApp().showBookingSuccessToast}</p>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>);
