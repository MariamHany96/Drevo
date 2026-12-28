import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  CheckCircle2,
} from 'lucide-react-native';

import { MobileAppProvider, useApp } from './src/context/MobileAppContext';
import {
  MobileNavigationProvider,
  useMobileNavigation,
} from './src/navigation/MobileNavigationContext';

import {
  DREVO_COLORS,
  DREVO_SHADOWS,
  rtlRow,
  rtlText,
} from './src/theme/drevoTheme';

import { MobileTopHeader } from './src/components/MobileTopHeader';
import { BottomTabBar } from './src/components/BottomTabBar';
import { AccountSwitcherSheet } from './src/screens/account/AccountSwitcherSheet';

import { DrevoSplashScreen } from './src/screens/onboarding/DrevoSplashScreen';
import { DrevoWelcomeScreen } from './src/screens/onboarding/DrevoWelcomeScreen';
import { DrevoLoginScreen } from './src/screens/onboarding/DrevoLoginScreen';
import { StudentOnboardingFlow } from './src/screens/onboarding/StudentOnboardingFlow';
import { InstructorOnboardingFlow } from './src/screens/onboarding/InstructorOnboardingFlow';

import { CenterPitchDemoScreen } from './src/screens/portals/CenterPitchDemoScreen';
import { AppLock } from './src/components/AppLock';
import { GlobalLoader } from './src/components/Feedback';
import { PREVIEW_FEATURES } from './src/core/config';
import { CenterPortalScreen } from './src/screens/portals/CenterPortalScreen';
import { InstructorDashboardScreen } from './src/screens/coach/InstructorDashboardScreen';

import { StudentLearnHomeScreen } from './src/screens/student/StudentLearnHomeScreen';
import { StudentProfileScreen } from './src/screens/profile/StudentProfileScreen';

import { CareDiagnosticsScreen } from './src/screens/life/CareDiagnosticsScreen';
import { WarningLightDetailModal } from './src/screens/life/WarningLightDetailModal';
import { ServiceCenterBookingModal } from './src/screens/life/ServiceCenterBookingModal';
import { RescueSosScreen } from './src/screens/life/RescueSosScreen';
import { LiveRescueDispatchModal } from './src/screens/life/LiveRescueDispatchModal';
import { CarsMarketplaceScreen } from './src/screens/life/CarsMarketplaceScreen';
import { InspectionCertificateModal } from './src/screens/life/InspectionCertificateModal';
import { CarComparisonDrawer } from './src/screens/life/CarComparisonDrawer';
import { GarageLogbookScreen } from './src/screens/life/GarageLogbookScreen';
import { AddServiceRecordModal } from './src/screens/life/AddServiceRecordModal';

