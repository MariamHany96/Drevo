import React, { lazy, useEffect, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { PREVIEW_FEATURES } from '@core/config';
import { registerAndroidBackHandler } from '@platform/nativeBridge';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import { MobileTopHeader } from '@navigation/MobileTopHeader';
import { MobileBottomTabs } from '@navigation/MobileBottomTabs';
import { AccountSwitcherSheet } from '@features/account/AccountSwitcherSheet';
import { StudentOnboardingFlow } from '@features/onboarding/StudentOnboardingFlow';
import { DrevoSplashScreen } from '@features/onboarding/DrevoSplashScreen';
import { DrevoWelcomeScreen } from '@features/onboarding/DrevoWelcomeScreen';
import { DrevoLoginScreen } from '@features/onboarding/DrevoLoginScreen';
import { StudentProfileView } from '@features/profile/StudentProfileView';
import { StudentOnboardingModal } from '@features/learn/StudentOnboardingModal';
import { InstructorDiscoveryModal } from '@features/learn/InstructorDiscoveryModal';
import { CheckCircle2 } from 'lucide-react';

const InstructorOnboardingFlow = lazy(() => import('@features/onboarding/InstructorOnboardingFlow').then((m) => ({ default: m.InstructorOnboardingFlow })));
const InstructorDashboard = lazy(() => import('@features/coach/InstructorDashboard').then((m) => ({ default: m.InstructorDashboard })));
const StudentLearnHome = lazy(() => import('@features/learn/StudentLearnHome').then((m) => ({ default: m.StudentLearnHome })));
const CareDiagnosticsHome = lazy(() => import('@features/life/care/CareDiagnosticsHome').then((m) => ({ default: m.CareDiagnosticsHome })));
const WarningLightDetailModal = lazy(() => import('@features/life/care/WarningLightDetailModal').then((m) => ({ default: m.WarningLightDetailModal })));
const ServiceCenterBookingModal = lazy(() => import('@features/life/care/ServiceCenterBookingModal').then((m) => ({ default: m.ServiceCenterBookingModal })));
const RescueSosHome = lazy(() => import('@features/life/rescue/RescueSosHome').then((m) => ({ default: m.RescueSosHome })));
const LiveRescueDispatchModal = lazy(() => import('@features/life/rescue/LiveRescueDispatchModal').then((m) => ({ default: m.LiveRescueDispatchModal })));
const CarsMarketplaceHome = lazy(() => import('@features/life/cars/CarsMarketplaceHome').then((m) => ({ default: m.CarsMarketplaceHome })));
const InspectionCertificateModal = lazy(() => import('@features/life/cars/InspectionCertificateModal').then((m) => ({ default: m.InspectionCertificateModal })));
const CarComparisonDrawer = lazy(() => import('@features/life/cars/CarComparisonDrawer').then((m) => ({ default: m.CarComparisonDrawer })));
const GarageLogbookHome = lazy(() => import('@features/life/garage/GarageLogbookHome').then((m) => ({ default: m.GarageLogbookHome })));
const AddServiceRecordModal = lazy(() => import('@features/life/garage/AddServiceRecordModal').then((m) => ({ default: m.AddServiceRecordModal })));
const PaymentGatewayModal = lazy(() => import('@features/payments/PaymentGatewayModal').then((m) => ({ default: m.PaymentGatewayModal })));

export const MobileAppShell: React.FC = () => {
  const {
    role,
    setRole,
    language,
    authScreen,
    setAuthScreen,
    continueAsGuest,
    studentProfile,
    selectedWarningLight,
    setSelectedWarningLight,
    selectedServiceCenter,
    setSelectedServiceCenter,
    selectedCarForInspection,
    setSelectedCarForInspection,
    cars,
    comparedCarIds,
    showOnboardingModal,
    setShowOnboardingModal,
    showInstructorDiscoveryModal,
    setShowInstructorDiscoveryModal,
    showBookingSuccessToast,
    onboardingType,
    setOnboardingType,
    startStudentOnboarding,
    startInstructorOnboarding,
    finishOnboarding,
    showPaymentModal,
    setShowPaymentModal,
    pendingPaymentPackage,
  } = useApp();

  const isRtl = language === 'ar';
  const { activeTab, setActiveTab, showAccountSheet, setShowAccountSheet } = useMobileNavigation();

  const [showComparisonDrawer, setShowComparisonDrawer] = useState(false);
  const [showRescueModal, setShowRescueModal] = useState(false);
  const [showAddRecordModal, setShowAddRecordModal] = useState(false);
  const [coachPrefill, setCoachPrefill] = useState<{ fullName: string; phone: string } | null>(null);

  // Auto-advance Drevo Splash smoothly after 1.3s (also tap-to-continue)
  useEffect(() => {
    if (authScreen !== 'splash') return;
    const t = window.setTimeout(() => {
      setAuthScreen('welcome');
    }, 1300);
    return () => window.clearTimeout(t);
  }, [authScreen, setAuthScreen]);

  // Native Android hardware back button navigation stack
  useEffect(() => {
    return registerAndroidBackHandler(() => {
      if (showAccountSheet) {
        setShowAccountSheet(false);
        return true;
      }
      if (showPaymentModal) {
        setShowPaymentModal(false);
        return true;
      }
      if (showAddRecordModal) {
        setShowAddRecordModal(false);
        return true;
      }
      if (showRescueModal) {
        setShowRescueModal(false);
        return true;
      }
      if (showInstructorDiscoveryModal) {
        setShowInstructorDiscoveryModal(false);
        return true;
      }
      if (showOnboardingModal) {
        setShowOnboardingModal(false);
        return true;
      }
      if (showComparisonDrawer) {
        setShowComparisonDrawer(false);
        return true;
      }
      if (selectedCarForInspection) {
        setSelectedCarForInspection(null);
        return true;
      }
      if (selectedServiceCenter) {
        setSelectedServiceCenter(null);
        return true;
      }
      if (selectedWarningLight) {
        setSelectedWarningLight(null);
        return true;
      }
      if (onboardingType) {
        setOnboardingType(null);
        return true;
      }
      if (authScreen === 'login') {
        setAuthScreen('welcome');
        return true;
      }
      if (activeTab === 'care' || activeTab === 'rescue' || activeTab === 'cars' || activeTab === 'garage') {
        setActiveTab('profile');
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    });
  }, [
    showAccountSheet,
    showPaymentModal,
    showAddRecordModal,
    showRescueModal,
    showInstructorDiscoveryModal,
    showOnboardingModal,
    showComparisonDrawer,
    selectedCarForInspection,
    selectedServiceCenter,
    selectedWarningLight,
    onboardingType,
    authScreen,
    activeTab,
  ]);

  const toastBanner = showBookingSuccessToast ? (
    <div className="fixed top-4 left-4 right-4 z-50 flex justify-center pointer-events-none">
      <div className="max-w-md w-full bg-white border border-[#D6E0FF] text-[#0A1230] px-4 py-3.5 rounded-[18px] yd-card-shadow flex items-center gap-2.5 yd-rise">
        <div className="w-7 h-7 rounded-[10px] bg-[#EBF0FF] flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-4 h-4 text-[#0044FC]" />
        </div>
        <p className="text-xs font-bold leading-snug">{showBookingSuccessToast}</p>
      </div>
    </div>
  ) : null;

  // Onboarding Flow Screens (Direct Student or Coach onboarding — no role selection onboarding step)
  if (onboardingType === 'student' || onboardingType === 'role_select') {
    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-[#F6F7FA]">
        {toastBanner}
        <StudentOnboardingFlow
          onComplete={() => {
            setCoachPrefill(null);
            setRole('student');
            setAuthScreen(null);
            finishOnboarding();
            setActiveTab('home');
          }}
          onCancel={() => {
            setCoachPrefill(null);
            finishOnboarding();
            if (!studentProfile.onboarded) {
              setAuthScreen('welcome');
            }
          }}
          onSwitchToInstructorFlow={(data) => {
            setCoachPrefill(data);
            startInstructorOnboarding();
          }}
          onContinueAsGuest={() => {
            setCoachPrefill(null);
            finishOnboarding();
            continueAsGuest();
            setActiveTab('home');
          }}
        />
        <AccountSwitcherSheet isOpen={showAccountSheet} onClose={() => setShowAccountSheet(false)} />
      </div>
    );
  }

  if (onboardingType === 'instructor') {
    const resolvedCoachPrefill =
      coachPrefill ||
      (studentProfile.onboarded && studentProfile.phone && studentProfile.name
        ? { fullName: studentProfile.name, phone: studentProfile.phone }
        : null);

    return (
      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto bg-[#F6F7FA]">
        {toastBanner}
        <InstructorOnboardingFlow
          key={resolvedCoachPrefill ? `coach-${resolvedCoachPrefill.phone}` : 'coach-fresh'}
          initialFullName={resolvedCoachPrefill?.fullName || ''}
          initialVerifiedPhone={resolvedCoachPrefill?.phone || ''}
          initialStep={resolvedCoachPrefill ? 2 : 1}
          onComplete={() => {
            setCoachPrefill(null);
            setRole('instructor');
            setAuthScreen(null);
            finishOnboarding();
          }}
          onCancel={() => {
            setCoachPrefill(null);
            finishOnboarding();
            if (!studentProfile.onboarded && role !== 'instructor') {
              setAuthScreen('login');
            }
          }}
        />
        <AccountSwitcherSheet isOpen={showAccountSheet} onClose={() => setShowAccountSheet(false)} />
      </div>
    );
  }

  // Drevo Entry / Splash / Welcome / Login Flow (for unauthenticated mobile learners)
  if (role !== 'instructor' && authScreen === 'splash') {
    return (
      <DrevoSplashScreen
        isRtl={isRtl}
        onContinue={() => setAuthScreen('welcome')}
      />
    );
  }

  if (role !== 'instructor' && authScreen === 'welcome') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col bg-white">
        {toastBanner}
        <DrevoWelcomeScreen
          onGetStarted={() => startStudentOnboarding()}
          onAlreadyHaveAccount={() => setAuthScreen('login')}
          onContinueAsGuest={() => {
            continueAsGuest();
            setActiveTab('home');
          }}
        />
        <AccountSwitcherSheet isOpen={showAccountSheet} onClose={() => setShowAccountSheet(false)} />
      </div>
    );
  }

  if (role !== 'instructor' && authScreen === 'login') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col bg-[#F6F7FA]">
        {toastBanner}
        <DrevoLoginScreen
          onBack={() => setAuthScreen('welcome')}
          onCreateNewAccount={() => {
            setCoachPrefill(null);
            startStudentOnboarding();
          }}
          onContinueAsGuest={() => {
            continueAsGuest();
            setActiveTab('home');
          }}
          onSuccess={(signedInRole) => {
            setRole(signedInRole);
            setAuthScreen(null);
            if (signedInRole === 'student') {
              setActiveTab('home');
            }
          }}
        />
      </div>
    );
  }

  // Coach / Instructor Mobile Screen (Unified full-bleed Drevo Cobalt Shell matching Student UI/UX)
  if (role === 'instructor') {
    return (
      <div className="flex-1 min-h-0 flex flex-col relative bg-[#F6F7FA] overflow-hidden">
        {toastBanner}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <InstructorDashboard />
        </main>
        <AccountSwitcherSheet isOpen={showAccountSheet} onClose={() => setShowAccountSheet(false)} />
      </div>
    );
  }

  const comparedCars = cars.filter((c) => comparedCarIds.includes(c.id));
  const isLifeTab =
    PREVIEW_FEATURES && (activeTab === 'care' || activeTab === 'rescue' || activeTab === 'cars' || activeTab === 'garage');
  const learnSectionTab: 'home' | 'coaches' | 'lessons' | 'learn' =
    activeTab === 'coaches' || activeTab === 'lessons' || activeTab === 'learn'
      ? activeTab
      : 'home';

  // Primary Student / Drevo 5-Tab + Life Mobile App Shell
  return (
    <div className="flex-1 min-h-0 flex flex-col relative bg-[#F6F7FA] overflow-hidden">
      {isLifeTab && <MobileTopHeader />}
      {toastBanner}

      <main
        data-mobile-scroll-container
        className={
          isLifeTab
            ? 'p-4 flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col'
            : 'flex-1 min-h-0 overflow-y-auto overflow-x-hidden flex flex-col'
        }
      >
        {activeTab === 'profile' ? (
          <StudentProfileView />
        ) : isLifeTab && activeTab === 'care' ? (
          <CareDiagnosticsHome
            onSelectWarningLight={(wl) => setSelectedWarningLight(wl)}
            onSelectServiceCenter={(sc) => setSelectedServiceCenter(sc)}
          />
        ) : isLifeTab && activeTab === 'rescue' ? (
          <RescueSosHome onOpenActiveModal={() => setShowRescueModal(true)} />
        ) : isLifeTab && activeTab === 'cars' ? (
          <CarsMarketplaceHome
            onOpenInspection={(car) => setSelectedCarForInspection(car)}
            onOpenComparison={() => setShowComparisonDrawer(true)}
          />
        ) : isLifeTab && activeTab === 'garage' ? (
          <GarageLogbookHome onOpenAddRecord={() => setShowAddRecordModal(true)} />
        ) : (
          <StudentLearnHome sectionTab={learnSectionTab} />
        )}
      </main>

      <MobileBottomTabs />

      {/* Modals & Bottom Sheets */}
      <AccountSwitcherSheet isOpen={showAccountSheet} onClose={() => setShowAccountSheet(false)} />

      {selectedWarningLight && (
        <WarningLightDetailModal
          light={selectedWarningLight}
          onClose={() => setSelectedWarningLight(null)}
          onBookService={() => {
            setSelectedWarningLight(null);
            setActiveTab('care');
          }}
          onCallRescue={() => {
            setSelectedWarningLight(null);
            setActiveTab('rescue');
          }}
        />
      )}

      {selectedServiceCenter && (
        <ServiceCenterBookingModal
          serviceCenter={selectedServiceCenter}
          onClose={() => setSelectedServiceCenter(null)}
        />
      )}

      {selectedCarForInspection && (
        <InspectionCertificateModal
          car={selectedCarForInspection}
          onClose={() => setSelectedCarForInspection(null)}
        />
      )}

      {showComparisonDrawer && (
        <CarComparisonDrawer
          cars={comparedCars}
          onClose={() => setShowComparisonDrawer(false)}
          onOpenInspection={(c) => {
            setShowComparisonDrawer(false);
            setSelectedCarForInspection(c);
          }}
        />
      )}

      {showOnboardingModal && (
        <StudentOnboardingModal onClose={() => setShowOnboardingModal(false)} />
      )}

      {showInstructorDiscoveryModal && (
        <InstructorDiscoveryModal onClose={() => setShowInstructorDiscoveryModal(false)} />
      )}

      {showRescueModal && (
        <LiveRescueDispatchModal onClose={() => setShowRescueModal(false)} />
      )}

      {showAddRecordModal && (
        <AddServiceRecordModal onClose={() => setShowAddRecordModal(false)} />
      )}

      {showPaymentModal && pendingPaymentPackage && (
        <PaymentGatewayModal
          isOpen={showPaymentModal}
          onClose={() => setShowPaymentModal(false)}
          onViewLessons={() => {
            setShowPaymentModal(false);
            setActiveTab('lessons');
          }}
          instructor={pendingPaymentPackage.instructor}
          coursePackage={pendingPaymentPackage.pkg}
          bookingStrategy={pendingPaymentPackage.strategy}
          kickoffSlot={pendingPaymentPackage.kickoffSlot}
        />
      )}
    </div>
  );
};
