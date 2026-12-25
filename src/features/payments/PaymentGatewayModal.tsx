import React, { useRef, useState, useEffect } from 'react';
import { isPaymobUrl, isSecureUrl } from '@core/utils/safeUrl';
import { useApp } from '@core/store/AppContext';
import { ApiService } from '@core/api/apiService';
import { newAttemptKey } from '@core/client/storeActions';
import {
  resolveSessionDurationMinutes,
  calculatePackageSessionsCount,
} from '@core/booking/sessionDuration';
import {
  Instructor,
  CoursePackage,
  PackageBookingStrategy,
  PaymentMethod,
} from '@core/types';
import {
  X,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Copy,
  CheckCircle2,
  Lock,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  Building2,
  RefreshCw,
  Zap,
  CalendarCheck,
  Car,
  Check,
  MapPin,
  Clock,
} from 'lucide-react';
import { MapComponent } from '@shared/ui';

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


  // Wallet
  const [walletPhone, setWalletPhone] = useState(studentProfile.phone || '');

  // External Gateway Action State (Paymob Iframe / Mobile Wallet Redirect / Fawry Cash Code)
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
    setCapsError(false);
    void ApiService.getPaymentCapabilities().then((c) => {
      if (!c.success && !c.methods) { setCapsError(true); return; }
      const methods = c.methods!;
      setCaps({ testMode: Boolean(c.testMode), methods, instapayIpa: c.instapayIpa ?? '' });
      setPaymentMethod((m) => (methods[m] ? m : (Object.keys(methods) as PaymentMethod[]).find((k) => methods[k]) ?? m));
    });
  }, [isOpen]);

  // Auto-poll pending gateway transactions (Paymob iframe / Fawry cash) until verified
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

  const handleCopyIpa = () => {
    navigator.clipboard?.writeText(merchantIpa);
    setCopiedIpa(true);
    setTimeout(() => setCopiedIpa(false), 2000);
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

      if (res.requiresClientAction || res.gatewayStatus === 'pending_gateway' || res.gatewayStatus === 'awaiting_fawry_cash' || res.gatewayStatus === 'awaiting_review') {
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
      ? resolvedPickupPoint?.nameAr || resolvedPickupPoint?.nameEn || instructor.addressAr || instructor.locationAreaAr
      : resolvedPickupPoint?.nameEn || resolvedPickupPoint?.nameAr || instructor.address || instructor.locationArea) ||
    (isRtl ? 'نقطة التدريب المتفق عليها' : 'Agreed pickup spot');

  return (
    <div
      data-testid="payment-gateway-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/65 backdrop-blur-sm overflow-y-auto selection:bg-[#0044FC] selection:text-white"
    >
      <div className="relative w-full max-w-xl bg-[#F6F7FA] border border-[#E4E7EF] rounded-t-[28px] sm:rounded-[24px] yd-card-shadow text-[#0A1230] max-h-[94vh] flex flex-col overflow-hidden dm-animate-in">
        {/* Header with Unified Checkout Stepper */}
        <div className="bg-white px-5 pt-4 pb-3 border-b border-[#E4E7EF] shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-[14px] bg-[#0044FC] flex items-center justify-center text-white shadow-[0_6px_18px_rgba(0,68,252,0.20)] shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[16px] leading-[22px] font-extrabold text-[#0A1230]">
                    {completedPayment
                      ? isRtl
                        ? 'تم تأكيد الحجز'
                        : 'Booking Confirmed'
                      : isRtl
                      ? 'إتمام الدفع'
                      : 'Payment'}
                  </h3>
                  <span className="text-[11px] font-bold text-[#0044FC] inline-flex items-center gap-1 whitespace-nowrap">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>
                      {caps?.testMode ? (isRtl ? 'وضع تجريبي' : 'Test mode') : isRtl ? 'دفع آمن' : 'Secure payment'}
                    </span>
                  </span>
                </div>
                <p className="text-[12px] leading-[17px] font-medium text-[#5F6582]">
                  {isRtl
                    ? 'أموال الباقة محمية وتُصرف حصة بحصة'
                    : 'Protected · The coach is paid per lesson'}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="payment-close-btn"
              onClick={onClose}
              aria-label={isRtl ? 'إغلاق' : 'Close'}
              className="w-11 h-11 rounded-[14px] border border-[#E4E7EF] bg-[#F6F7FA] hover:bg-[#EBEEF5] text-[#0A1230] flex items-center justify-center transition-colors cursor-pointer shrink-0 yd-press"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
            <div className="h-1.5 rounded-full bg-[#0044FC]" />
            <div className="h-1.5 rounded-full bg-[#0044FC]" />
            <div className={`h-1.5 rounded-full ${completedPayment ? 'bg-[#0B7A4B]' : 'bg-[#E4E7EF]'}`} />
          </div>
        </div>

        {/* Content Body */}
        {completedPayment ? (
          /* Payment Success & Receipt View */
          <div className="flex-1 overflow-y-auto space-y-4 p-5">
            <div className="p-5 rounded-[20px] bg-white border border-[#E4E7EF] text-center space-y-2.5 yd-card-subtle">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#E6F5EC] flex items-center justify-center text-[#0B7A4B] yd-pop">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-[20px] leading-[26px] font-extrabold tracking-[-0.015em] text-[#0A1230]">
                {isRtl ? 'تم حجز الحصة وتأمين الباقة!' : 'Lesson Booked!'}
              </h4>
              <p className="text-[13px] leading-[19px] font-medium text-[#5F6582] tabular-nums">
                {isRtl ? (
                  <>
                    تم تأمين{' '}
                    <strong className="font-extrabold text-[#0044FC]">
                      {completedPayment.amountEgp.toLocaleString()} ج.م
                    </strong>{' '}
                    · رصيد {sessionCount} حصص جاهز
                  </>
                ) : (
                  <>
                    <strong className="font-extrabold text-[#0044FC]">
                      {completedPayment.amountEgp.toLocaleString()} EGP
                    </strong>{' '}
                    secured · {sessionCount} lesson credits ready
                  </>
                )}
              </p>
            </div>

            <div className="px-4 py-1 rounded-[20px] bg-white border border-[#E4E7EF] divide-y divide-[#F0F2F7]">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[13px] font-medium text-[#5F6582] shrink-0 whitespace-nowrap">
                  {isRtl ? 'الرقم المرجعي' : 'Reference'}
                </span>
                <span dir="ltr" className="font-mono font-bold text-[#0A1230] text-[13px] tabular-nums text-end">
                  {completedPayment.referenceCode}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[13px] font-medium text-[#5F6582] shrink-0 whitespace-nowrap">
                  {isRtl ? 'المدرب المعتمد' : 'Coach'}
                </span>
                <span className="font-bold text-[14px] text-[#0A1230] text-end">
                  {isRtl ? instructor.nameAr || completedPayment.instructorName : completedPayment.instructorName}
                </span>
              </div>

              {kickoffSlot && (
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <span className="text-[13px] font-medium text-[#5F6582] shrink-0 whitespace-nowrap">
                    {isRtl ? 'أول حصة' : 'First lesson'}
                  </span>
                  <span className="font-bold text-[13px] text-[#0A1230] tabular-nums text-end">
                    {kickoffSlot.date} · {kickoffSlot.time}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between gap-4 py-3">
                <span className="text-[13px] font-medium text-[#5F6582] shrink-0 whitespace-nowrap">
                  {isRtl ? 'وسيلة الدفع' : 'Payment method'}
                </span>
                <span className="font-bold text-[13px] text-[#0A1230] text-end">
                  {(() => {
                    const raw = (completedPayment.gatewayProvider || completedPayment.paymentMethod || '').toLowerCase();
                    if (raw.includes('instapay')) return isRtl ? 'إنستاباي' : 'InstaPay';
                    if (raw.includes('fawry')) return isRtl ? 'فوري' : 'Fawry Pay';
                    if (raw.includes('vodafone') || raw.includes('wallet')) return isRtl ? 'محفظة إلكترونية' : 'Mobile Wallet';
                    if (raw.includes('card') || raw.includes('paymob')) return isRtl ? 'بطاقة بنكية' : 'Bank Card';
                    return completedPayment.gatewayProvider || completedPayment.paymentMethod;
                  })()}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-[13px] font-medium text-[#5F6582] shrink-0 whitespace-nowrap">
                  {isRtl ? 'حماية الدفع' : 'Payment protection'}
                </span>
                <span className="text-[#0B7A4B] text-[13px] font-bold inline-flex items-center gap-1.5 text-end">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'يُدفع للمدرب حصة بحصة' : 'Coach is paid per lesson'}</span>
                </span>
              </div>
            </div>

            {resolvedPickupCoords && (
              <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#0A1230] flex items-center gap-1.5 shrink-0">
                    <MapPin className="w-4 h-4 text-[#0044FC]" />
                    <span>{isRtl ? 'نقطة الالتقاء المؤكدة' : 'Pickup Map'}</span>
                  </span>
                  <span className="text-[12px] font-semibold text-[#5F6582] truncate">
                    {resolvedPickupLabel}
                  </span>
                </div>
                <MapComponent
                  centerName={isRtl ? instructor.nameAr || instructor.name : instructor.name}
                  address={resolvedPickupLabel}
                  coordinates={resolvedPickupCoords}
                  points={resolvedPickupPoint ? [resolvedPickupPoint] : undefined}
                  selectedPointId={resolvedPickupPoint?.id}
                  heightClassName="h-[155px]"
                  zoom={14}
                  isRtl={isRtl}
                />
              </div>
            )}

            <div className="p-3.5 rounded-[16px] bg-[#EBF0FF] border border-[#D6E0FF] flex items-start gap-2.5 text-[12px] leading-[18px] text-[#0A1230]">
              <Clock className="w-4 h-4 text-[#0044FC] shrink-0 mt-0.5" />
              <p className="font-medium text-[#3D4466]">
                {isRtl
                  ? 'إلغاء وتعديل مجاني قبل الحصة بـ ٦ ساعات على الأقل · استرداد ٥٠٪ عند الإلغاء قبل ٢–٦ ساعات · مغلق قبل ساعتين من البدء.'
                  : 'Free cancel or reschedule 6+ hrs before lesson · 50% refund between 2–6 hrs · Locked within 2 hrs of start.'}
              </p>
            </div>
          </div>
        ) : pendingAction ? (
          /* Live External Gateway Checkout (Paymob Iframe / Wallet 3DS / Fawry Reference) */
          <div className="flex-1 overflow-y-auto space-y-4 p-5 text-xs">
            <div className="p-4 rounded-[20px] bg-[#EBF0FF] border border-[#D6E0FF] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#0A1230] text-[15px] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0044FC]" />
                  <span>
                    {pendingAction.gatewayProvider ||
                      (isRtl ? 'بوابة الدفع المباشر' : 'Live Payment Gateway')}
                  </span>
                </span>
                <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#FFF4DC] border border-[#F5DFA8] text-[#B26A00] font-bold">
                  {isRtl
                    ? pendingAction.gatewayStatus === 'awaiting_fawry_cash'
                      ? 'بانتظار السداد عبر فوري'
                      : 'بانتظار تأكيد الدفع'
                    : 'Waiting for payment'}
                </span>
              </div>
              <p className="text-[13px] leading-[19px] text-[#3D4466] font-medium">
                {pendingAction.gatewayStatus === 'awaiting_review'
                  ? isRtl
                    ? 'استلمنا الرقم المرجعي. سيراجع فريقنا التحويل ثم نفعّل باقتك ونرسل لك إشعاراً. يمكنك إغلاق هذه الصفحة.'
                    : 'We have your reference. Our team will check the transfer, then activate your package and notify you. You can close this page.'
                  : pendingAction.iframeUrl
                  ? isRtl
                    ? 'أكمل إدخال بيانات البطاقة وتأكيد الحماية ثلاثية الأبعاد داخل نافذة الدفع المشفرة أدناه:'
                    : 'Complete your card authorization inside the encrypted Paymob Accept iframe below:'
                  : pendingAction.fawryReferenceCode
                  ? isRtl
                    ? `كود السداد الفوري لدى منافذ فوري أو تطبيق ماي فوري هو: ${pendingAction.fawryReferenceCode}`
                    : `Present this Fawry Reference Code at any Fawry POS or myFawry app: ${pendingAction.fawryReferenceCode}`
                  : isRtl
                  ? 'افتح رابط تأكيد المحفظة لإتمام خصم المبلغ:'
                  : 'Complete the mobile wallet authorization via the link below:'}
              </p>
            </div>

            {pendingAction.fawryReferenceCode && (
              <div className="p-5 rounded-[20px] bg-[#FFF4DC] border-2 border-[#F5DFA8] text-center space-y-2">
                <span className="text-[12px] font-bold text-[#B26A00] uppercase">
                  {isRtl ? 'كود الدفع في فوري' : 'Official Fawry Bill Reference'}
                </span>
                <div className="text-2xl font-mono tabular-nums font-black tracking-widest text-[#0A1230]">
                  {pendingAction.fawryReferenceCode}
                </div>
              </div>
            )}

            {isPaymobUrl(pendingAction.iframeUrl) && (
              <div className="rounded-[20px] overflow-hidden border border-[#C9CEDB] bg-white h-96">
                <iframe
                  src={pendingAction.iframeUrl}
                  title={isRtl ? 'بوابة الدفع الآمنة' : 'Paymob Secure Checkout'}
                  className="w-full h-full border-0"
                  allow="payment"
                />
              </div>
            )}

            {isSecureUrl(pendingAction.redirectUrl) && (
              <a
                href={pendingAction.redirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-[52px] rounded-[14px] bg-[#B42318] hover:bg-[#911C13] text-white font-bold text-[14px] flex items-center justify-center gap-2 shadow-sm yd-press"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{isRtl ? 'متابعة تأكيد الدفع عبر المحفظة' : 'Authorize Mobile Wallet Payment'}</span>
              </a>
            )}

            {paymentError && (
              <div className="p-3.5 rounded-[16px] bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] flex items-center gap-2 text-[13px] font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleManualStatusCheck}
              disabled={isCheckingStatus}
              className="w-full h-[50px] rounded-[14px] bg-[#0A1230] hover:bg-[#19234D] text-white font-bold text-[14px] flex items-center justify-center gap-2 cursor-pointer yd-press"
            >
              <RefreshCw className={`w-4 h-4 ${isCheckingStatus ? 'animate-spin' : ''}`} />
              <span>{isRtl ? 'التحقق من حالة السداد الآن' : 'Verify Payment Status Now'}</span>
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 p-5">
            {/* Package & Pickup Summary Card */}
            <div className="p-4 rounded-[20px] bg-white border border-[#E4E7EF] space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-[14px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <span className="text-[11px] font-bold text-[#0044FC] block uppercase tracking-wide">
                      {isRtl ? 'الباقة المختارة' : 'Selected Package'}
                    </span>
                    <h4 className="text-[15px] leading-[21px] font-extrabold text-[#0A1230]">
                      {isRtl ? coursePackage.titleAr : coursePackage.title}
                    </h4>
                    <p className="text-[13px] leading-[18px] text-[#5F6582] font-medium flex items-center gap-1.5 flex-wrap tabular-nums">
                      <Car className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                      <span>
                        {coursePackage.hours} {isRtl ? 'ساعة' : 'Hours'} ·{' '}
                        {isRtl ? instructor.nameAr || instructor.name : instructor.name} ({instructor.vehicleModel})
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-end shrink-0">
                  <span className="text-[22px] leading-[26px] font-mono tabular-nums font-extrabold text-[#0044FC] block">
                    {totalAmount.toLocaleString()}
                  </span>
                  <span className="text-[11px] text-[#5F6582] font-bold">{isRtl ? 'ج.م' : 'EGP'}</span>
                </div>
              </div>

              <div className="pt-2.5 border-t border-[#E4E7EF] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#3D4466] tabular-nums">
                {kickoffSlot && (
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Clock className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                    <span>{kickoffSlot.date} · {kickoffSlot.time}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                  <span className="truncate">{resolvedPickupLabel}</span>
                </span>
              </div>
            </div>

            {/* Payment Method Selector Cards (Unified Drevo Cobalt selection surface) */}
            <div className="space-y-2.5">
              <label className="block text-[15px] leading-[22px] font-bold text-[#0A1230]">
                {isRtl ? 'اختر وسيلة الدفع:' : 'Select payment method:'}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {caps?.methods.instapay && (
                <button
                  type="button"
                  data-testid="payment-method-instapay"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentMethod('instapay');
                  }}
                  className={`min-h-[68px] p-3.5 rounded-[16px] text-start flex items-center gap-3 transition-all cursor-pointer yd-press border-2 ${
                    paymentMethod === 'instapay'
                      ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/12'
                      : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-[12px] bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                    <Zap className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
                      {isRtl ? 'إنستاباي' : 'InstaPay'}
                    </span>
                    <span className="text-[12px] leading-[16px] font-medium text-[#5F6582] block truncate">
                      {isRtl ? 'تحويل لحظي عبر إنستاباي' : 'Instant bank transfer (IPN)'}
                    </span>
                  </span>
                  {paymentMethod === 'instapay' && (
                    <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </button>
                )}

                {caps?.methods.paymob_card && (
                <button
                  type="button"
                  data-testid="payment-method-paymob_card"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentMethod('paymob_card');
                  }}
                  className={`min-h-[68px] p-3.5 rounded-[16px] text-start flex items-center gap-3 transition-all cursor-pointer yd-press border-2 ${
                    paymentMethod === 'paymob_card'
                      ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/12'
                      : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-[12px] bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
                      {isRtl ? 'البطاقات البنكية' : 'Bank Cards'}
                    </span>
                    <span className="text-[12px] leading-[16px] font-medium text-[#5F6582] block truncate">
                      {isRtl ? 'فيزا · ماستركارد · ميزة' : 'Visa · Mastercard · Meeza'}
                    </span>
                  </span>
                  {paymentMethod === 'paymob_card' && (
                    <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </button>
                )}

                {caps?.methods.vodafone_cash && (
                <button
                  type="button"
                  data-testid="payment-method-vodafone_cash"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentMethod('vodafone_cash');
                  }}
                  className={`min-h-[68px] p-3.5 rounded-[16px] text-start flex items-center gap-3 transition-all cursor-pointer yd-press border-2 ${
                    paymentMethod === 'vodafone_cash'
                      ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/12'
                      : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-[12px] bg-[#B42318] text-white flex items-center justify-center shrink-0">
                    <Smartphone className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
                      {isRtl ? 'محافظ الهاتف' : 'Mobile Wallets'}
                    </span>
                    <span className="text-[12px] leading-[16px] font-medium text-[#5F6582] block truncate">
                      {isRtl ? 'فودافون · أورنج · اتصالات · وي' : 'Vodafone · Orange · Etisalat'}
                    </span>
                  </span>
                  {paymentMethod === 'vodafone_cash' && (
                    <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </button>
                )}

                {caps?.methods.fawry && (
                <button
                  type="button"
                  data-testid="payment-method-fawry"
                  onClick={() => {
                    setPaymentError('');
                    setPaymentMethod('fawry');
                  }}
                  className={`min-h-[68px] p-3.5 rounded-[16px] text-start flex items-center gap-3 transition-all cursor-pointer yd-press border-2 ${
                    paymentMethod === 'fawry'
                      ? 'bg-[#EBF0FF] border-[#0044FC] ring-2 ring-[#0044FC]/12'
                      : 'bg-white border-[#E4E7EF] hover:border-[#C9CEDB]'
                  }`}
                >
                  <span className="w-10 h-10 rounded-[12px] bg-[#B26A00] text-white flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="text-[14px] leading-[20px] font-bold text-[#0A1230] block">
                      {isRtl ? 'فوري كاش' : 'Fawry Pay'}
                    </span>
                    <span className="text-[12px] leading-[16px] font-medium text-[#5F6582] block truncate">
                      {isRtl ? 'الدفع بكود مرجعي في أي منفذ' : 'Cash code at Fawry POS'}
                    </span>
                  </span>
                  {paymentMethod === 'fawry' && (
                    <span className="w-6 h-6 rounded-full bg-[#0044FC] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </button>
                )}
              </div>
            </div>

            {caps?.testMode && (
              <p data-testid="test-mode-notice" className="p-3.5 rounded-[16px] bg-white border border-[#C9CEDB] text-[12px] font-bold text-[#0A1230]">
                {isRtl ? 'وضع تجريبي: لن يُخصم أي مبلغ.' : 'Test mode: no money will be taken.'}
              </p>
            )}
            {(capsError || (caps && !Object.values(caps.methods).some(Boolean))) && (
              <p className="p-3.5 rounded-[16px] bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] text-[13px] font-semibold">
                {isRtl ? 'الدفع غير متاح الآن. حاول مرة أخرى لاحقاً.' : 'Payment is not available right now. Please try again later.'}
              </p>
            )}

            {/* TAB 1: INSTAPAY VIEW */}
            {paymentMethod === 'instapay' && (
              <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] space-y-3.5 yd-card-subtle">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#E4E7EF]">
                  <span className="w-8 h-8 rounded-[10px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center font-bold">
                    <Zap className="w-4 h-4" />
                  </span>
                  <span className="text-[14px] font-bold text-[#0A1230]">
                    {isRtl ? 'التحويل الفوري عبر إنستاباي' : 'InstaPay Instant Transfer (IPN)'}
                  </span>
                </div>

                <div>
                  <div className="space-y-2.5">
                    <div>
                      <span className="text-[12px] text-[#5F6582] font-semibold block mb-1">
                        {isRtl ? 'عنوان الدفع اللحظي:' : 'Official Merchant IPA:'}
                      </span>
                      <div className="flex items-center justify-between px-3 py-2.5 rounded-[12px] bg-[#F6F7FA] border border-[#D6E0FF] font-mono text-[#0044FC] font-bold text-[13px]">
                        <span dir="ltr" className="truncate">{merchantIpa}</span>
                        <button
                          type="button"
                          onClick={handleCopyIpa}
                          className="p-1.5 hover:text-[#0030B8] text-[#0044FC] transition-colors cursor-pointer shrink-0"
                          title={isRtl ? 'نسخ العنوان' : 'Copy IPA'}
                        >
                          {copiedIpa ? <CheckCircle2 className="w-4 h-4 text-[#0B7A4B]" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[12px] text-[#5F6582] font-semibold block mb-1">
                        {isRtl ? 'المبلغ المطلوب تحويله:' : 'Exact Transfer Amount:'}
                      </span>
                      <div className="px-3 py-2.5 rounded-[12px] bg-[#F6F7FA] border border-[#E4E7EF] font-mono tabular-nums text-[#0A1230] text-[13px] font-extrabold flex justify-between items-center">
                        <span>{totalAmount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}</span>
                        <span className="text-[11px] font-medium text-[#5F6582]">
                          {isRtl ? `(${perSessionEgp} ج.م/حصة)` : `(${perSessionEgp}/lesson)`}
                        </span>
                      </div>
                    </div>
                  </div>

                </div>

                {/* Required User-Entered Transaction Reference */}
                <div className="pt-3 border-t border-[#E4E7EF]">
                  <label className="block text-[13px] font-bold text-[#0A1230] mb-1.5">
                    {isRtl ? 'الرقم المرجعي لتحويل إنستاباي (مطلوب):' : 'InstaPay Reference Number (Required):'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    data-testid="instapay-reference-input"
                    value={instapayRef}
                    onChange={(e) => setInstapayRef(e.target.value)}
                    placeholder={isRtl ? 'مثال: ٤٨٢٩١٠٣' : 'e.g. IPN4829103'}
                    className="w-full h-[50px] px-3.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono text-start text-[15px] focus:bg-white focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                  />
                  <p className="text-[12px] text-[#5F6582] mt-1.5">
                    {isRtl
                      ? 'أدخل رقم المرجع الظاهر في إيصال إنستاباي حتى نجد تحويلك.'
                      : 'Enter the reference number from your InstaPay receipt so we can find your transfer.'}
                  </p>
                </div>
              </div>
            )}

            {/* TAB 2: CREDIT / DEBIT CARD VIEW */}
            {paymentMethod === 'paymob_card' && (
              <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-[10px] bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-bold text-[#0A1230]">
                      {isRtl ? 'بطاقات فيزا، ماستركارد وميزة' : 'Visa, Mastercard & Meeza'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#0044FC] font-bold">
                    {isRtl ? 'عبر بايموب' : 'By Paymob'}
                  </span>
                </div>

                <p className="text-[14px] leading-[20px] text-[#3D4466] font-medium">
                    {isRtl ? 'ستُدخل بيانات بطاقتك في صفحة بايموب الآمنة. لا يرى دريفو رقم بطاقتك ولا يحفظه.' : 'You enter your card on Paymob’s secure page. Drevo never sees or stores your card number.'}
                  </p>
              </div>
            )}

            {/* TAB 3: MOBILE WALLETS */}
            {paymentMethod === 'vodafone_cash' && (
              <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] space-y-3">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#E4E7EF]">
                  <span className="w-8 h-8 rounded-[10px] bg-[#FDECEA] text-[#B42318] flex items-center justify-center">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <span className="text-[14px] font-bold text-[#0A1230]">
                    {isRtl ? 'محافظ الهاتف (فودافون كاش، أورنج، اتصالات، وي)' : 'Mobile Cash Wallets'}
                  </span>
                </div>

                <div>
                  <label className="block text-[13px] font-bold text-[#0A1230] mb-1.5">
                    {isRtl ? 'رقم محفظة الكاش (١١ رقماً):' : 'Wallet Mobile Number (11 digits):'}
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    data-testid="wallet-phone-input"
                    value={walletPhone}
                    onChange={(e) => setWalletPhone(e.target.value)}
                    placeholder={isRtl ? '٠١٠٠٠٠٠٠٠٠٠' : '010XXXXXXXX'}
                    className="w-full h-[50px] px-3.5 rounded-[14px] bg-[#F6F7FA] border border-[#C9CEDB] text-[#0A1230] font-mono tabular-nums text-start text-[15px] focus:bg-white focus:outline-none focus:border-[#0044FC] focus:ring-4 focus:ring-[#D6E0FF]"
                  />
                  <p className="text-[12px] text-[#5F6582] mt-1.5">
                    {isRtl ? 'سنرسل طلب الدفع إلى هذه المحفظة لتوافق عليه.' : 'We will send a payment request to this wallet for you to approve.'}
                  </p>
                </div>
              </div>
            )}

            {/* TAB 4: FAWRY PAY */}
            {paymentMethod === 'fawry' && (
              <div className="p-4 rounded-[20px] bg-white border border-[#D6E0FF] space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E4E7EF]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-[10px] bg-[#FFF4DC] text-[#B26A00] flex items-center justify-center">
                      <Building2 className="w-4 h-4" />
                    </span>
                    <span className="text-[14px] font-bold text-[#0A1230]">
                      {isRtl ? 'الدفع نقدياً عبر منافذ فوري' : 'Fawry Retail Pay'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#B26A00] font-mono font-bold">
                    {isRtl ? 'كود دفع' : 'Payment code'}
                  </span>
                </div>

                <p className="text-[13px] leading-[20px] font-medium text-[#3D4466]">
                  {isRtl
                    ? 'اضغط على تأكيد السداد لإصدار الرقم المرجعي الرسمي من فوري، ثم توجه لأقرب منفذ فوري أو تطبيق ماي فوري لإتمام الدفع.'
                    : 'Click below to generate your official Fawry payment reference code, payable at any Fawry outlet or myFawry app.'}
                </p>
              </div>
            )}

            {paymentError && (
              <div
                data-testid="payment-error-banner"
                className="p-3.5 rounded-[16px] bg-[#FDECEA] border border-[#F5C2C0] text-[#B42318] text-[13px] font-semibold flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

          </div>
        )}

        {/* Footer Actions */}
        <div className="bg-white px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#E4E7EF] shrink-0 flex items-center justify-between gap-3">
          {!completedPayment && !pendingAction ? (
            <>
              <div className="text-start shrink-0">
                <span className="text-[11px] font-medium text-[#5F6582] block">
                  {isRtl ? 'الإجمالي المطلوب' : 'Total payable'}
                </span>
                <span className="text-[17px] font-mono tabular-nums font-extrabold text-[#0A1230]">
                  {totalAmount.toLocaleString()} {isRtl ? 'ج.م' : 'EGP'}
                </span>
              </div>

              <div className="flex items-center flex-1 justify-end">
                <button
                  type="button"
                  data-testid="process-payment-btn"
                  onClick={handleProcessPayment}
                  disabled={isProcessing}
                  className="h-[52px] flex-1 sm:flex-initial sm:min-w-[170px] px-6 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(0,68,252,0.22)] flex items-center justify-center gap-2 whitespace-nowrap yd-press transition-transform disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                      <span>{isRtl ? 'جاري الاتصال...' : 'Connecting...'}</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>{isRtl ? 'دفع' : 'Pay'}</span>
                      <ArrowRight className="w-4 h-4 shrink-0 rtl:rotate-180" />
                    </>
                  )}
                </button>
              </div>
            </>
          ) : pendingAction ? (
            <div className="w-full flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[#5F6582]">
                {isRtl ? 'في انتظار تأكيد البوابة تلقائياً...' : 'Listening for live gateway confirmation...'}
              </span>
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="h-[46px] px-4 rounded-[14px] bg-[#F6F7FA] hover:bg-[#E9ECF3] text-[#3D4466] font-bold text-[13px] border border-[#E4E7EF] cursor-pointer yd-press"
              >
                {isRtl ? 'تغيير الوسيلة' : 'Change Method'}
              </button>
            </div>
          ) : (
            <div className="w-full flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="payment-success-done-btn"
                onClick={() => {
                  if (onViewLessons) {
                    onViewLessons();
                  } else {
                    onClose();
                  }
                }}
                className="h-[52px] w-full sm:w-auto px-6 rounded-[14px] bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold text-[15px] shadow-[0_6px_18px_rgba(0,68,252,0.22)] yd-press transition-transform cursor-pointer"
              >
                {isRtl ? 'عرض حصصي وجدولة التدريب' : 'View My Lessons & Schedule'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
