import React, { useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { ReschedulePromptNotification } from '@core/types';
import { Avatar } from '@shared/ui';
import {
  Calendar,
  Clock,
  Check,
  X,
  AlertTriangle,
  Lock,
  Phone,
  Info,
} from 'lucide-react';

interface ReschedulePromptModalProps {
  notification: ReschedulePromptNotification | null;
  isOpen: boolean;
  onClose: () => void;
}

const DECLINE_REASONS = [
  { id: 'schedule_conflict', labelEn: 'Prior scheduled student commitment', labelAr: 'تعارض مع حصة متدرب آخر' },
  { id: 'vehicle_maintenance', labelEn: 'Vehicle scheduled for routine service/inspection', labelAr: 'موعد صيانة أو فحص دوري للسيارة' },
  { id: 'outside_radius', labelEn: 'Location outside my coverage radius at that time', labelAr: 'المكان خارج نطاق التغطية الجغرافية في هذا التوقيت' },
  { id: 'rest_period', labelEn: 'Driver official rest/break interval', labelAr: 'فترة الراحة المقررة للمدرب' },
];

export const ReschedulePromptModal: React.FC<ReschedulePromptModalProps> = ({
  notification,
  isOpen,
  onClose,
}) => {
  const { acceptReschedule, declineReschedule, isRtl } = useApp();
  const [showDeclineReasonPicker, setShowDeclineReasonPicker] = useState<boolean>(false);
  const [selectedDeclineReason, setSelectedDeclineReason] = useState<string>(DECLINE_REASONS[0].id);
  const [customDeclineNote, setCustomDeclineNote] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);

  if (!isOpen || !notification) return null;

  const handleAccept = () => {
    setIsProcessing(true);
    setTimeout(() => {
      acceptReschedule(notification.sessionId);
      setIsProcessing(false);
      onClose();
    }, 300);
  };

  const handleDecline = () => {
    setIsProcessing(true);
    const reasonObj = DECLINE_REASONS.find((r) => r.id === selectedDeclineReason);
    const finalReason = isRtl
      ? (reasonObj?.labelAr || selectedDeclineReason) + (customDeclineNote ? ` - ${customDeclineNote}` : '')
      : (reasonObj?.labelEn || selectedDeclineReason) + (customDeclineNote ? ` - ${customDeclineNote}` : '');

    setTimeout(() => {
      declineReschedule(notification.sessionId, finalReason);
      setIsProcessing(false);
      setShowDeclineReasonPicker(false);
      onClose();
    }, 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0A1230]/60 backdrop-blur-xs overflow-y-auto"
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      <div className="relative w-full max-w-lg bg-white border border-[#E4E7EF] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden my-auto dm-animate-in">
        {/* Header with Drevo Cobalt Focal Banner */}
        <div className="dm-herohead px-5 py-4 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-[#FFB547]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-base leading-tight">
                  {isRtl ? 'طلب إعادة جدولة موعد حصة' : 'Lesson Reschedule Request'}
                </h3>
                <span className="text-[11px] font-bold text-[#FFB547]">
                  · {isRtl ? 'مطلوب ردك' : 'Action Required'}
                </span>
              </div>
              <p className="text-xs text-white/75 mt-0.5">
                {isRtl
                  ? 'المتدرب يطلب تغيير موعد الحصة القادمة'
                  : 'Student submitted a new proposed time slot'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors shrink-0 cursor-pointer"
            title={isRtl ? 'إغلاق مؤقتاً' : 'Close temporarily'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4">
          {/* Slot Hold Warning Box */}
          <div className="p-3.5 rounded-2xl bg-[#FFF4DC] border border-[#F5DFA8] flex items-start gap-3 text-[#7A4D00]">
            <div className="w-8 h-8 rounded-xl bg-[#FFB547] text-[#0A1230] flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div className="text-xs space-y-1">
              <span className="font-bold text-[13px] block text-[#0A1230]">
                {isRtl ? 'الموعد محجوز مؤقتاً ومعلق في النظام' : 'Proposed Slot Temporarily Blocked'}
              </span>
              <p className="text-[#7A4D00] leading-relaxed">
                {isRtl
                  ? `تم حظر موعد (${notification.proposedDate} · ${notification.proposedTime}) تلقائياً من حجوزات أي متدرب آخر في القاهرة والجيزة حتى توافق أو تعتذر عن الطلب.`
                  : `The slot (${notification.proposedDate} · ${notification.proposedTime}) is actively blocked across all student apps until you accept or decline.`}
              </p>
            </div>
          </div>

          {/* Student Info Card */}
          <div className="p-3.5 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar
                src={notification.studentAvatar}
                name={notification.studentName}
                size="md"
              />
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#0A1230] flex items-center gap-1.5 flex-wrap">
                  <span className="truncate">{notification.studentName}</span>
                  <span className="text-[11px] text-[#0044FC] font-bold">
                    · {isRtl ? 'متدرب نشط' : 'Active Student'}
                  </span>
                </h4>
                <div className="flex items-center gap-2 text-xs text-[#5F6582] mt-0.5">
                  <span dir="ltr" className="font-mono tabular-nums flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#5F6582]" />
                    <span>{notification.studentPhone}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="text-end shrink-0">
              <span className="text-[10px] text-[#5F6582] block font-semibold">
                {isRtl ? 'رقم الحصة' : 'Session ID'}
              </span>
              <span dir="ltr" className="font-mono tabular-nums text-xs font-bold text-[#0A1230] inline-block">
                #{notification.sessionId.replace('session-', '')}
              </span>
            </div>
          </div>

          {/* Date Comparison Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Current Slot */}
            <div className="p-3 rounded-2xl bg-[#F0F2F7] border border-[#E4E7EF] space-y-1 min-w-0">
              <span className="text-[10px] uppercase font-bold text-[#5F6582] block tracking-wider">
                {isRtl ? 'الموعد القديم المقيد' : 'Original Scheduled Slot'}
              </span>
              <span dir="ltr" className="text-xs font-bold text-[#5F6582] line-through block truncate">
                {notification.originalDate}
              </span>
              <span dir="ltr" className="text-[11px] font-mono tabular-nums text-[#5F6582] block">
                {notification.originalTime}
              </span>
            </div>

            {/* Requested Slot */}
            <div className="p-3 rounded-2xl bg-[#E6F6EE] border-2 border-[#0B8A4E] space-y-1 min-w-0">
              <span className="text-[10px] uppercase font-bold text-[#0B8A4E] block tracking-wider flex items-center gap-1">
                <Clock className="w-3 h-3 shrink-0" />
                <span>{isRtl ? 'الموعد الجديد المطلوب' : 'Proposed New Slot'}</span>
              </span>
              <span dir="ltr" className="text-xs font-black text-[#0A1230] block truncate">
                {notification.proposedDate}
              </span>
              <span dir="ltr" className="text-[11px] font-mono tabular-nums font-bold text-[#0B8A4E] block">
                {notification.proposedTime}
              </span>
            </div>
          </div>

          {/* Reason provided */}
          {notification.reason && (
            <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] text-xs text-[#3D4466] flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
              <span className="min-w-0 break-words">
                <strong className="text-[#0A1230]">{isRtl ? 'ملاحظة المتدرب: ' : 'Student note: '}</strong>
                {notification.reason}
              </span>
            </div>
          )}

          {/* Optional Decline Reason Form */}
          {showDeclineReasonPicker && (
            <div className="p-4 rounded-2xl bg-[#FDECEA] border border-[#F5C2C0] space-y-3 dm-animate-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="font-bold text-xs text-[#B42318] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B42318] shrink-0" />
                  <span>{isRtl ? 'سبب الاعتذار عن الموعد الجديد:' : 'Mandatory Decline Reason:'}</span>
                </h5>
                <button
                  type="button"
                  onClick={() => setShowDeclineReasonPicker(false)}
                  className="text-[11px] text-[#B42318] underline font-semibold cursor-pointer"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
              </div>

              <div className="space-y-1.5">
                {DECLINE_REASONS.map((r) => (
                  <label
                    key={r.id}
                    className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      selectedDeclineReason === r.id
                        ? 'bg-white border-[#B42318] font-bold text-[#0A1230]'
                        : 'bg-white/70 border-[#F5C2C0] text-[#3D4466] hover:bg-white'
                    }`}
                  >
                    <span className="min-w-0 break-words">{isRtl ? r.labelAr : r.labelEn}</span>
                    <input
                      type="radio"
                      name="declineReason"
                      value={r.id}
                      checked={selectedDeclineReason === r.id}
                      onChange={() => setSelectedDeclineReason(r.id)}
                      className="accent-[#B42318] shrink-0"
                    />
                  </label>
                ))}
              </div>

              <input
                type="text"
                value={customDeclineNote}
                onChange={(e) => setCustomDeclineNote(e.target.value)}
                placeholder={isRtl ? 'ملاحظة إضافية للمتدرب (اختياري)...' : 'Optional additional note for student...'}
                className="w-full px-3 py-2 text-xs rounded-xl border border-[#F5C2C0] bg-white focus:outline-none focus:border-[#B42318] text-[#0A1230]"
              />

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleDecline}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-[#B42318] hover:bg-[#961B12] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer dm-press"
              >
                <X className="w-4 h-4 shrink-0" />
                <span>{isRtl ? 'تأكيد الاعتذار وتحرير الموعد المعلق' : 'Confirm Decline & Release Blocked Slot'}</span>
              </button>
            </div>
          )}

          {/* Action Buttons */}
          {!showDeclineReasonPicker && (
            <div className="pt-2 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Accept Button */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleAccept}
                  className="min-h-[46px] py-3 px-4 rounded-2xl bg-[#0B8A4E] hover:bg-[#08713F] text-white font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer dm-press"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'الموافقة وتثبيت الموعد' : 'Accept & Lock Slot'}</span>
                </button>

                {/* Decline Button */}
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setShowDeclineReasonPicker(true)}
                  className="min-h-[46px] py-3 px-4 rounded-2xl bg-white hover:bg-[#FDECEA] text-[#B42318] border border-[#F5C2C0] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer dm-press"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>{isRtl ? 'الاعتذار عن الموعد' : 'Decline Request'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2 text-center text-xs text-[#5F6582] hover:text-[#0A1230] font-medium transition-colors cursor-pointer"
              >
                {isRtl
                  ? 'اتخاذ القرار لاحقاً (سيظل الموعد محجوزاً ومحمياً من الحجز)'
                  : 'Decide later (Slot remains held until resolved)'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
