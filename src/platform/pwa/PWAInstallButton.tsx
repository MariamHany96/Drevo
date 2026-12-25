import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { usePWAInstall } from './usePWAInstall';
import { useApp } from '@core/store/AppContext';
import {
  Download,
  Share,
  PlusSquare,
  Smartphone,
  Check,
  Copy,
  AlertCircle,
  WifiOff,
  QrCode,
} from 'lucide-react';
import { Button, Modal } from '@shared/ui';

export const OfflineIndicator: React.FC = () => {
  const { isOnline } = usePWAInstall();
  const { language } = useApp();
  const isRtl = language === 'ar';

  if (isOnline) return null;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className="bg-[#0A1230] text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 z-50 shrink-0"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
      <span>
        {isRtl
          ? 'أنت غير متصل بالإنترنت — يتم عرض النسخة المحفوظة مؤقتاً'
          : 'You are offline — showing cached Drevo demo shell'}
      </span>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'banner' | 'pill' }> = ({
  variant = 'pill',
}) => {
  const { isInstallable, isInstalled, isIOS, isIOSSafari, install } = usePWAInstall();
  const { language } = useApp();
  const isRtl = language === 'ar';
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const demoUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const { protocol, host, hostname } = window.location;
    if (hostname.startsWith('ais-dev-')) {
      return `${protocol}//${host.replace(/^ais-dev-/, 'ais-pre-')}`;
    }
    return window.location.origin;
  }, []);

  useEffect(() => {
    if (!showIOSGuide || !demoUrl || isIOS) return;
    let active = true;
    QRCode.toDataURL(demoUrl, {
      width: 220,
      margin: 2,
      color: {
        dark: '#0A1230',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [showIOSGuide, demoUrl, isIOS]);

  // If already running in standalone Home Screen / PWA mode, suppress install prompt
  if (isInstalled) {
    return null;
  }

  const handleCopyUrl = async () => {
    if (!demoUrl) return;
    try {
      await navigator.clipboard.writeText(demoUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  const handlePrimaryPress = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowIOSGuide(true);
    }
  };

  const renderBanner = () => (
    <div className="p-3.5 rounded-[20px] dm-herohead text-white flex items-center justify-between gap-3 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <img
          src="/apple-touch-icon.png"
          alt="Drevo"
          className="w-10 h-10 rounded-[12px] border border-white/25 shrink-0 object-cover"
        />
        <div className="min-w-0">
          <span className="font-extrabold text-[13px] block truncate">
            {isRtl ? 'تثبيت دريفو على الآيفون' : 'Install Drevo on iPhone'}
          </span>
          <span className="text-[11px] text-white/85 block truncate">
            {isIOS
              ? isRtl
                ? 'أضفه للشاشة الرئيسية في خطوتين عبر سفاري'
                : 'Add to iOS Home Screen via Safari Share'
              : isRtl
              ? 'امسح QR أو أضف للشاشة الرئيسية للعرض على آيفون'
              : 'Scan QR or add to iOS Home Screen for demo'}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={handlePrimaryPress}
        data-testid={isInstallable ? 'pwa-install-app-btn' : 'pwa-install-ios-btn'}
        className="px-3.5 py-2 min-h-[38px] rounded-[12px] bg-white text-[#0044FC] hover:bg-[#EBF0FF] font-bold text-xs shadow-xs yd-press shrink-0 cursor-pointer whitespace-nowrap"
      >
        {isInstallable
          ? isRtl
            ? 'تثبيت الآن'
            : 'Install'
          : isRtl
          ? 'تثبيت iOS'
          : 'Install iOS'}
      </button>
    </div>
  );

  return (
    <>
      {variant === 'banner' ? (
        renderBanner()
      ) : isInstallable ? (
        <button
          type="button"
          onClick={handlePrimaryPress}
          data-testid="pwa-install-app-btn"
          className="px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white shadow-2xs yd-press flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          title={isRtl ? 'تثبيت دريفو على جهازك' : 'Install Drevo on your device'}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isRtl ? 'تثبيت التطبيق' : 'Install App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          data-testid="pwa-install-ios-btn"
          className="px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-xl bg-[#EBF0FF] hover:bg-[#DCE5FF] border border-[#D6E0FF] text-[#0044FC] transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer yd-press"
          title={isRtl ? 'تثبيت على الآيفون' : 'Install on iOS (Add to Home Screen)'}
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span>
            {isRtl ? 'تثبيت على آيفون' : 'Install on iOS'}
          </span>
        </button>
      )}

      <Modal
        isOpen={showIOSGuide}
        onClose={() => setShowIOSGuide(false)}
        title={isRtl ? 'تثبيت دريفو على الآيفون' : 'Install Drevo on iPhone / iOS'}
        subtitle={
          isRtl ? 'عرض فوري على الشاشة الرئيسية بدون App Store' : 'Instant iOS Demo via Safari Home Screen'
        }
        icon={<Smartphone className="w-5 h-5" />}
        maxWidth="sm"
        footer={
          <Button variant="primary" fullWidth onClick={() => setShowIOSGuide(false)}>
            {isRtl ? 'فهمت ذلك' : 'Got It'}
          </Button>
        }
      >
        <div className="space-y-3">
          {/* App Icon Preview Header */}
          <div className="flex items-center gap-3 p-3 rounded-[16px] bg-white border border-[#E4E7EF]">
            <img
              src="/apple-touch-icon.png"
              alt="Drevo iOS Icon"
              className="w-12 h-12 rounded-[12px] border border-[#E4E7EF] shrink-0 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-[#0A1230] leading-tight">Drevo</p>
              <p className="text-[11px] font-medium text-[#5F6582] mt-0.5 leading-snug">
                {isRtl
                  ? 'يظهر كأيقونة تطبيق أصلية ويعمل بملء الشاشة بدون شريط المتصفح.'
                  : 'Installs onto your iPhone Home Screen and opens fullscreen with no browser bar.'}
              </p>
            </div>
          </div>

          {/* Scannable QR Code when viewing from Desktop / Mac / PC */}
          {!isIOS && qrDataUrl && (
            <div className="p-3.5 rounded-[18px] bg-white border border-[#D6E0FF] flex flex-col items-center text-center gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#0044FC] uppercase tracking-wider">
                <QrCode className="w-3.5 h-3.5" />
                <span>
                  {isRtl ? 'امسح الكود بكاميرا الآيفون' : 'Scan with iPhone Camera'}
                </span>
              </div>
              <img
                src={qrDataUrl}
                alt="Scan to open Drevo iOS Demo in Safari"
                className="w-40 h-40 rounded-xl border border-[#E4E7EF] bg-white p-1"
              />
              <p className="text-[11px] text-[#5F6582] leading-snug max-w-[260px]">
                {isRtl
                  ? 'افتح كاميرا الآيفون ووجهها للكود لفتح العرض مباشرة في Safari.'
                  : 'Point your iPhone Camera here to open the live demo directly in Safari.'}
              </p>
            </div>
          )}

          {/* Warning if opened inside an iOS in-app browser / non-Safari browser */}
          {isIOS && !isIOSSafari && (
            <div className="p-3 rounded-[14px] bg-[#FFF8EB] border border-[#F5D08A] flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-1 text-[#78350F]">
                <p className="font-bold">
                  {isRtl ? 'افتح الرابط في متصفح Safari أولاً' : 'Open this link in Safari first'}
                </p>
                <p className="text-[11px] leading-relaxed">
                  {isRtl
                    ? 'على الآيفون، انسخ الرابط بالأسفل وافتحه في Safari لتظهر لك ميزة "إضافة إلى الصفحة الرئيسية" بسهولة.'
                    : 'Copy the link below and open it in Apple Safari for seamless Add to Home Screen.'}
                </p>
              </div>
            </div>
          )}

          {/* 3-Step iOS Safari Visual Guide */}
          <div className="space-y-3 text-xs bg-[#F6F7FA] p-4 rounded-2xl border border-[#E4E7EF]">
            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-[#EBF0FF] text-[#0044FC] shrink-0">
                <Share className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? '١. اضغط على زر المشاركة في Safari' : '1. Tap Share in Safari Toolbar'}
                </span>
                <span className="text-[#5F6582] text-[11px] leading-relaxed block mt-0.5">
                  {isRtl
                    ? 'أيقونة المربع والسهم للأعلى (↑) في الشريط السفلي لمتصفح Safari.'
                    : 'Tap the Share icon (square with upward arrow) at the bottom of Safari.'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-[#E6F6EE] text-[#0B8A4E] shrink-0">
                <PlusSquare className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? '٢. اختر "إضافة إلى الصفحة الرئيسية"' : '2. Tap "Add to Home Screen"'}
                </span>
                <span className="text-[#5F6582] text-[11px] leading-relaxed block mt-0.5">
                  {isRtl
                    ? 'مرر القائمة للأسفل واختر «إضافة إلى الصفحة الرئيسية» ثم اضغط «إضافة».'
                    : 'Scroll down the share sheet, tap "Add to Home Screen", then tap "Add".'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-1.5 rounded-lg bg-[#FFF4DC] text-[#7A4D00] shrink-0">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-[#0A1230] block">
                  {isRtl ? '٣. افتح دريفو من شاشتك الرئيسية' : '3. Launch Drevo from Home Screen'}
                </span>
                <span className="text-[#5F6582] text-[11px] leading-relaxed block mt-0.5">
                  {isRtl
                    ? 'سيفتح التطبيق بملء الشاشة بتجربة آيفون كاملة وجاهزة للعرض.'
                    : 'Opens standalone with zero browser bars — ready for your iOS demo.'}
                </span>
              </div>
            </div>
          </div>

          {/* Copy Demo URL Action */}
          {demoUrl && (
            <button
              type="button"
              onClick={handleCopyUrl}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-[14px] bg-white hover:bg-[#F6F7FA] border border-[#E4E7EF] text-[#0A1230] text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="truncate font-mono text-[11px] text-[#5F6582]" dir="ltr">
                {demoUrl}
              </span>
              <span className="inline-flex items-center gap-1 text-[#0044FC] shrink-0">
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0B8A4E]" />
                    <span className="text-[#0B8A4E]">{isRtl ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isRtl ? 'نسخ الرابط' : 'Copy Link'}</span>
                  </>
                )}
              </span>
            </button>
          )}
        </div>
      </Modal>
    </>
  );
};
