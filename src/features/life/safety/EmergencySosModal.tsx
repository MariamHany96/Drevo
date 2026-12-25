import React, { useState } from 'react';
import { AlertOctagon, Car, CheckCircle2, MapPin, PhoneCall, RotateCcw, Share2, ShieldCheck, X } from 'lucide-react';
import { EMERGENCY_NUMBERS, sosShareText, sosStateText, useSosAlert } from '@core/client/useSosAlert';
import { getNativeLocation } from '@platform/nativeBridge';
import { Button } from '@shared/ui';

interface EmergencySosModalProps {
  isOpen: boolean;
  onClose: () => void;
  instructorName?: string;
  instructorPhone?: string;
  isRtl?: boolean;
}

export const EmergencySosModal: React.FC<EmergencySosModalProps> = ({ isOpen, onClose, instructorName, instructorPhone, isRtl = true }) => {
  const { position, state, retry, close } = useSosAlert(isOpen, getNativeLocation);
  const [closing, setClosing] = useState(false);
  if (!isOpen) return null;

  const share = async () => {
    if (!position) return;
    const text = sosShareText(position, isRtl);
    if (navigator.share) await navigator.share({ text }).catch(() => undefined);
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };
  const finish = async () => {
    setClosing(true);
    await close();
    setClosing(false);
    onClose();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label={isRtl ? 'طوارئ' : 'Emergency'} dir={isRtl ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/75 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white border-2 border-[#B42318] rounded-t-3xl sm:rounded-3xl shadow-2xl text-[#0A1230] max-h-[94vh] flex flex-col overflow-hidden dm-animate-in">
        <div className="bg-[#B42318] text-white p-4 sm:p-5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0"><AlertOctagon className="w-6 h-6" /></div>
            <h2 className="text-base sm:text-lg font-black text-white">{isRtl ? 'هل تحتاج إلى مساعدة؟' : 'Do you need help?'}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={isRtl ? 'إغلاق' : 'Close'} className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-2">
            {EMERGENCY_NUMBERS.map((n) => (
              <a key={n.id} href={`tel:${n.phone}`} className="min-h-[64px] p-3 rounded-2xl bg-[#B42318] hover:bg-[#961B12] text-white font-bold flex items-center justify-center gap-2 text-sm">
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>{isRtl ? n.nameAr : n.nameEn} <span dir="ltr" className="tabular-nums">{n.phone}</span></span>
              </a>
            ))}
          </div>
          <div role="status" className="p-3.5 rounded-2xl bg-[#FDECEA] border border-[#F5C2C0] flex items-start gap-2 text-[#B42318] font-bold leading-relaxed">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{sosStateText(state, isRtl)}</span>
            {state === 'failed' && <Button size="xs" variant="outline" onClick={retry} leftIcon={<RotateCcw className="w-3 h-3" />}>{isRtl ? 'إعادة الإرسال' : 'Send again'}</Button>}
          </div>
          {instructorName && instructorPhone && (
            <div className="p-3 rounded-2xl bg-white border border-[#E4E7EF] flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold"><Car className="w-4 h-4 text-[#0044FC] shrink-0" />{isRtl ? 'الكابتن: ' : 'Coach: '}{instructorName}</span>
              <a href={`tel:${instructorPhone}`} className="min-h-[44px] px-3 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white font-bold flex items-center gap-1.5"><PhoneCall className="w-3 h-3" />{isRtl ? 'اتصال' : 'Call'}</a>
            </div>
          )}
          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-2">
            <span className="flex items-start gap-2 font-bold"><MapPin className="w-4 h-4 text-[#B42318] shrink-0" />
              {position ? <span dir="ltr" className="font-mono tabular-nums">{position.lat.toFixed(5)}, {position.lng.toFixed(5)}</span> : <span>{state === 'sending' ? (isRtl ? 'جارٍ تحديد موقعك...' : 'Finding your location...') : isRtl ? 'لم نتمكن من تحديد موقعك.' : 'We could not find your location.'}</span>}
            </span>
            {position && <Button size="xs" variant="outline" onClick={() => void share()} leftIcon={<Share2 className="w-3.5 h-3.5" />}>{isRtl ? 'مشاركة الموقع' : 'Share location'}</Button>}
          </div>
        </div>
        <div className="p-4 border-t border-[#E4E7EF] bg-[#F6F7FA] shrink-0">
          <Button variant="secondary" fullWidth loading={closing} onClick={() => void finish()} leftIcon={<CheckCircle2 className="w-4 h-4 text-[#0B8A4E]" />}>{isRtl ? 'أنا بخير، إغلاق البلاغ' : 'I am safe, close the alert'}</Button>
        </div>
      </div>
    </div>
  );
};