import { StudentOnboardingModal } from './src/screens/modals/StudentOnboardingModal';
import { InstructorDiscoveryModal } from './src/screens/modals/InstructorDiscoveryModal';
import { PaymentGatewayModal } from './src/screens/payments/PaymentGatewayModal';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error) {
    console.error('Mobile App ErrorBoundary caught error:', error.message);
  }
  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.errorContainer}>
          <ScrollView contentContainerStyle={styles.errorScroll}>
            <Text style={styles.errorTitle}>حدث خطأ | Something went wrong</Text>
            <Text style={styles.errorText}>
              أعد تحميل الشاشة وحاول مرة أخرى.{'\n'}Reload the screen and try again.
            </Text>
            <TouchableOpacity
              style={styles.errorButton}
              onPress={() => this.setState({ hasError: false, error: null })}
            >
              <Text style={styles.errorButtonText}>إعادة التحميل | Reload</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const DrevoMobileCoordinator: React.FC = () => {
  const {
    role,
    setRole,
    isRtl,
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

  const { activeTab, setActiveTab, showAccountSheet, setShowAccountSheet } =
    useMobileNavigation();

  const [showDemo, setShowDemo] = useState(false);
  const openDemo = PREVIEW_FEATURES ? () => { setShowAccountSheet(false); setShowDemo(true); } : undefined;
  const [showComparisonDrawer, setShowComparisonDrawer] = useState(false);
  const [showRescueModal, setShowRescueModal] = useState(false);
  const [showAddRecordModal, setShowAddRecordModal] = useState(false);
  const [coachPrefill, setCoachPrefill] = useState<{
    fullName: string;
    phone: string;
  } | null>(null);

  // Auto-advance Drevo Splash smoothly after 1.3s (matching web App.tsx)
  useEffect(() => {
    if (authScreen !== 'splash') return;
    const timer = setTimeout(() => {
      setAuthScreen('welcome');
    }, 1300);
    return () => clearTimeout(timer);
  }, [authScreen, setAuthScreen]);

  // Native hardware back button navigation stack (Android)
  useEffect(() => {
    const onHardwareBack = () => {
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
      if (showDemo) {
        setShowDemo(false);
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
      if (
        activeTab === 'care' ||
        activeTab === 'rescue' ||
        activeTab === 'cars' ||
        activeTab === 'garage'
      ) {
        setActiveTab('profile');
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBack
    );
    return () => sub.remove();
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
    showDemo,
    onboardingType,
    authScreen,
    activeTab,
    setActiveTab,
    setAuthScreen,
    setOnboardingType,
    setSelectedCarForInspection,
    setSelectedServiceCenter,
    setSelectedWarningLight,
    setShowAccountSheet,
    setShowInstructorDiscoveryModal,
    setShowOnboardingModal,
    setShowPaymentModal,
  ]);

  // Toast banner for booking & actions
  const toastBanner = showBookingSuccessToast ? (
    <View style={styles.toastContainer} pointerEvents="none">
      <View style={[styles.toastCard, rtlRow(isRtl)]}>
        <View style={styles.toastIconWrap}>
          <CheckCircle2 size={18} color={DREVO_COLORS.cobalt} />
        </View>
        <Text style={[styles.toastText, rtlText(isRtl)]} numberOfLines={2}>
          {showBookingSuccessToast}
        </Text>
      </View>
    </View>
  ) : null;

  // 1. Interactive Pitch Demo View
  if (showDemo) {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="light-content" />
        {toastBanner}
        <CenterPitchDemoScreen onExitDemo={() => setShowDemo(false)} />
      </View>
    );
  }

  // 3. Center Web/Mobile Portal View
  if (role === 'center') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="light-content" />
        {toastBanner}
        <CenterPortalScreen />
        <AccountSwitcherSheet
          isOpen={showAccountSheet}
          onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
        />
      </View>
    );
  }

  // 4. Student Onboarding Flow
  if (onboardingType === 'student' || onboardingType === 'role_select') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="dark-content" />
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
        <AccountSwitcherSheet
          isOpen={showAccountSheet}
          onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
        />
      </View>
    );
  }

  // 5. Instructor Onboarding Flow
  if (onboardingType === 'instructor') {
    const resolvedCoachPrefill =
      coachPrefill ||
      (studentProfile.onboarded && studentProfile.phone && studentProfile.name
        ? { fullName: studentProfile.name, phone: studentProfile.phone }
        : null);

    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="dark-content" />
        {toastBanner}
        <InstructorOnboardingFlow
          key={
            resolvedCoachPrefill
              ? `coach-${resolvedCoachPrefill.phone}`
              : 'coach-fresh'
          }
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
        <AccountSwitcherSheet
          isOpen={showAccountSheet}
          onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
        />
      </View>
    );
  }

  // 6. Drevo Splash Screen
  if (role !== 'instructor' && authScreen === 'splash') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="light-content" />
        {toastBanner}
        <DrevoSplashScreen
          onContinue={() => setAuthScreen('welcome')}
        />
      </View>
    );
  }

  // 7. Drevo Welcome Screen
  if (role !== 'instructor' && authScreen === 'welcome') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="light-content" />
        {toastBanner}
        <DrevoWelcomeScreen
          onGetStarted={() => startStudentOnboarding()}
          onAlreadyHaveAccount={() => setAuthScreen('login')}
          onContinueAsGuest={() => {
            continueAsGuest();
            setActiveTab('home');
          }}
          onOpenPitch={openDemo}
        />
        <AccountSwitcherSheet
          isOpen={showAccountSheet}
          onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
        />
      </View>
    );
  }

  // 8. Drevo Login Screen
  if (role !== 'instructor' && authScreen === 'login') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="dark-content" />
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
      </View>
    );
  }

  // 9. Coach / Instructor Main Screen
  if (role === 'instructor') {
    return (
      <View style={styles.rootContainer}>
        <StatusBar barStyle="light-content" />
        {toastBanner}
        <View style={styles.mainView}>
          <InstructorDashboardScreen />
        </View>
        <AccountSwitcherSheet
          isOpen={showAccountSheet}
          onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
        />
      </View>
    );
  }

  // 10. Student / Drevo Life Main Flow
  const comparedCars = cars.filter((c) => comparedCarIds.includes(c.id));
  const isLifeTab = PREVIEW_FEATURES && [
    'care',
    'rescue',
    'cars',
    'garage',
  ].includes(activeTab);

  const learnSectionTab: 'home' | 'coaches' | 'lessons' | 'learn' =
    activeTab === 'coaches' || activeTab === 'lessons' || activeTab === 'learn'
      ? activeTab
      : 'home';

  return (
    <View style={styles.rootContainer}>
      <StatusBar
        barStyle={isLifeTab ? 'dark-content' : 'light-content'}
      />

      {isLifeTab && <MobileTopHeader />}
      {toastBanner}

      <View style={styles.mainView}>
        {activeTab === 'profile' ? (
          <StudentProfileScreen />
        ) : isLifeTab && activeTab === 'care' ? (
          <CareDiagnosticsScreen
            onSelectWarningLight={(wl) => setSelectedWarningLight(wl)}
            onSelectServiceCenter={(sc) => setSelectedServiceCenter(sc)}
          />
        ) : isLifeTab && activeTab === 'rescue' ? (
          <RescueSosScreen onOpenActiveModal={() => setShowRescueModal(true)} />
        ) : isLifeTab && activeTab === 'cars' ? (
          <CarsMarketplaceScreen
            onOpenInspection={(car) => setSelectedCarForInspection(car)}
            onOpenComparison={() => setShowComparisonDrawer(true)}
          />
        ) : isLifeTab && activeTab === 'garage' ? (
          <GarageLogbookScreen
            onOpenAddRecord={() => setShowAddRecordModal(true)}
          />
        ) : (
          <StudentLearnHomeScreen sectionTab={learnSectionTab} />
        )}
      </View>


      {/* Bottom Navigation Tabs */}
      <BottomTabBar />

      {/* Account & Profile Switcher Sheet */}
      <AccountSwitcherSheet
        isOpen={showAccountSheet}
        onClose={() => setShowAccountSheet(false)}
          onOpenPitchDemo={openDemo}
      />

      {/* Modals & Sub-Flows */}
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
        <StudentOnboardingModal
          onClose={() => setShowOnboardingModal(false)}
        />
      )}

      {showInstructorDiscoveryModal && (
        <InstructorDiscoveryModal
          onClose={() => setShowInstructorDiscoveryModal(false)}
        />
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

    </View>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <MobileAppProvider>
        <MobileNavigationProvider>
          <AppLock>
            <DrevoMobileCoordinator />
          </AppLock>
          <GlobalLoader />
        </MobileNavigationProvider>
      </MobileAppProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#F6F7FA',
  },
  mainView: {
    flex: 1,
    overflow: 'hidden',
  },
  flex1: {
    flex: 1,
  },
  // Toast Banner
  toastContainer: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 36,
    left: 16,
    right: 16,
    zIndex: 999,
    alignItems: 'center',
  },
  toastCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D6E0FF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 10,
    width: '100%',
    maxWidth: 420,
    ...DREVO_SHADOWS.card,
  },
  toastIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#EBF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#0A1230',
    lineHeight: 17,
  },
  // Floating Emergency SOS Button
  floatingSosBtn: {
    position: 'absolute',
    bottom: 74,
    backgroundColor: DREVO_COLORS.crimson,
    borderRadius: 22,
    paddingHorizontal: 14,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    zIndex: 45,
    ...DREVO_SHADOWS.fab,
    shadowColor: DREVO_COLORS.crimson,
    shadowOpacity: 0.45,
    elevation: 8,
  },
  floatingSosText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  // Proximity Tracker Modal
  trackerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 18, 48, 0.55)',
    justifyContent: 'flex-end',
  },
  trackerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '92%',
    minHeight: '60%',
    paddingBottom: 24,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#D9DDE8',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 8,
  },
  trackerHeader: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E4E7EF',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackerTitleWrap: {
    alignItems: 'center',
    gap: 8,
  },
  trackerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0A1230',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#F0F2F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackerScroll: {
    padding: 16,
  },
  // Error boundary styles
  errorContainer: {
    flex: 1,
    backgroundColor: '#0A1230',
    justifyContent: 'center',
  },
  errorScroll: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
    color: '#C4CBDB',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  errorButton: {
    backgroundColor: DREVO_COLORS.cobalt,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  errorButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
