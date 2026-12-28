import { useEffect, useRef, useState } from 'react';
import { ApiService } from '../api/apiService';
import { calculatePackageSessionsCount, resolveSessionDurationMinutes } from '../booking/sessionDuration';
import type { CoursePackage, Instructor, PackageBookingStrategy, PaymentMethod, PaymentProcessRequest, PaymentTransaction } from '../types';
import type { IconName } from '../types/components';
import type { CenterPoint, Coordinates } from '../utils/geoDistance';
import { translate, type TextKey } from '../utils/translate';
import { newAttemptKey, type createStoreActions } from './storeActions';

export interface CheckoutProps {
  isOpen: boolean;
  onClose: () => void;
  onViewLessons?: () => void;
  instructor: Instructor;
  coursePackage: CoursePackage;
  bookingStrategy: PackageBookingStrategy;
  kickoffSlot?: { date: string; time: string };
  onSuccess?: () => void;
}
type StoreActions = ReturnType<typeof createStoreActions>;
/** What differs between the two apps. */
interface Device {
  isRtl: boolean;
  phone: string;
  /** Where the lesson starts, chosen before the payment. */
  booking: { centerRequestMatch?: PaymentProcessRequest['centerRequestMatch'] & { pickupCoordinates?: Coordinates }; selectedPoint?: CenterPoint; pickupCoordinates?: Coordinates } | null;
  checkout: StoreActions['executePaymentCheckout'];
  refresh: StoreActions['refreshPayment'];
  copy: (text: string) => unknown;
  /** The card form opens in the browser of the phone, and not inside the window. */
  opensCardOutside?: boolean;
}
interface Waiting { payment?: PaymentTransaction; iframeUrl?: string; redirectUrl?: string; fawryReferenceCode?: string; gatewayProvider?: string; gatewayStatus?: string }

const METHODS: { id: PaymentMethod; icon: IconName; title: TextKey; text: TextKey }[] = [
  { id: 'instapay', icon: 'zap', title: 'payments.instapay', text: 'payments.instapayText' },
  { id: 'paymob_card', icon: 'creditCard', title: 'payments.card', text: 'payments.cardText' },
  { id: 'vodafone_cash', icon: 'smartphone', title: 'payments.wallet', text: 'payments.walletText' },
  { id: 'fawry', icon: 'building2', title: 'payments.fawry', text: 'payments.fawryText' },
];
const COPIED_MS = 2000;
/** A card or wallet is checked often. Cash and transfers are confirmed later, so a slow check is enough. */
const FAST_CHECK_MS = 4000, SLOW_CHECK_MS = 20000;
const WAITS = ['pending_gateway', 'awaiting_fawry_cash', 'awaiting_review'];

/** How the payment was made, in words for the receipt. */
function receiptMethod(payment: PaymentTransaction): string {
  const name = payment.gatewayProvider || payment.paymentMethod, raw = String(name ?? '').toLowerCase();
  if (raw.includes('instapay')) return translate('payments.receiptInstapay');
  if (raw.includes('fawry')) return translate('payments.receiptFawry');
  if (raw.includes('vodafone') || raw.includes('wallet')) return translate('payments.receiptWallet');
  if (raw.includes('card') || raw.includes('paymob')) return translate('payments.receiptCard');
  return name;
}
function isEgyptianMobile(typed: string) {
  const digits = typed.replace(/\D/g, '');
  return /^01[0125]\d{8}$/.test(digits.startsWith('20') ? `0${digits.slice(2)}` : digits);
}

