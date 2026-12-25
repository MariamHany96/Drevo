import React from 'react';
import { useApp } from '@core/store/AppContext';
import { WarningLight } from '@core/types';
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Wrench,
  PhoneCall,
  MapPin,
} from 'lucide-react';
import { Button, Modal } from '@shared/ui';

interface Props {
  light: WarningLight;
  onClose: () => void;
  onBookService: () => void;
  onCallRescue: () => void;
}

export const WarningLightDetailModal: React.FC<Props> = ({
  light,
  onClose,
  onBookService,
  onCallRescue,
}) => {
  const { language } = useApp();
  const isRtl = language === 'ar';

  const isRed = light.severity === 'red';

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={isRtl ? light.nameAr : light.name}
      subtitle={`${light.code} · ${isRtl ? light.categoryAr : light.category}`}
      icon={
        <AlertTriangle
          className={`w-4 h-4 ${isRed ? 'text-[#B42318]' : 'text-[#C27803]'}`}
        />
      }
      maxWidth="lg"
      footer={
        !light.safeToDrive ? (
          <Button
            fullWidth
            variant="danger"
            onClick={() => {
              onClose();
              onCallRescue();
            }}
            leftIcon={<PhoneCall className="w-4 h-4" />}
          >
            {isRtl ? 'طلب ونش إنقاذ دريفو فوراً' : 'Call Roadside Tow Truck (Wensh)'}
          </Button>
        ) : (
          <Button
            fullWidth
            variant="primary"
            onClick={() => {
              onClose();
              onBookService();
            }}
            leftIcon={<Wrench className="w-4 h-4" />}
          >
            {isRtl ? 'حجز موعد فحص بالكمبيوتر' : 'Book Diagnostic OBD-II Check'}
          </Button>
        )
      }
    >
      <div className="space-y-4 text-xs">
        {/* Severity & Safe to Drive Status */}
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 ${
            light.safeToDrive
              ? 'bg-[#FFF4DC] border-[#F5DFA8] text-[#7A4D00]'
              : 'bg-[#FDECEA] border-[#F5C2C0] text-[#B42318]'
          }`}
        >
          <ShieldAlert
            className={`w-5 h-5 shrink-0 ${
              light.safeToDrive ? 'text-[#C27803]' : 'text-[#B42318]'
            }`}
          />
          <div>
            <span className="font-extrabold block text-xs">
              {light.safeToDrive
                ? isRtl
                  ? 'آمنة للقيادة بحذر إلى أقرب مركز صيانة'
                  : 'Caution: Drivable to Service Center'
                : isRtl
                ? 'خطر حرج: توقف فوراً وأطفئ المحرك!'
                : 'CRITICAL: Stop Engine Immediately!'}
            </span>
            <span className="text-[11px] opacity-90">
              {isRtl ? 'درجة الخطورة: ' : 'Severity: '}
              {isRed ? (isRtl ? 'عالية جداً' : 'High / Red') : isRtl ? 'متوسطة' : 'Moderate'}
            </span>
          </div>
        </div>

        {/* Detailed Description */}
        <div>
          <h4 className="font-extrabold text-[#0A1230] mb-1">
            {isRtl ? 'ماذا تعني هذه الإشارة؟' : 'What does this warning mean?'}
          </h4>
          <p className="text-[#3D4466] leading-relaxed">
            {isRtl ? light.descriptionAr : light.description}
          </p>
        </div>

        {/* Immediate Action Protocol */}
        <div className="p-3.5 rounded-2xl bg-[#EBF0FF] border border-[#D6E0FF]">
          <h4 className="font-extrabold text-[#0A1230] mb-1.5 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-[#0044FC]" />
            <span>
              {isRtl ? 'إجراءات السلامة الفورية المطلوبة:' : 'Required Immediate Action:'}
            </span>
          </h4>
          <p className="text-[#0A1230] leading-relaxed">
            {isRtl ? light.immediateActionAr : light.immediateAction}
          </p>
        </div>

        {/* Egyptian Road & Climate Context Tip */}
        <div className="p-3.5 rounded-2xl bg-[#FFF4DC] border border-[#F5DFA8] text-[#7A4D00]">
          <h4 className="font-extrabold text-[#7A4D00] mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#C27803]" />
            <span>{isRtl ? 'نصيحة الطرق والحرارة في مصر:' : 'Egypt Road & Climate Context:'}</span>
          </h4>
          <p className="text-[#7A4D00] text-[11px] leading-relaxed">
            {isRtl ? light.egyptianRoadTipAr : light.egyptianRoadTip}
          </p>
        </div>

        {/* Likely Causes */}
        <div>
          <h4 className="font-extrabold text-[#0A1230] mb-2">
            {isRtl ? 'الأسباب الشائعة لظهور هذه اللمبة:' : 'Most Common Root Causes:'}
          </h4>
          <ul className="space-y-1.5">
            {(isRtl ? light.possibleCausesAr : light.possibleCauses).map((cause, ci) => (
              <li
                key={ci}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] text-[#3D4466]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#0044FC] shrink-0" />
                <span>{cause}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Modal>
  );
};
