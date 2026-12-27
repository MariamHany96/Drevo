import { lazy, Suspense, useEffect, useState } from 'react';
import { AppProvider, useApp } from '@core/store/AppContext';
import { MobileNavigationProvider } from '@navigation/MobileNavigationContext';
import { MobileAppShell } from '@app/MobileAppShell';
import { isNativePlatform } from '@platform/nativeBridge';
import { AdminSignIn } from '@features/admin/AdminSignIn';
import { PREVIEW_FEATURES } from '@core/config';
import { GlobalLoader } from '@components/index';
import { SkeletonList } from '@shared/ui';
import { OfflineIndicator } from '@platform/pwa/PWAInstallButton';

// The portals are large, so visitors download them only when they open them.
const AdminWebPortal = lazy(() => import('@features/admin/AdminWebPortal').then((m) => ({ default: m.AdminWebPortal })));
const CenterWebPortal = lazy(() => import('@features/center/CenterWebPortal').then((m) => ({ default: m.CenterWebPortal })));
// Read directly, so a build without the preview setting leaves the demo and its speaker notes out.
const CenterPitchDemoView = import.meta.env.VITE_PREVIEW_FEATURES !== 'true' ? null : lazy(() => import('@features/demo/CenterPitchDemoView').then((m) => ({ default: m.CenterPitchDemoView })));

function isDemoLocation(): boolean {
  if (!PREVIEW_FEATURES || typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = (window.location.hash || '').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return (
    /(?:^|\/)demo(?:\/|$)/.test(path) ||
    /^#\/?demo(?:\/|$|\?)/.test(hash) ||
    params.get('demo') === '1'
  );
}

function AppCoordinator({
  showDemo,
  onCloseDemo,
}: {
  showDemo: boolean;
  onCloseDemo: () => void;
}) {
  const { role, isRtl, accountKind } = useApp();
  const isNative = isNativePlatform();

  if (showDemo && CenterPitchDemoView) {
    return <CenterPitchDemoView onExitDemo={onCloseDemo} />;
  }

  if (role === 'admin') {
    return accountKind === 'admin' ? <AdminWebPortal /> : <AdminSignIn />;
  }

  if (role === 'center') {
    return <CenterWebPortal />;
  }

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={isRtl ? 'ar' : 'en'}
      style={{
        fontFamily: isRtl
          ? "'Cairo', system-ui, sans-serif"
          : "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
      className="h-[100dvh] bg-[#F6F7FA] text-[#0A1230] font-sans selection:bg-[#0044FC] selection:text-white overflow-hidden flex flex-col"
    >
      <div
        className={
          isNative
            ? 'w-full flex-1 min-h-0 bg-[#F6F7FA] flex flex-col overflow-hidden'
            : 'w-full max-w-lg mx-auto flex-1 min-h-0 bg-[#F6F7FA] flex flex-col overflow-hidden sm:border-x sm:border-[#E4E7EF] sm:shadow-sm'
        }
      >
        <MobileAppShell />
      </div>
    </div>
  );
}

function QuotaBanner() {
  const { isRtl } = useApp();
  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
    >
      {isRtl ? (
        <span>
          تم الوصول إلى الحد الأقصى لحصة خرائط جوجل. إذا كنت مالك التطبيق، قم بزيارة{' '}
          <a
            href="https://developers.google.com/maps/documentation/javascript/get-api-key"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold text-amber-950 hover:text-amber-800"
          >
            موقع مطوري الخرائط
          </a>{' '}
          لتحديث حسابك.
        </span>
      ) : (
        <span>
          Google Maps Platform quota reached. If you are the app owner, visit{' '}
          <a
            href="https://developers.google.com/maps/documentation/javascript/get-api-key"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-semibold text-amber-950 hover:text-amber-800"
          >
            maps developer site
          </a>{' '}
          for instructions to update your account.
        </span>
      )}
    </div>
  );
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [showDemo, setShowDemo] = useState(() => isDemoLocation());

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    const onOpenDemo = () => setShowDemo(PREVIEW_FEATURES);
    const onPopState = () => setShowDemo(isDemoLocation());
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    window.addEventListener('drevo-open-demo', onOpenDemo);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
      window.removeEventListener('drevo-open-demo', onOpenDemo);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  const handleCloseDemo = () => {
    if (isDemoLocation()) {
      window.history.pushState({}, '', '/');
    }
    setShowDemo(false);
  };

  return (
    <AppProvider>
      <MobileNavigationProvider>
        <OfflineIndicator />
        <GlobalLoader />
        {mapsQuotaExceeded && <QuotaBanner />}
        <Suspense fallback={<div className="p-6"><SkeletonList rows={4} /></div>}>
          <AppCoordinator showDemo={showDemo} onCloseDemo={handleCloseDemo} />
        </Suspense>
      </MobileNavigationProvider>
    </AppProvider>
  );
}