/** Paying for a package: choosing how, waiting for the bank, and the receipt. */
export function usePaymentCheckout(props: CheckoutProps, device: Device) {
  const { isOpen, instructor, coursePackage, bookingStrategy, kickoffSlot, onSuccess } = props;
  const { isRtl, booking } = device;
  const [method, setMethod] = useState<PaymentMethod>('paymob_card');
  const [reference, setReference] = useState('');
  const [walletPhone, setWalletPhone] = useState(device.phone || '');
  const [isCopied, setIsCopied] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState('');
  const [waiting, setWaiting] = useState<Waiting | null>(null);
  const [paid, setPaid] = useState<PaymentTransaction | null>(null);
  /** What the server can really charge. A method that is not set up is not shown. */
  const [server, setServer] = useState<{ testMode: boolean; methods: Record<PaymentMethod, boolean>; instapayIpa: string } | null>(null);
  const [serverFailed, setServerFailed] = useState(false);
  /** One key per attempt: sending the same attempt again never charges twice. */
  const attempt = useRef<{ key: string; of: string } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setServerFailed(false);
    void ApiService.getPaymentCapabilities().then((c) => {
      if (!c.success && !c.methods) { setServerFailed(true); return; }
      const methods = c.methods!;
      setServer({ testMode: Boolean(c.testMode), methods, instapayIpa: c.instapayIpa ?? '' });
      setMethod((m) => (methods[m] ? m : (Object.keys(methods) as PaymentMethod[]).find((k) => methods[k]) ?? m));
    });
  }, [isOpen]);

  /** True when there is an answer, good or bad. */
  const check = async (): Promise<boolean> => {
    if (!waiting?.payment?.id) return false;
    const r = await device.refresh(waiting.payment.id);
    if (r.done) {
      setPaid({ ...waiting.payment, gatewayStatus: 'verified_in_escrow' });
      setWaiting(null);
      onSuccess?.();
    } else if (r.failed) {
      setWaiting(null);
      attempt.current = null;
      setError(translate('payments.notPaid'));
    }
    return r.done || r.failed;
  };
  const latestCheck = useRef(check);
  latestCheck.current = check;
  useEffect(() => {
    if (!waiting?.payment?.id) return;
    const timer = setInterval(() => void latestCheck.current(), waiting.gatewayStatus === 'pending_gateway' ? FAST_CHECK_MS : SLOW_CHECK_MS);
    return () => clearInterval(timer);
  }, [waiting]);
  const checkNow = async () => {
    setIsChecking(true);
    setError('');
    try {
      if (!(await check())) setError(translate('payments.notConfirmed'));
    } finally {
      setIsChecking(false);
    }
  };

  const instapayAddress = server?.instapayIpa ?? '';
  const sessionDurationMinutes = resolveSessionDurationMinutes(instructor);
  const lessons = calculatePackageSessionsCount(coursePackage.hours, sessionDurationMinutes);
  const match = booking?.centerRequestMatch, point = booking?.selectedPoint || match?.selectedPoint;

  const wrongDetails = () => {
    if (method === 'instapay' && reference.trim().length < 5) return translate('payments.referenceShort');
    if (method === 'vodafone_cash' && !isEgyptianMobile(walletPhone)) return translate('payments.walletWrong');
    return null;
  };
  const pay = async () => {
    const wrong = wrongDetails();
    setError(wrong ?? '');
    if (wrong || isPaying) return;
    setIsPaying(true);
    const of = [method, coursePackage.id, instructor.id, kickoffSlot?.date, kickoffSlot?.time, reference, walletPhone].join('|');
    if (attempt.current?.of !== of) attempt.current = { key: newAttemptKey(), of };
    try {
      const res = await device.checkout({
        packageId: coursePackage.id, packageTitle: coursePackage.title, packageTitleAr: coursePackage.titleAr, hours: coursePackage.hours, priceEgp: coursePackage.priceEgp,
        instructorId: instructor.id, instructorName: instructor.name, instructorAvatar: instructor.avatar, instructorPhone: instructor.phone,
        strategy: bookingStrategy, sessionDurationMinutes, paymentMethod: method,
        instapayReference: reference.trim(), instapayIpa: instapayAddress, mobileWalletNumber: walletPhone, kickoffSlot,
        centerRequestMatch: match, selectedPoint: point,
        pickupCoordinates: booking?.pickupCoordinates || booking?.selectedPoint?.coordinates || match?.pickupCoordinates || match?.selectedPoint?.coordinates,
        pickupLocation: booking?.selectedPoint?.nameEn || match?.selectedPoint?.nameEn,
        pickupLocationAr: booking?.selectedPoint?.nameAr || match?.selectedPoint?.nameAr,
      }, attempt.current.key);
      if (!res.success) {
        // After a clear refusal the next press is a new attempt. After a lost connection it repeats this one.
        if (res.gatewayStatus !== 'unknown') attempt.current = null;
        setError((isRtl ? res.messageAr : res.messageEn) || translate('payments.failed'));
      } else if (res.requiresClientAction || WAITS.includes(res.gatewayStatus ?? '')) {
        const { payment, iframeUrl, redirectUrl, fawryReferenceCode, gatewayProvider, gatewayStatus } = res;
        setWaiting({ payment, iframeUrl, redirectUrl, fawryReferenceCode, gatewayProvider, gatewayStatus });
      } else if (res.payment) {
        setPaid(res.payment);
        onSuccess?.();
      }
    } finally {
      setIsPaying(false);
    }
  };

  const coachName = isRtl ? instructor.nameAr || instructor.name : instructor.name;
  const place = (isRtl
    ? point?.nameAr || point?.nameEn || instructor.addressAr || instructor.locationAreaAr
    : point?.nameEn || point?.nameAr || instructor.address || instructor.locationArea) || translate('payments.agreedPlace');
  const coordinates = booking?.pickupCoordinates || point?.coordinates || match?.pickupCoordinates || instructor.coordinates
    || (typeof instructor.lat === 'number' && typeof instructor.lng === 'number' ? { lat: instructor.lat, lng: instructor.lng } : undefined);
  const money = (amount: number) => translate('payments.egp', { amount: amount.toLocaleString() });
  const code = waiting?.fawryReferenceCode;

  return {
    isRtl, error,
    step: paid ? 'paid' : waiting ? 'waiting' : 'choose',
    isTestMode: Boolean(server?.testMode),
    isUnavailable: serverFailed || Boolean(server && !Object.values(server.methods).some(Boolean)),
    total: money(coursePackage.priceEgp),
    summary: {
      title: isRtl ? coursePackage.titleAr : coursePackage.title,
      hours: coursePackage.hours, coach: coachName, car: instructor.vehicleModel, price: coursePackage.priceEgp.toLocaleString(), slot: kickoffSlot, place,
    },
    method,
    methods: METHODS.filter((m) => server?.methods[m.id]).map((m) => ({
      id: m.id, icon: m.icon, title: translate(m.title), text: translate(m.text), isChosen: m.id === method, choose: () => { setError(''); setMethod(m.id); },
    })),
    instapay: {
      address: instapayAddress, isCopied, reference, setReference,
      perLesson: translate('payments.perLesson', { amount: Math.round(coursePackage.priceEgp / Math.max(1, lessons)) }),
      copy: () => { setIsCopied(true); setTimeout(() => setIsCopied(false), COPIED_MS); void device.copy(instapayAddress); },
    },
    wallet: { phone: walletPhone, setPhone: setWalletPhone },
    isPaying, pay,
    waiting: waiting && {
      title: waiting.gatewayProvider || translate('payments.gateway'),
      badge: translate(waiting.gatewayStatus === 'awaiting_fawry_cash' ? 'payments.waitingCash' : 'payments.waiting'),
      text: waiting.gatewayStatus === 'awaiting_review' ? translate('payments.waitingReview')
        : waiting.iframeUrl ? translate(device.opensCardOutside ? 'payments.waitingCardOutside' : 'payments.waitingCard')
        : code ? translate('payments.waitingFawry', { code }) : translate('payments.waitingWallet'),
      cardUrl: waiting.iframeUrl, walletUrl: waiting.redirectUrl, code, isChecking, checkNow, change: () => setWaiting(null),
    },
    receipt: paid && {
      amount: Number(paid.amountEgp || coursePackage.priceEgp).toLocaleString(), lessons, reference: paid.referenceCode || paid.id || '',
      coach: isRtl ? instructor.nameAr || paid.instructorName : paid.instructorName || instructor.name,
      slot: kickoffSlot, method: receiptMethod(paid),
      map: coordinates && { centerName: coachName, address: place, coordinates, points: point && [point], selectedPointId: point?.id },
    },
    finish: () => (props.onViewLessons ?? props.onClose)(),
  } as const;
}
export type PaymentCheckout = ReturnType<typeof usePaymentCheckout>;
