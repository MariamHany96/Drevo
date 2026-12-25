import React from 'react';
import { useApp } from '@core/store/AppContext';
import { ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { Card } from '@shared/ui';

export const SkillPassportView: React.FC = () => {
  const {
    skills,
    studentProfile,
    language,
  } = useApp();
  const isRtl = language === 'ar';

  const masteredCount = skills.filter((s) => s.mastered).length;
  const avgScore =
    skills.length > 0
      ? (skills.reduce((acc, s) => acc + s.score, 0) / skills.length).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-4">
      <Card
        padding="lg"
        className="yd-passport-bg relative overflow-hidden border-0 text-white rounded-[24px] yd-card-shadow"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 400 180"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <path d="M0 120 Q120 75 240 115 T400 95 L400 180 L0 180 Z" fill="#ffffff" fillOpacity=".06" />
          <path d="M0 145 Q150 105 300 135 T400 120" fill="none" stroke="#ffffff" strokeOpacity=".2" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#9DB7FF] mb-2">
          <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <ShieldCheck className="w-4 h-4 text-[#4AE396]" />
            <span>{isRtl ? 'جواز المهارات الرقمي المعتمد' : 'CERTIFIED SKILL PASSPORT'}</span>
          </span>
          <span className="font-mono tabular-nums text-[11px]" dir="ltr">
            #DREVO-PAS-2026
          </span>
        </div>

        <h2 className="relative z-10 text-xl font-extrabold text-white tracking-tight">
          {studentProfile.name || (isRtl ? 'متدرب دريفو' : 'Drevo Learner')}
        </h2>
        <p className="relative z-10 text-xs text-white/80 mt-0.5">
          {isRtl ? studentProfile.areaAr || studentProfile.area : studentProfile.area} ·{' '}
          {studentProfile.transmission === 'automatic'
            ? isRtl
              ? 'ناقل حركة أوتوماتيك'
              : 'Automatic Transmission'
            : isRtl
            ? 'ناقل حركة مانيوال'
            : 'Manual Transmission'}
        </p>

        <div className="relative z-10 grid grid-cols-3 gap-2.5 mt-4 pt-3.5 border-t border-white/15 text-xs">
          <div>
            <span className="text-[11px] text-[#9DB7FF] block">{isRtl ? 'المهارات' : 'Mastered'}</span>
            <span className="font-mono tabular-nums font-black text-base text-white">
              {masteredCount}/{skills.length}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#9DB7FF] block">{isRtl ? 'الساعات' : 'Hours'}</span>
            <span className="font-mono tabular-nums font-black text-base text-white">
              {studentProfile.completedHours}/{studentProfile.totalRequiredHours}h
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#9DB7FF] block">{isRtl ? 'المتوسط' : 'Avg Score'}</span>
            <span className="font-mono tabular-nums font-black text-base text-[#4AE396]">
              {avgScore}/5.0
            </span>
          </div>
        </div>
      </Card>

      {/* Skills Checklist */}
      <Card padding="md" className="space-y-3 rounded-[20px]">
        <h4 className="text-sm font-extrabold text-[#0A1230]">
          {isRtl ? 'سجل تقييم المهارات العملية:' : 'Practical Skills Assessment Log'}
        </h4>

        <div className="space-y-2">
          {skills.map((skill) => (
            <div
              key={skill.id}
              
              
              className={`w-full text-start p-3.5 rounded-[14px] border transition-all flex items-start justify-between gap-3 ${
                skill.mastered
                  ? 'bg-[#E6F6EE] border-[#0B8A4E]/30'
                  : 'bg-[#F6F7FA] border-[#E4E7EF]'
              }`}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                {skill.mastered ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0B8A4E] shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-[#B26A00] shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <span className="font-bold text-xs text-[#0A1230] block">
                    {isRtl ? skill.nameAr : skill.name}
                  </span>
                  {skill.notes && (
                    <p className="text-[11px] text-[#3D4466] mt-0.5 leading-snug">{skill.notes}</p>
                  )}
                </div>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-[#0A1230] shrink-0">
                {skill.score}/5
              </span>
            </div>
          ))}
        </div>
      </Card>

    </div>
  );
};
