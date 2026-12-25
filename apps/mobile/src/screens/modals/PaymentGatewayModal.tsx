import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
  Zap,
} from 'lucide-react-native';
import { useApp } from '../../context/MobileAppContext';
import { ApiService } from '../../core/api/apiService';
import { newAttemptKey } from '../../core/client/storeActions';
import {
  calculatePackageSessionsCount,
  resolveSessionDurationMinutes,
} from '../../core/booking/sessionDuration';
import type {
  CoursePackage,
  Instructor,
  PackageBookingStrategy,
  PaymentMethod,
} from '../../core/types';
import { openExternalUrl, triggerHaptic } from '../../services/nativeBridge';
import { MapViewCard } from '../../components/MapViewCard';
import {
  DREVO_COLORS,
  DREVO_RADII,
  DREVO_SHADOWS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onViewLessons?: () => void;
  instructor: Instructor;
  coursePackage: CoursePackage;
  bookingStrategy: PackageBookingStrategy;
  kickoffSlot?: { date: string; time: string };
  onSuccess?: () => void;
}

export const PaymentGatewayModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onViewLessons,
  instructor,
  coursePackage,
  bookingStrategy,
  kickoffSlot,
  onSuccess,
}) => {
  const {
    language,
    executePaymentCheckout,
    studentProfile,
    refreshPayment,
    pendingPaymentPackage,
  } = useApp();
  const isRtl = language === 'ar';

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('paymob_card');
  const [instapayRef, setInstapayRef] = useState<string>('');
  const [copiedIpa, setCopiedIpa] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState<string>('');
  const [completedPayment, setCompletedPayment] = useState<any | null>(null);

  // What the server can really charge. A method that is not set up is not shown.
  const [caps, setCaps] = useState<{ testMode: boolean; methods: Record<PaymentMethod, boolean>; instapayIpa: string } | null>(null);
  const [capsError, setCapsError] = useState(false);
  /** One key per attempt: sending the same attempt again never charges twice. */
  const attemptRef = useRef<{ key: string; of: string } | null>(null);

  const [walletPhone, setWalletPhone] = useState(studentProfile.phone || '');

  const [pendingAction, setPendingAction] = useState<{
    payment: any;
    iframeUrl?: string;
    redirectUrl?: string;
    fawryReferenceCode?: string;
    gatewayProvider?: string;
    gatewayStatus?: string;
  } | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCompletedPayment(null);
    setPendingAction(null);
    setPaymentError('');
    setCapsError(false);
    void ApiService.getPaymentCapabilities().then((c) => {
      if (!c.success && !c.methods) { setCapsError(true); return; }
      const methods = c.methods!;
      setCaps({ testMode: Boolean(c.testMode), methods, instapayIpa: c.instapayIpa ?? '' });
      setPaymentMethod((m) => (methods[m] ? m : (Object.keys(methods) as PaymentMethod[]).find((k) => methods[k]) ?? m));
    });
  }, [isOpen]);

  const checkPayment = async (): Promise<boolean> => {
    if (!pendingAction?.payment?.id) return false;
    const r = await refreshPayment(pendingAction.payment.id);
    if (r.done) {
      setCompletedPayment({ ...pendingAction.payment, gatewayStatus: 'verified_in_escrow' });
      setPendingAction(null);
      onSuccess?.();
    } else if (r.failed) {
      setPendingAction(null);
      attemptRef.current = null;
      setPaymentError(isRtl ? 'لم تتم عملية الدفع. حاول مرة أخرى.' : 'The payment did not go through. Please try again.');
    }
    return r.done || r.failed;
  };
  const checkRef = useRef(checkPayment);
  checkRef.current = checkPayment;
  useEffect(() => {
    // A card or wallet is checked often. Cash and transfers are confirmed later, so a slow check is enough.
    if (!pendingAction?.payment?.id) return;
    const timer = setInterval(() => void checkRef.current(), pendingAction.gatewayStatus === 'pending_gateway' ? 4000 : 20000);
    return () => clearInterval(timer);
  }, [pendingAction]);

  if (!isOpen) return null;

  const totalAmount = coursePackage.priceEgp;
  const merchantIpa = caps?.instapayIpa ?? '';
  const sessionDurationMinutes = resolveSessionDurationMinutes(instructor);
  const sessionCount = calculatePackageSessionsCount(coursePackage.hours, sessionDurationMinutes);
  const perSessionEgp = Math.round(totalAmount / Math.max(1, sessionCount));

  const handleCopyIpa = async () => {
    triggerHaptic('light');
    setCopiedIpa(true);
    setTimeout(() => setCopiedIpa(false), 2000);
    try {
      await Share.share({ message: merchantIpa });
    } catch {
      // Visual confirmation already shown
    }
  };

  const validateBeforeSubmit = (): string | null => {
    if (paymentMethod === 'instapay') {
      if (instapayRef.trim().length < 5) {
        return isRtl
          ? 'يرجى إدخال الرقم المرجعي الحقيقي لتحويل إنستاباي (٥ أحرف أو أرقام على الأقل).'
          : 'Please enter the InstaPay Transaction Reference Number (minimum 5 characters).';
      }
    }
    if (paymentMethod === 'vodafone_cash') {
      const cleaned = walletPhone.replace(/\D/g, '');
      const local = cleaned.startsWith('20') ? '0' + cleaned.slice(2) : cleaned;
      if (!/^01[0125]\d{8}$/.test(local)) {
        return isRtl
          ? 'يرجى إدخال رقم محفظة إلكترونية مصري صحيح مكون من ١١ رقماً (010/011/012/015).'
          : 'Please enter a valid 11-digit Egyptian mobile wallet number (010/011/012/015).';
      }
    }
    return null;
  };

  const handleManualStatusCheck = async () => {
    setIsCheckingStatus(true);
    setPaymentError('');
    try {
      if (!(await checkPayment())) setPaymentError(isRtl ? 'لم يصل تأكيد الدفع بعد.' : 'The payment is not confirmed yet.');
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleProcessPayment = async () => {
    setPaymentError('');
    const validationError = validateBeforeSubmit();
    if (validationError) {
      setPaymentError(validationError);
      return;
    }

    if (isProcessing) return;
    setIsProcessing(true);
    const of = [paymentMethod, coursePackage.id, instructor.id, kickoffSlot?.date, kickoffSlot?.time, instapayRef, walletPhone].join('|');
    if (attemptRef.current?.of !== of) attemptRef.current = { key: newAttemptKey(), of };

    try {
      const res = await executePaymentCheckout({
        packageId: coursePackage.id,
        packageTitle: coursePackage.title,
        packageTitleAr: coursePackage.titleAr,
        hours: coursePackage.hours,
        priceEgp: coursePackage.priceEgp,
        instructorId: instructor.id,
        instructorName: instructor.name,
        instructorAvatar: instructor.avatar,
        instructorPhone: instructor.phone,
        strategy: bookingStrategy,
        sessionDurationMinutes,
        paymentMethod,
        instapayReference: instapayRef.trim(),
        instapayIpa: merchantIpa,
        mobileWalletNumber: walletPhone,
        kickoffSlot,
        centerRequestMatch: pendingPaymentPackage?.centerRequestMatch,
        selectedPoint:
          pendingPaymentPackage?.selectedPoint ||
          pendingPaymentPackage?.centerRequestMatch?.selectedPoint,
        pickupCoordinates:
          pendingPaymentPackage?.pickupCoordinates ||
          pendingPaymentPackage?.selectedPoint?.coordinates ||
          pendingPaymentPackage?.centerRequestMatch?.pickupCoordinates ||
          pendingPaymentPackage?.centerRequestMatch?.selectedPoint?.coordinates,
        pickupLocation:
          pendingPaymentPackage?.selectedPoint?.nameEn ||
          pendingPaymentPackage?.centerRequestMatch?.selectedPoint?.nameEn,
        pickupLocationAr:
          pendingPaymentPackage?.selectedPoint?.nameAr ||
          pendingPaymentPackage?.centerRequestMatch?.selectedPoint?.nameAr,
      }, attemptRef.current.key);

      if (!res.success) {
        // After a clear refusal the next tap is a new attempt. After a lost connection it repeats this one.
        if (res.gatewayStatus !== 'unknown') attemptRef.current = null;
        setPaymentError((isRtl ? res.messageAr : res.messageEn) || (isRtl ? 'حدث خطأ. حاول مرة أخرى.' : 'Something went wrong. Please try again.'));
        return;
      }

      if (
        res.requiresClientAction ||
        res.gatewayStatus === 'pending_gateway' ||
        res.gatewayStatus === 'awaiting_fawry_cash' || res.gatewayStatus === 'awaiting_review'
      ) {
        setPendingAction({
          payment: res.payment,
          iframeUrl: res.iframeUrl,
          redirectUrl: res.redirectUrl,
          fawryReferenceCode: res.fawryReferenceCode,
          gatewayProvider: res.gatewayProvider,
          gatewayStatus: res.gatewayStatus,
        });
        return;
      }

      if (res.payment) {
        setCompletedPayment(res.payment);
        if (onSuccess) onSuccess();
      }
    } finally {
      setIsProcessing(false);
    }
  };


  const resolvedPickupPoint =
    pendingPaymentPackage?.selectedPoint ||
    pendingPaymentPackage?.centerRequestMatch?.selectedPoint;
  const resolvedPickupCoords =
    pendingPaymentPackage?.pickupCoordinates ||
    resolvedPickupPoint?.coordinates ||
    pendingPaymentPackage?.centerRequestMatch?.pickupCoordinates ||
    instructor.coordinates ||
    (typeof instructor.lat === 'number' && typeof instructor.lng === 'number'
      ? { lat: instructor.lat, lng: instructor.lng }
      : undefined);
  const resolvedPickupLabel =
    (isRtl
      ? resolvedPickupPoint?.nameAr ||
        resolvedPickupPoint?.nameEn ||
        instructor.addressAr ||
        instructor.locationAreaAr
      : resolvedPickupPoint?.nameEn ||
        resolvedPickupPoint?.nameAr ||
        instructor.address ||
        instructor.locationArea) ||
    (isRtl ? 'نقطة التدريب المتفق عليها' : 'Agreed pickup spot');

  const paymentMethodLabel = (() => {
    if (!completedPayment) return '';
    const raw = String(
      completedPayment.gatewayProvider || completedPayment.paymentMethod || ''
    ).toLowerCase();
    if (raw.includes('instapay')) return isRtl ? 'إنستاباي' : 'InstaPay';
    if (raw.includes('fawry')) return isRtl ? 'فوري' : 'Fawry Pay';
    if (raw.includes('vodafone') || raw.includes('wallet')) {
      return isRtl ? 'محفظة إلكترونية' : 'Mobile Wallet';
    }
    if (raw.includes('card') || raw.includes('paymob')) {
      return isRtl ? 'بطاقة بنكية' : 'Bank Card';
    }
    return completedPayment.gatewayProvider || completedPayment.paymentMethod;
  })();

  const referenceDisplay =
    completedPayment?.referenceCode ||
    completedPayment?.gatewayRef ||
    completedPayment?.id ||
    '';

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <Pressable accessibilityRole="button" style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          {/* Header with Unified Checkout Stepper */}
          <View style={styles.header}>
            <View style={[styles.headerRow, rtlRow(isRtl)]}>
              <View style={[styles.headerLeft, rtlRow(isRtl)]}>
                <View style={styles.headerIcon}>
                  <ShieldCheck size={20} color="#FFFFFF" />
                </View>
                <View style={styles.headerTextWrap}>
                  <View style={[styles.headerTitleRow, rtlRow(isRtl)]}>
                    <Text style={[styles.headerTitle, rtlText(isRtl)]}>
                      {completedPayment
                        ? isRtl
                          ? 'تم تأكيد الحجز'
                          : 'Booking Confirmed'
                        : isRtl
                        ? 'إتمام الدفع'
                        : 'Payment'}
                    </Text>
                    <View style={[styles.escrowTag, rtlRow(isRtl)]}>
                      <Lock size={11} color={DREVO_COLORS.cobalt} />
                      <Text style={styles.escrowTagText}>
                        {caps?.testMode ? (isRtl ? 'وضع تجريبي' : 'Test mode') : isRtl ? 'دفع آمن' : 'Secure payment'}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.headerSub, rtlText(isRtl)]}>
                    {isRtl
                      ? 'أموال الباقة محمية وتُصرف حصة بحصة'
                      : 'Protected · The coach is paid per lesson'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.75}
                onPress={onClose}
                style={styles.closeBtn}
                accessibilityLabel={isRtl ? 'إغلاق' : 'Close'}
              >
                <X size={18} color={DREVO_COLORS.ink} />
              </TouchableOpacity>
            </View>

            <View style={[styles.stepperRow, rtlRow(isRtl)]}>
              <View style={[styles.stepperSeg, { backgroundColor: DREVO_COLORS.cobalt }]} />
              <View style={[styles.stepperSeg, { backgroundColor: DREVO_COLORS.cobalt }]} />
              <View
                style={[
                  styles.stepperSeg,
                  {
                    backgroundColor: completedPayment
                      ? DREVO_COLORS.emerald
                      : DREVO_COLORS.border,
                  },
                ]}
              />
            </View>
          </View>

          {/* Content Body */}
          {completedPayment ? (
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.successCard}>
                <View style={styles.successIconCircle}>
                  <CheckCircle2 size={28} color={DREVO_COLORS.emerald} />
                </View>
                <Text style={styles.successTitle}>
                  {isRtl ? 'تم حجز الحصة وتأمين الباقة!' : 'Lesson Booked!'}
                </Text>
                <Text style={styles.successSub}>
                  {isRtl
                    ? `تم تأمين ${Number(completedPayment.amountEgp || totalAmount).toLocaleString()} ج.م · رصيد ${sessionCount} حصص جاهز`
                    : `${Number(completedPayment.amountEgp || totalAmount).toLocaleString()} EGP secured · ${sessionCount} lesson credits ready`}
                </Text>
              </View>

              <View style={styles.receiptCard}>
                <View style={[styles.receiptRow, rtlRow(isRtl)]}>
                  <Text style={[styles.receiptLabel, rtlText(isRtl)]}>
                    {isRtl ? 'الرقم المرجعي' : 'Reference'}
                  </Text>
                  <Text style={[styles.receiptValueMono, styles.tabular]}>{referenceDisplay}</Text>
                </View>
                <View style={styles.divider} />
                <View style={[styles.receiptRow, rtlRow(isRtl)]}>
                  <Text style={[styles.receiptLabel, rtlText(isRtl)]}>
                    {isRtl ? 'المدرب المعتمد' : 'Coach'}
                  </Text>
                  <Text style={[styles.receiptValueBold, rtlText(isRtl)]}>
                    {isRtl
                      ? instructor.nameAr || completedPayment.instructorName
                      : completedPayment.instructorName || instructor.name}
                  </Text>
                </View>
                {kickoffSlot ? (
                  <>
                    <View style={styles.divider} />
                    <View style={[styles.receiptRow, rtlRow(isRtl)]}>
                      <Text style={[styles.receiptLabel, rtlText(isRtl)]}>
                        {isRtl ? 'أول حصة' : 'First lesson'}
                      </Text>
                      <Text style={[styles.receiptValueBold, styles.tabular]}>
                        {kickoffSlot.date} · {kickoffSlot.time}
                      </Text>
                    </View>
                  </>
                ) : null}
                <View style={styles.divider} />
                <View style={[styles.receiptRow, rtlRow(isRtl)]}>
                  <Text style={[styles.receiptLabel, rtlText(isRtl)]}>
                    {isRtl ? 'وسيلة الدفع' : 'Payment method'}
                  </Text>
                  <Text style={[styles.receiptValueBold, rtlText(isRtl)]}>
                    {paymentMethodLabel}
                  </Text>
                </View>
                <View style={styles.divider} />
                <View style={[styles.receiptRow, rtlRow(isRtl)]}>
                  <Text style={[styles.receiptLabel, rtlText(isRtl)]}>
                    {isRtl ? 'حماية الدفع' : 'Payment protection'}
                  </Text>
                  <View style={[styles.escrowInline, rtlRow(isRtl)]}>
                    <ShieldCheck size={15} color={DREVO_COLORS.emerald} />
                    <Text style={styles.escrowInlineText}>
                      {isRtl ? 'يُدفع للمدرب حصة بحصة' : 'Coach is paid per lesson'}
                    </Text>
                  </View>
                </View>
              </View>

              {resolvedPickupCoords ? (
                <View style={styles.mapCardWrap}>
                  <View style={[styles.mapHeaderRow, rtlRow(isRtl)]}>
                    <View style={[styles.mapHeaderLeft, rtlRow(isRtl)]}>
                      <MapPin size={15} color={DREVO_COLORS.cobalt} />
                      <Text style={styles.mapHeaderTitle}>
                        {isRtl ? 'نقطة الالتقاء المؤكدة' : 'Pickup Map'}
                      </Text>
                    </View>
                    <Text style={[styles.mapHeaderLabel, rtlText(isRtl)]} numberOfLines={1}>
                      {resolvedPickupLabel}
                    </Text>
                  </View>
                  <MapViewCard
                    centerName={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                    address={resolvedPickupLabel}
                    coordinates={resolvedPickupCoords}
                    points={resolvedPickupPoint ? [resolvedPickupPoint] : undefined}
                    selectedPointId={resolvedPickupPoint?.id}
                    height={155}
                    isRtl={isRtl}
                  />
                </View>
              ) : null}

              <View style={[styles.infoBanner, rtlRow(isRtl)]}>
                <Clock size={16} color={DREVO_COLORS.cobalt} style={{ marginTop: 2 }} />
                <Text style={[styles.infoBannerText, rtlText(isRtl)]}>
                  {isRtl
                    ? 'إلغاء وتعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل · استرداد ٥٠٪ عند الإلغاء قبل ٢–٦ ساعات · مغلق قبل ساعتين من البدء.'
                    : 'Free cancel or reschedule 6+ hrs before lesson · 50% refund between 2–6 hrs · Locked within 2 hrs of start.'}
                </Text>
              </View>
            </ScrollView>
          ) : pendingAction ? (
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.gatewayPendingCard}>
                <View style={[styles.gatewayPendingTop, rtlRow(isRtl)]}>
                  <View style={[styles.gatewayProviderRow, rtlRow(isRtl)]}>
                    <ShieldCheck size={16} color={DREVO_COLORS.cobalt} />
                    <Text style={styles.gatewayProviderName}>
                      {pendingAction.gatewayProvider ||
                        (isRtl ? 'بوابة الدفع المباشر' : 'Live Payment Gateway')}
                    </Text>
                  </View>
                  <View style={styles.pendingPill}>
                    <Text style={styles.pendingPillText}>
                      {isRtl
                        ? pendingAction.gatewayStatus === 'awaiting_fawry_cash'
                          ? 'بانتظار السداد عبر فوري'
                          : 'بانتظار تأكيد الدفع'
                        : 'Waiting for payment'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.gatewayPendingDesc, rtlText(isRtl)]}>
                  {pendingAction.gatewayStatus === 'awaiting_review'
                    ? isRtl
                      ? 'استلمنا الرقم المرجعي. سيراجع فريقنا التحويل ثم نفعّل باقتك ونرسل لك إشعاراً. يمكنك إغلاق هذه الصفحة.'
                      : 'We have your reference. Our team will check the transfer, then activate your package and notify you. You can close this page.'
                    : pendingAction.iframeUrl
                    ? isRtl
                      ? 'أكمل إدخال بيانات البطاقة وتأكيد الحماية ثلاثية الأبعاد داخل نافذة الدفع الآمنة:'
                      : 'Complete your card authorization via the encrypted Paymob Accept checkout:'
                    : pendingAction.fawryReferenceCode
                    ? isRtl
                      ? `كود السداد الفوري لدى منافذ فوري أو تطبيق ماي فوري هو: ${pendingAction.fawryReferenceCode}`
                      : `Present this Fawry Reference Code at any Fawry POS or myFawry app: ${pendingAction.fawryReferenceCode}`
                    : isRtl
                    ? 'افتح رابط تأكيد المحفظة لإتمام خصم المبلغ:'
                    : 'Complete the mobile wallet authorization via the link below:'}
                </Text>
              </View>

              {pendingAction.fawryReferenceCode ? (
                <View style={styles.fawryCodeBox}>
                  <Text style={styles.fawryCodeLabel}>
                    {isRtl ? 'كود الدفع في فوري' : 'OFFICIAL FAWRY BILL REFERENCE'}
                  </Text>
                  <Text style={[styles.fawryCodeValue, styles.tabular]}>
                    {pendingAction.fawryReferenceCode}
                  </Text>
                </View>
              ) : null}

              {pendingAction.iframeUrl ? (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => openExternalUrl(pendingAction.iframeUrl!)}
                  style={[styles.externalGatewayBtn, rtlRow(isRtl)]}
                >
                  <ExternalLink size={16} color="#FFFFFF" />
                  <Text style={styles.externalGatewayBtnText}>
                    {isRtl ? 'فتح نافذة بايموب المشفرة للدفع' : 'Open Secure Paymob Checkout'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {pendingAction.redirectUrl ? (
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => openExternalUrl(pendingAction.redirectUrl!)}
                  style={[styles.walletExternalBtn, rtlRow(isRtl)]}
                >
                  <ExternalLink size={16} color="#FFFFFF" />
                  <Text style={styles.externalGatewayBtnText}>
                    {isRtl ? 'متابعة تأكيد الدفع عبر المحفظة' : 'Authorize Mobile Wallet Payment'}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {paymentError ? (
                <View style={[styles.errorBanner, rtlRow(isRtl)]}>
                  <AlertCircle size={16} color={DREVO_COLORS.crimson} />
                  <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{paymentError}</Text>
                </View>
              ) : null}

              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={handleManualStatusCheck}
                disabled={isCheckingStatus}
                style={[styles.verifyNowBtn, rtlRow(isRtl)]}
              >
                {isCheckingStatus ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <RefreshCw size={15} color="#FFFFFF" />
                )}
                <Text style={styles.verifyNowBtnText}>
                  {isRtl ? 'التحقق من حالة السداد الآن' : 'Verify Payment Status Now'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          ) : (
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Package & Pickup Summary Card */}
              <View style={styles.summaryCard}>
                <View style={[styles.summaryTopRow, rtlRow(isRtl)]}>
                  <View style={[styles.summaryLeft, rtlRow(isRtl)]}>
                    <View style={styles.summaryIconBox}>
                      <CalendarCheck size={20} color={DREVO_COLORS.cobalt} />
                    </View>
                    <View style={styles.summaryTextWrap}>
                      <Text style={[styles.summaryKicker, rtlText(isRtl)]}>
                        {isRtl ? 'الباقة المختارة' : 'SELECTED PACKAGE'}
                      </Text>
                      <Text style={[styles.summaryTitle, rtlText(isRtl)]}>
                        {isRtl ? coursePackage.titleAr : coursePackage.title}
                      </Text>
                      <View style={[styles.summaryMetaRow, rtlRow(isRtl)]}>
                        <Car size={13} color={DREVO_COLORS.cobalt} />
                        <Text style={[styles.summaryMetaText, styles.tabular, rtlText(isRtl)]}>
                          {coursePackage.hours} {isRtl ? 'ساعة' : 'Hours'} ·{' '}
                          {isRtl ? instructor.nameAr || instructor.name : instructor.name} (
                          {instructor.vehicleModel})
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View style={styles.summaryPriceBox}>
                    <Text style={[styles.summaryPriceNum, styles.tabular]}>
                      {totalAmount.toLocaleString()}
                    </Text>
                    <Text style={styles.summaryPriceUnit}>{isRtl ? 'ج.م' : 'EGP'}</Text>
                  </View>
                </View>

                <View style={[styles.summaryFooterRow, rtlRow(isRtl)]}>
                  {kickoffSlot ? (
                    <View style={[styles.summaryFootItem, rtlRow(isRtl)]}>
                      <Clock size={13} color={DREVO_COLORS.cobalt} />
                      <Text style={[styles.summaryFootText, styles.tabular]}>
                        {kickoffSlot.date} · {kickoffSlot.time}
                      </Text>
                    </View>
                  ) : null}
                  <View style={[styles.summaryFootItem, rtlRow(isRtl), { flex: 1 }]}>
                    <MapPin size={13} color={DREVO_COLORS.cobalt} />
                    <Text style={[styles.summaryFootText, rtlText(isRtl)]} numberOfLines={1}>
                      {resolvedPickupLabel}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Payment Method Selector Grid */}
              <View style={styles.methodsSection}>
                <Text style={[styles.sectionLabel, rtlText(isRtl)]}>
                  {isRtl ? 'اختر وسيلة الدفع:' : 'Select payment method:'}
                </Text>

                <View style={styles.methodsGrid}>
                  {(
                    [
                      {
                        id: 'instapay' as PaymentMethod,
                        bg: DREVO_COLORS.cobalt,
                        title: isRtl ? 'إنستاباي' : 'InstaPay',
                        sub: isRtl ? 'تحويل لحظي عبر إنستاباي' : 'Instant bank transfer (IPN)',
                        icon: <Zap size={18} color="#FFFFFF" />,
                      },
                      {
                        id: 'paymob_card' as PaymentMethod,
                        bg: '#1D4ED8',
                        title: isRtl ? 'البطاقات البنكية' : 'Bank Cards',
                        sub: isRtl ? 'فيزا · ماستركارد · ميزة' : 'Visa · Mastercard · Meeza',
                        icon: <CreditCard size={18} color="#FFFFFF" />,
                      },
                      {
                        id: 'vodafone_cash' as PaymentMethod,
                        bg: DREVO_COLORS.crimson,
                        title: isRtl ? 'محافظ الهاتف' : 'Mobile Wallets',
                        sub: isRtl
                          ? 'فودافون · أورنج · اتصالات · وي'
                          : 'Vodafone · Orange · Etisalat',
                        icon: <Smartphone size={18} color="#FFFFFF" />,
                      },
                      {
                        id: 'fawry' as PaymentMethod,
                        bg: DREVO_COLORS.amberIcon,
                        title: isRtl ? 'فوري كاش' : 'Fawry Pay',
                        sub: isRtl ? 'الدفع بكود مرجعي في أي منفذ' : 'Cash code at Fawry POS',
                        icon: <Building2 size={18} color="#FFFFFF" />,
                      },
                    ] as const
                  ).filter((m) => caps?.methods[m.id]).map((m) => {
                    const active = paymentMethod === m.id;
                    return (
                      <TouchableOpacity accessibilityRole="button"
                        key={m.id}
                        activeOpacity={0.85}
                        onPress={() => {
                          triggerHaptic('light');
                          setPaymentError('');
                          setPaymentMethod(m.id);
                        }}
                        style={[
                          styles.methodCard,
                          rtlRow(isRtl),
                          active ? styles.methodCardActive : styles.methodCardIdle,
                        ]}
                      >
                        <View style={[styles.methodIconBox, { backgroundColor: m.bg }]}>
                          {m.icon}
                        </View>
                        <View style={styles.methodTextWrap}>
                          <Text style={[styles.methodTitle, rtlText(isRtl)]}>{m.title}</Text>
                          <Text style={[styles.methodSub, rtlText(isRtl)]} numberOfLines={1}>
                            {m.sub}
                          </Text>
                        </View>
                        {active ? (
                          <View style={styles.methodCheck}>
                            <Check size={13} strokeWidth={2.5} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {caps?.testMode ? (
                <View style={[styles.sandboxBanner, rtlRow(isRtl)]}>
                  <Text style={[styles.sandboxTitle, rtlText(isRtl)]}>
                    {isRtl ? 'وضع تجريبي: لن يُخصم أي مبلغ.' : 'Test mode: no money will be taken.'}
                  </Text>
                </View>
              ) : null}
              {capsError || (caps && !Object.values(caps.methods).some(Boolean)) ? (
                <View style={[styles.errorBanner, rtlRow(isRtl)]}>
                  <AlertCircle size={16} color={DREVO_COLORS.crimson} />
                  <Text style={[styles.errorBannerText, rtlText(isRtl)]}>
                    {isRtl ? 'الدفع غير متاح الآن. حاول مرة أخرى لاحقاً.' : 'Payment is not available right now. Please try again later.'}
                  </Text>
                </View>
              ) : null}

              {/* TAB 1: INSTAPAY */}
              {paymentMethod === 'instapay' ? (
                <View style={styles.panelCard}>
                  <View style={[styles.panelHeader, rtlRow(isRtl)]}>
                    <View style={styles.panelIconBlue}>
                      <Zap size={16} color={DREVO_COLORS.cobalt} />
                    </View>
                    <Text style={[styles.panelHeaderTitle, rtlText(isRtl)]}>
                      {isRtl ? 'التحويل الفوري عبر إنستاباي' : 'InstaPay Instant Transfer (IPN)'}
                    </Text>
                  </View>

                  <View style={[styles.instapayGrid, rtlRow(isRtl)]}>
                    <View style={styles.instapayInfoCol}>
                      <Text style={[styles.fieldSubLabel, rtlText(isRtl)]}>
                        {isRtl ? 'عنوان الدفع اللحظي:' : 'Official Merchant IPA:'}
                      </Text>
                      <View style={[styles.ipaBox, rtlRow(isRtl)]}>
                        <Text style={styles.ipaText} numberOfLines={1}>
                          {merchantIpa}
                        </Text>
                        <TouchableOpacity accessibilityRole="button" onPress={handleCopyIpa} style={{ padding: 4 }}>
                          {copiedIpa ? (
                            <CheckCircle2 size={16} color={DREVO_COLORS.emerald} />
                          ) : (
                            <Copy size={16} color={DREVO_COLORS.cobalt} />
                          )}
                        </TouchableOpacity>
                      </View>

                      <Text style={[styles.fieldSubLabel, rtlText(isRtl), { marginTop: 8 }]}>
                        {isRtl ? 'المبلغ المطلوب تحويله:' : 'Exact Transfer Amount:'}
                      </Text>
                      <View style={[styles.amountReadoutBox, rtlRow(isRtl)]}>
                        <Text style={[styles.amountReadoutVal, styles.tabular]}>
                          {totalAmount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                        </Text>
                        <Text style={[styles.amountReadoutSub, styles.tabular]}>
                          {isRtl ? `(${perSessionEgp} ج.م/حصة)` : `(${perSessionEgp}/lesson)`}
                        </Text>
                      </View>
                    </View>

                  </View>

                  <View style={styles.refInputWrap}>
                    <Text style={[styles.inputLabel, rtlText(isRtl)]}>
                      {isRtl
                        ? 'الرقم المرجعي لتحويل إنستاباي (مطلوب):'
                        : 'InstaPay Reference Number (Required):'}
                    </Text>
                    <TextInput
                      value={instapayRef}
                      onChangeText={setInstapayRef}
                      placeholder={isRtl ? 'مثال: ٤٨٢٩١٠٣' : 'e.g. IPN4829103'}
                      placeholderTextColor="#6B7189"
                      style={[styles.textInput, styles.monoLtr]}
                    />
                    <Text style={[styles.inputHelp, rtlText(isRtl)]}>
                      {isRtl
                        ? 'أدخل رقم المرجع الظاهر في إيصال إنستاباي حتى نجد تحويلك.'
                        : 'Enter the reference number from your InstaPay receipt so we can find your transfer.'}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* TAB 2: BANK CARDS */}
              {paymentMethod === 'paymob_card' ? (
                <View style={styles.panelCard}>
                  <View style={[styles.panelHeaderSplit, rtlRow(isRtl)]}>
                    <View style={[styles.panelHeaderLeft, rtlRow(isRtl)]}>
                      <View style={styles.panelIconBlue}>
                        <CreditCard size={16} color={DREVO_COLORS.cobalt} />
                      </View>
                      <Text style={[styles.panelHeaderTitle, rtlText(isRtl)]}>
                        {isRtl ? 'بطاقات فيزا، ماستركارد وميزة' : 'Visa, Mastercard & Meeza'}
                      </Text>
                    </View>
                    <Text style={styles.panelBadgeBlue}>
                      {isRtl ? 'عبر بايموب' : 'By Paymob'}
                    </Text>
                  </View>

                  <Text style={[styles.liveInfoCopy, rtlText(isRtl)]}>
                      {isRtl ? 'ستُدخل بيانات بطاقتك في صفحة بايموب الآمنة. لا يرى دريفو رقم بطاقتك ولا يحفظه.' : 'You enter your card on Paymob’s secure page. Drevo never sees or stores your card number.'}
                    </Text>
                </View>
              ) : null}

              {/* TAB 3: MOBILE WALLETS */}
              {paymentMethod === 'vodafone_cash' ? (
                <View style={styles.panelCard}>
                  <View style={[styles.panelHeader, rtlRow(isRtl)]}>
                    <View style={styles.panelIconCrimson}>
                      <Smartphone size={16} color={DREVO_COLORS.crimson} />
                    </View>
                    <Text style={[styles.panelHeaderTitle, rtlText(isRtl)]}>
                      {isRtl
                        ? 'محافظ الهاتف (فودافون كاش، أورنج، اتصالات، وي)'
                        : 'Mobile Cash Wallets'}
                    </Text>
                  </View>

                  <View>
                    <Text style={[styles.inputLabel, rtlText(isRtl)]}>
                      {isRtl
                        ? 'رقم محفظة الكاش (١١ رقماً):'
                        : 'Wallet Mobile Number (11 digits):'}
                    </Text>
                    <TextInput
                      value={walletPhone}
                      onChangeText={setWalletPhone}
                      keyboardType="phone-pad"
                      placeholder={isRtl ? '٠١٠٠٠٠٠٠٠٠٠' : '010XXXXXXXX'}
                      placeholderTextColor="#6B7189"
                      style={[styles.textInput, styles.monoLtr]}
                    />
                    <Text style={[styles.inputHelp, rtlText(isRtl)]}>
                      {isRtl ? 'سنرسل طلب الدفع إلى هذه المحفظة لتوافق عليه.' : 'We will send a payment request to this wallet for you to approve.'}
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* TAB 4: FAWRY PAY */}
              {paymentMethod === 'fawry' ? (
                <View style={styles.panelCard}>
                  <View style={[styles.panelHeaderSplit, rtlRow(isRtl)]}>
                    <View style={[styles.panelHeaderLeft, rtlRow(isRtl)]}>
                      <View style={styles.panelIconAmber}>
                        <Building2 size={16} color={DREVO_COLORS.amberIcon} />
                      </View>
                      <Text style={[styles.panelHeaderTitle, rtlText(isRtl)]}>
                        {isRtl ? 'الدفع نقدياً عبر منافذ فوري' : 'Fawry Retail Pay'}
                      </Text>
                    </View>
                    <Text style={styles.panelBadgeAmber}>
                      {isRtl ? 'كود دفع' : 'Payment code'}
                    </Text>
                  </View>
                  <Text style={[styles.liveInfoCopy, rtlText(isRtl)]}>
                    {isRtl
                      ? 'اضغط على تأكيد السداد لإصدار الرقم المرجعي الرسمي من فوري، ثم توجه لأقرب منفذ فوري أو تطبيق ماي فوري لإتمام الدفع.'
                      : 'Click below to generate your official Fawry payment reference code, payable at any Fawry outlet or myFawry app.'}
                  </Text>
                </View>
              ) : null}

              {paymentError ? (
                <View style={[styles.errorBanner, rtlRow(isRtl)]}>
                  <AlertCircle size={16} color={DREVO_COLORS.crimson} />
                  <Text style={[styles.errorBannerText, rtlText(isRtl)]}>{paymentError}</Text>
                </View>
              ) : null}
            </ScrollView>
          )}

          {/* Footer Actions */}
          <View style={[styles.footer, rtlRow(isRtl)]}>
            {!completedPayment && !pendingAction ? (
              <>
                <View style={styles.footerTotalBox}>
                  <Text style={[styles.footerTotalLabel, rtlText(isRtl)]}>
                    {isRtl ? 'الإجمالي المطلوب' : 'Total payable'}
                  </Text>
                  <Text style={[styles.footerTotalVal, styles.tabular]}>
                    {totalAmount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                  </Text>
                </View>

                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  disabled={isProcessing}
                  onPress={handleProcessPayment}
                  style={[
                    styles.payBtn,
                    rtlRow(isRtl),
                    isProcessing && { opacity: 0.55 },
                  ]}
                >
                  {isProcessing ? (
                    <>
                      <ActivityIndicator size="small" color="#FFFFFF" />
                      <Text style={styles.payBtnText}>
                        {isRtl ? 'جاري الاتصال...' : 'Connecting...'}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Lock size={16} color="#FFFFFF" />
                      <Text style={styles.payBtnText}>{isRtl ? 'دفع' : 'Pay'}</Text>
                      <View style={rtlFlip(isRtl)}>
                        <ArrowRight size={16} color="#FFFFFF" />
                      </View>
                    </>
                  )}
                </TouchableOpacity>
              </>
            ) : pendingAction ? (
              <View style={[styles.pendingFooterRow, rtlRow(isRtl)]}>
                <Text style={[styles.pendingFooterText, rtlText(isRtl)]}>
                  {isRtl
                    ? 'في انتظار تأكيد البوابة تلقائياً...'
                    : 'Listening for live gateway confirmation...'}
                </Text>
                <TouchableOpacity accessibilityRole="button"
                  activeOpacity={0.85}
                  onPress={() => setPendingAction(null)}
                  style={styles.changeMethodBtn}
                >
                  <Text style={styles.changeMethodText}>
                    {isRtl ? 'تغيير الوسيلة' : 'Change Method'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  if (onViewLessons) onViewLessons();
                  else onClose();
                }}
                style={styles.donePrimaryBtn}
              >
                <Text style={styles.payBtnText}>
                  {isRtl ? 'عرض حصصي وجدولة التدريب' : 'View My Lessons & Schedule'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(10, 18, 48, 0.65)',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    maxHeight: '94%',
    backgroundColor: DREVO_COLORS.canvas,
    borderTopLeftRadius: DREVO_RADII.sheetTop,
    borderTopRightRadius: DREVO_RADII.sheetTop,
    borderTopWidth: 1,
    borderColor: DREVO_COLORS.border,
    overflow: 'hidden',
    ...DREVO_SHADOWS.card,
  },
  header: {
    backgroundColor: DREVO_COLORS.surface,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
    gap: 10,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 12,
  },
  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  headerTitleRow: {
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  escrowTag: {
    alignItems: 'center',
    gap: 4,
  },
  escrowTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  headerSub: {
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  closeBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    backgroundColor: DREVO_COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    gap: 6,
  },
  stepperSeg: {
    flex: 1,
    height: 6,
    borderRadius: 99,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 20,
    gap: 16,
  },
  successCard: {
    padding: 20,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    gap: 8,
    ...DREVO_SHADOWS.cardSubtle,
  },
  successIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: DREVO_COLORS.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    textAlign: 'center',
  },
  successSub: {
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
    textAlign: 'center',
  },
  receiptCard: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
  },
  receiptRow: {
    paddingVertical: 12,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  divider: {
    height: 1,
    backgroundColor: DREVO_COLORS.surfaceMuted,
  },
  receiptLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  receiptValueMono: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  receiptValueBold: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  escrowInline: {
    alignItems: 'center',
    gap: 6,
  },
  escrowInlineText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.emerald,
  },
  mapCardWrap: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 10,
  },
  mapHeaderRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapHeaderLeft: {
    alignItems: 'center',
    gap: 6,
  },
  mapHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  mapHeaderLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
  },
  infoBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 10,
    alignItems: 'flex-start',
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  gatewayPendingCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 8,
  },
  gatewayPendingTop: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gatewayProviderRow: {
    alignItems: 'center',
    gap: 6,
  },
  gatewayProviderName: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  pendingPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.amberBorder,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
  },
  gatewayPendingDesc: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  fawryCodeBox: {
    padding: 20,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.amberSoft,
    borderWidth: 2,
    borderColor: DREVO_COLORS.amberBorder,
    alignItems: 'center',
    gap: 6,
  },
  fawryCodeLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
  },
  fawryCodeValue: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 3,
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  externalGatewayBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  walletExternalBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.crimson,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  externalGatewayBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  verifyNowBtn: {
    height: 50,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  verifyNowBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  summaryCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    gap: 12,
  },
  summaryTopRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLeft: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 12,
  },
  summaryIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  summaryKicker: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  summaryMetaRow: {
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  summaryMetaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  summaryPriceBox: {
    alignItems: 'flex-end',
  },
  summaryPriceNum: {
    fontSize: 22,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  summaryPriceUnit: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.inkMuted,
  },
  summaryFooterRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  summaryFootItem: {
    alignItems: 'center',
    gap: 6,
  },
  summaryFootText: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkSecondary,
  },
  methodsSection: {
    gap: 10,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  methodsGrid: {
    gap: 10,
  },
  methodCard: {
    minHeight: 68,
    padding: 14,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    gap: 12,
  },
  methodCardActive: {
    backgroundColor: DREVO_COLORS.cobaltSoft,
    borderColor: DREVO_COLORS.cobalt,
  },
  methodCardIdle: {
    backgroundColor: DREVO_COLORS.surface,
    borderColor: DREVO_COLORS.border,
  },
  methodIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  methodSub: {
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  methodCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sandboxBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  sandboxLeft: {
    flex: 1,
    minWidth: 180,
    alignItems: 'flex-start',
    gap: 10,
  },
  sandboxIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sandboxTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  sandboxSub: {
    fontSize: 11,
    color: DREVO_COLORS.inkMuted,
  },
  sandboxBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sandboxBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  panelCard: {
    padding: 16,
    borderRadius: DREVO_RADII.card,
    backgroundColor: DREVO_COLORS.surface,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    gap: 14,
  },
  panelHeader: {
    alignItems: 'center',
    gap: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  panelHeaderSplit: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: DREVO_COLORS.border,
  },
  panelHeaderLeft: {
    alignItems: 'center',
    gap: 10,
  },
  panelIconBlue: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobaltSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelIconCrimson: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelIconAmber: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panelHeaderTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  panelBadgeBlue: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  panelBadgeAmber: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amberIcon,
    ...DREVO_TYPE.mono,
  },
  instapayGrid: {
    gap: 12,
    alignItems: 'center',
  },
  instapayInfoCol: {
    flex: 1,
    minWidth: 0,
  },
  fieldSubLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: DREVO_COLORS.inkMuted,
    marginBottom: 4,
  },
  ipaBox: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  ipaText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    ...DREVO_TYPE.mono,
  },
  amountReadoutBox: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountReadoutVal: {
    fontSize: 13,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  amountReadoutSub: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  qrPreviewCard: {
    width: 116,
    padding: 10,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobaltBorder,
    alignItems: 'center',
    gap: 6,
  },
  qrOuterBox: {
    width: 78,
    height: 78,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    padding: 6,
  },
  qrGrid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    justifyContent: 'center',
    alignContent: 'center',
  },
  qrBlock: {
    width: 16,
    height: 16,
    borderRadius: 3,
  },
  qrCaption: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
    textAlign: 'center',
  },
  refInputWrap: {
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
    marginBottom: 6,
  },
  textInput: {
    height: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.borderStrong,
    color: DREVO_COLORS.ink,
    fontSize: 15,
    fontWeight: '600',
  },
  monoLtr: {
    textAlign: 'left',
    writingDirection: 'ltr',
    ...DREVO_TYPE.mono,
  },
  centerMono: {
    textAlign: 'center',
    ...DREVO_TYPE.mono,
  },
  cardSplitRow: {
    gap: 10,
  },
  inputHelp: {
    fontSize: 12,
    color: DREVO_COLORS.inkMuted,
    marginTop: 6,
  },
  liveInfoCopy: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '500',
    color: DREVO_COLORS.inkSecondary,
  },
  errorBanner: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: DREVO_COLORS.crimsonSoft,
    borderWidth: 1,
    borderColor: DREVO_COLORS.crimsonBorder,
    alignItems: 'center',
    gap: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: DREVO_COLORS.crimson,
  },
  footer: {
    backgroundColor: DREVO_COLORS.surface,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: Platform.OS === 'ios' ? 28 : 16,
    borderTopWidth: 1,
    borderTopColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  footerTotalBox: {
    flexShrink: 0,
  },
  footerTotalLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  footerTotalVal: {
    fontSize: 17,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
    ...DREVO_TYPE.mono,
  },
  payBtn: {
    flex: 1,
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...DREVO_SHADOWS.button,
  },
  donePrimaryBtn: {
    width: '100%',
    height: 52,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
    ...DREVO_SHADOWS.button,
  },
  payBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pendingFooterRow: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pendingFooterText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: DREVO_COLORS.inkMuted,
  },
  changeMethodBtn: {
    height: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.canvas,
    borderWidth: 1,
    borderColor: DREVO_COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeMethodText: {
    fontSize: 13,
    fontWeight: '700',
    color: DREVO_COLORS.inkSecondary,
  },
});
