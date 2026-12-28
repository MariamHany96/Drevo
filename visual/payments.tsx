import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { AppProvider, useApp } from '@core/store/AppContext';
import type { CoursePackage, Instructor } from '@core/types';
import { PaymentGatewayModal } from '@features/payments/PaymentGatewayModal';
import { PaymentHistoryWindow } from '@features/payments/PaymentHistoryWindow';
import { useState } from 'react';

const q = new URLSearchParams(location.search), long = Boolean(q.get('long'));
const COACH = {
  id: 'c1', name: long ? 'Karim Abdelrahman El-Mansoury' : 'Karim Mansour', nameAr: long ? 'كريم عبد الرحمن المنصوري' : 'كريم منصور', avatar: '', phone: '+201112223334', vehicleModel: 'Hyundai Elantra', sessionDurationMinutes: 90,
  address: 'Road 90 North, in front of the big fountain, New Cairo', addressAr: 'شارع التسعين الشمالي أمام النافورة الكبيرة', ...(q.get('noplace') ? { address: '' , addressAr: '' } : { lat: 30.0195, lng: 31.4285 }),
} as unknown as Instructor;
const PACKAGE = { id: 'p10', title: long ? 'Complete beginner package with motorway practice' : 'Ten hours', titleAr: long ? 'باقة المبتدئين الكاملة مع التدريب على الطريق السريع' : 'عشر ساعات', hours: 10, priceEgp: 3400 } as unknown as CoursePackage;
const GATE = { id: 'gate', nameEn: 'City Stars - Gate 4', nameAr: 'سيتي ستارز - بوابة ٤', coordinates: { lat: 30.0732, lng: 31.3458 } } as any;
const SLOT = { date: '2026-12-28', time: '10:00 AM' };

/** The windows over an empty page, opened the way the app opens them. The page title says what was closed. */
function Page() {
  const app = useApp(), pending = app.pendingPaymentPackage, [isHistory, setIsHistory] = useState(false);
  const open = () => (q.get('window') === 'history' ? setIsHistory(true)
    : app.purchasePackagePass(COACH, PACKAGE, 'rolling_session', q.get('noslot') ? undefined : SLOT, q.get('match') ? { requestId: 'r1', driverId: 'd1', date: SLOT.date, timeSlot: SLOT.time, selectedPoint: GATE } : undefined, q.get('gate') ? { selectedPoint: GATE } : undefined));
  return (
    <>
      <button type="button" data-testid="open" onClick={open}>-</button>
      <p data-testid="state">{`${app.studentProfile.name}|${app.ledgerEntries.length}`}</p>
      {isHistory && <PaymentHistoryWindow onClose={() => { document.title = 'closed'; setIsHistory(false); }} />}
      {app.showPaymentModal && pending && (
        <PaymentGatewayModal isOpen onClose={() => { document.title = 'closed'; app.setShowPaymentModal(false); }} onViewLessons={() => { document.title = 'lessons'; app.setShowPaymentModal(false); }}
          instructor={pending.instructor} coursePackage={pending.pkg} bookingStrategy={pending.strategy} kickoffSlot={pending.kickoffSlot} />
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<AppProvider><Page /></AppProvider>);
