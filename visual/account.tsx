import { createRoot } from 'react-dom/client';
import '../src/index.css';
import { AppProvider, useApp } from '@core/store/AppContext';
import { AccountSwitcherSheet } from '@features/account/AccountSwitcherSheet';
import { MobileNavigationProvider } from '@navigation/MobileNavigationContext';

/** The sheet on an empty page. The last message the app would show is under it, as plain text. */
const Sheet = () => <><AccountSwitcherSheet isOpen onClose={() => { document.title = 'closed'; }} /><p data-testid="message">{useApp().showBookingSuccessToast}</p></>;
createRoot(document.getElementById('root')!).render(<AppProvider><MobileNavigationProvider><Sheet /></MobileNavigationProvider></AppProvider>);
