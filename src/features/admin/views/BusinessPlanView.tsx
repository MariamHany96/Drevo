import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  ShieldCheck,
  Car,
  Download,
  Building,
  Target,
  Award,
  PieChart,
  CheckCircle2,
  Compass,
  Briefcase,
} from 'lucide-react';

interface BusinessPlanViewProps {
  language: 'en' | 'ar';
}

export const BusinessPlanView: React.FC<BusinessPlanViewProps> = ({ language }) => {
  const isAr = language === 'ar';

  // Interactive Model State for Founder & Investors
  const [monthlyStudents, setMonthlyStudents] = useState<number>(250);
  const [avgPackagePrice, setAvgPackagePrice] = useState<number>(4200);
  const [takeRatePercent, setTakeRatePercent] = useState<number>(15);
  const [carCareAttachRate, setCarCareAttachRate] = useState<number>(35); // 35% of graduates buy car care
  const [carCareMarginEgp] = useState<number>(300);

  // Calculations
  const monthlyGmvEgp = monthlyStudents * avgPackagePrice;
  const monthlyLessonRevenueEgp = (monthlyGmvEgp * takeRatePercent) / 100;
  const monthlyInstructorsPayoutEgp = monthlyGmvEgp - monthlyLessonRevenueEgp;
  const monthlyCarCareGraduates = Math.round((monthlyStudents * carCareAttachRate) / 100);
  const monthlyCarCareRevenueEgp = monthlyCarCareGraduates * carCareMarginEgp;
  const totalMonthlyNetRevenueEgp = monthlyLessonRevenueEgp + monthlyCarCareRevenueEgp;
  const annualNetRevenueEgp = totalMonthlyNetRevenueEgp * 12;

  // Active sub-tab
  const [activeSection, setActiveSection] = useState<'market' | 'monetization' | 'onboarding' | 'calculator' | 'fundraising'>('market');

  const downloadBusinessPlan = () => {
    const textContent = `# Drevo Egypt: Comprehensive Business Plan & Investment Memorandum
Document Version: 1.0.0 (Production Edition)
Target Market: Arab Republic of Egypt (Greater Cairo, Giza, Alexandria)
Monetization: 15% Lesson Take-Rate + Car Care Partnerships (8-12%) + Moroor VIP Concierge + BNPL
Vetting: 4-Stage Funnel (KYC, Dual-Pedals, Road Exam, Safety Academy)
Target Raise: $100k-$150k USD (Flat6Labs, Falak, Cairo Angels)`;

    const blob = new Blob([textContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Drevo_Egypt_Business_Plan.md');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 yd-rise">
      {/* Header Banner */}
      <div className="yd-herohead rounded-[24px] p-6 text-white yd-card-shadow relative overflow-hidden">
        <svg className="pointer-events-none absolute -bottom-10 -right-10 w-64 h-64 opacity-15" viewBox="0 0 200 200" fill="none">
          <circle cx="100" cy="100" r="90" stroke="white" strokeWidth="2" />
          <path d="M20 120 Q70 70 120 120 T200 100" stroke="white" strokeWidth="2.5" fill="none" />
        </svg>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-[#FFB547] mb-3">
              <Briefcase className="w-3.5 h-3.5" />
              <span>{isAr ? 'خطة العمل الرسمية ودراسة الجدوى - مصر' : 'Official Business Plan & Investment Memo - Egypt'}</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">
              {isAr ? 'دراسة الجدوى الشاملة واستراتيجية التوسع لدريفو' : 'Drevo Comprehensive Business Plan & Expansion Strategy'}
            </h2>
            <p className="text-white/80 text-sm mt-1 max-w-2xl">
              {isAr
                ? 'تحليل السوق المصري، استراتيجيات تحقيق الدخل، خطة تدريب وتأهيل الكباتن، والنموذج المالي للاستثمار وحاضنات الأعمال.'
                : 'Egyptian automotive market analysis, multi-tiered monetization, 4-stage captain vetting roadmap, unit economics, and seed fundraising strategy.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={downloadBusinessPlan}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 bg-white text-[#0044FC] hover:bg-[#EBF0FF] rounded-[14px] font-bold text-sm shadow transition-all cursor-pointer yd-press"
            >
              <Download className="w-4 h-4" />
              <span>{isAr ? 'تحميل وثيقة الخطة' : 'Download Plan (MD)'}</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Bar */}
        <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 pt-5 border-t border-white/20">
          <div className="bg-white/10 border border-white/15 p-3.5 rounded-[16px]">
            <p className="text-xs text-white/75">{isAr ? 'حجم السوق الكلي المستهدف' : 'Total Addressable Market'}</p>
            <p className="text-xl font-black mt-0.5 tabular-nums">{isAr ? '٥.٤ مليار ج.م' : '5.4B EGP'}</p>
            <p className="text-[10px] text-[#FFB547]">{isAr ? '١.٢ مليون رخصة سنوياً' : '1.2M new licenses/yr'}</p>
          </div>
          <div className="bg-white/10 border border-white/15 p-3.5 rounded-[16px]">
            <p className="text-xs text-white/75">{isAr ? 'عمولة الدروس الأساسية' : 'Core Lesson Take-Rate'}</p>
            <p className="text-xl font-black mt-0.5 tabular-nums">15%</p>
            <p className="text-[10px] text-[#FFB547]">{isAr ? 'محفوظة للحصص' : 'Kept until each lesson'}</p>
          </div>
          <div className="bg-white/10 border border-white/15 p-3.5 rounded-[16px]">
            <p className="text-xs text-white/75">{isAr ? 'خدمات ما بعد التخرج والصيانة' : 'Aftermarket Services'}</p>
            <p className="text-xl font-black mt-0.5 tabular-nums">{isAr ? '+٣٠٠ ج.م' : '+300 EGP'}</p>
            <p className="text-[10px] text-[#FFB547]">{isAr ? 'ربح إضافي لكل متدرب' : 'Upsell profit per graduate'}</p>
          </div>
          <div className="bg-white/10 border border-white/15 p-3.5 rounded-[16px]">
            <p className="text-xs text-white/75">{isAr ? 'جولة التمويل الأولية المستهدفة' : 'Target Pre-Seed Round'}</p>
            <p className="text-xl font-black mt-0.5 tabular-nums" dir="ltr">
              {isAr ? '١٠٠–١٥٠ ألف دولار' : '$100k-$150k'}
            </p>
            <p className="text-[10px] text-[#FFB547]">{isAr ? 'مسرعات الأعمال والمستثمرون' : 'Accelerators & Angels'}</p>
          </div>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 bg-[#E9ECF3] border border-[#E4E7EF] rounded-[16px]">
        <button
          onClick={() => setActiveSection('market')}
          className={`flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[12px] border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer yd-press ${
            activeSection === 'market'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
              : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
          }`}
        >
          <Target className="w-4 h-4" />
          <span>{isAr ? '١. دراسة السوق المصري' : '1. Egyptian Market Analysis'}</span>
        </button>
        <button
          onClick={() => setActiveSection('monetization')}
          className={`flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[12px] border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer yd-press ${
            activeSection === 'monetization'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
              : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          <span>{isAr ? '٢. استراتيجيات تحقيق الدخل' : '2. Monetization Strategies'}</span>
        </button>
        <button
          onClick={() => setActiveSection('onboarding')}
          className={`flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[12px] border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer yd-press ${
            activeSection === 'onboarding'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
              : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
          }`}
        >
          <Car className="w-4 h-4" />
          <span>{isAr ? '٣. خطة تأهيل السائقين' : '3. Driver Onboarding Roadmap'}</span>
        </button>
        <button
          onClick={() => setActiveSection('calculator')}
          className={`flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[12px] border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer yd-press ${
            activeSection === 'calculator'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
              : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>{isAr ? '٤. حاسبة الإيرادات والنمو' : '4. Revenue & Growth Sandbox'}</span>
        </button>
        <button
          onClick={() => setActiveSection('fundraising')}
          className={`flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-[12px] border text-sm font-semibold whitespace-nowrap transition-all cursor-pointer yd-press ${
            activeSection === 'fundraising'
              ? 'bg-blue-100 border-[#0044FC] text-[#0044FC] font-bold'
              : 'border-transparent text-[#3D4466] hover:text-[#0A1230]'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>{isAr ? '٥. التمويل وخطة الانطلاق' : '5. Fundraising & GTM'}</span>
        </button>
      </div>

      {/* TAB 1: MARKET ANALYSIS */}
      {activeSection === 'market' && (
        <div className="space-y-6 yd-rise">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#0B8A4E] uppercase tracking-wider">
                  {isAr ? 'إجمالي السوق' : 'TAM'}
                </span>
                <span className="text-xs text-[#5F6582]">
                  {isAr ? 'السوق الكلي المتاح' : 'Total Addressable'}
                </span>
              </div>
              <p className="text-2xl font-black text-[#0A1230] tabular-nums">
                {isAr ? '٥.٤ مليار ج.م' : '5.4 Billion EGP'}
              </p>
              <p className="text-xs text-[#5F6582] mt-2">
                {isAr
                  ? '١.٢ مليون مواطن مصري يستخرجون رخصة خاصة سنوياً عبر محافظات الجمهورية بمتوسط إنفاق ٤,٥٠٠ ج.م على التدريب والرسوم.'
                  : '1.2M Egyptian citizens applying for driver licenses annually with an average spend of 4,500 EGP on lessons and prep.'}
              </p>
            </div>
            <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#0044FC] uppercase tracking-wider">
                  {isAr ? 'السوق القابل للخدمة' : 'SAM'}
                </span>
                <span className="text-xs text-[#5F6582]">
                  {isAr ? 'الشريحة الحضرية المستهدفة' : 'Serviceable Addressable'}
                </span>
              </div>
              <p className="text-2xl font-black text-[#0A1230] tabular-nums">
                {isAr ? '٢.١٦ مليار ج.م' : '2.16 Billion EGP'}
              </p>
              <p className="text-xs text-[#5F6582] mt-2">
                {isAr
                  ? '٤٨٠,٠٠٠ متدرب في القاهرة الكبرى (القاهرة، الجيزة) والإسكندرية يمتلكون هواتف ذكية وقدرة شرائية للدروس الخاصة.'
                  : '480k urban learners in Greater Cairo, Giza, and Alex with smartphone ownership and direct purchasing intent.'}
              </p>
            </div>
            <div className="bg-white p-5 rounded-[20px] border border-[#E4E7EF] yd-card-subtle">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-[#7A4D00] uppercase tracking-wider">
                  {isAr ? 'الحصة المستهدفة (السنة ٣)' : 'SOM (Year 3)'}
                </span>
                <span className="text-xs text-[#5F6582]">
                  {isAr ? 'السوق القابل للاستحواذ' : 'Serviceable Obtainable'}
                </span>
              </div>
              <p className="text-2xl font-black text-[#0A1230] tabular-nums">
                {isAr ? '١٠٨ مليون ج.م' : '108 Million EGP'}
              </p>
              <p className="text-xs text-[#5F6582] mt-2">
                {isAr
                  ? 'الاستحواذ على ٥٪ من سوق القاهرة والإسكندرية (٢٤,٠٠٠ طالب سنوياً) بإيراد صافي للمنصة يتجاوز ٢١ مليون ج.م.'
                  : '5% market penetration (24,000 learners/year) yielding over 21M EGP net platform revenue + car care cross-sell.'}
              </p>
            </div>
          </div>

          <div className="bg-white p-6 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-4">
            <h3 className="text-lg font-bold text-[#0A1230] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#0044FC]" />
              <span>{isAr ? 'ديناميكيات وفرص السوق المصري (لماذا الآن؟)' : 'Egyptian Automotive Dynamics: Why Now?'}</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                <h4 className="font-bold text-[#0A1230] text-sm mb-1">
                  {isAr ? '١. فجوة الأمان والبدال المزدوج' : '1. Severe Safety & Dual-Pedal Deficit'}
                </h4>
                <p className="text-xs text-[#3D4466] leading-relaxed">
                  {isAr
                    ? '٨٥٪ من المدربين المستقلين في مصر يدربون على سيارات ملاكي عادية بدون بدال فرامل إضافي، مما يسبب حوادث وخوفاً كبيراً لدى المبتدئين. فرض دريفو لسيارات مفحوصة ببدال مزدوج يمثل ميزة تنافسية فورية.'
                    : '85% of freelance trainers operate without certified dual passenger pedals, creating high accident risk. Drevo’s mandated dual-pedal inspection creates an immediate moat of trust.'}
                </p>
              </div>
              <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                <h4 className="font-bold text-[#0A1230] text-sm mb-1">
                  {isAr ? '٢. الطلب المرتفع من السيدات والفتيات' : '2. High Female Demand & Reluctance'}
                </h4>
                <p className="text-xs text-[#3D4466] leading-relaxed">
                  {isAr
                    ? 'أكثر من ٦٢٪ من الطالبات يرفضن التدريب مع مدربين غير معتمدين. تخصيص مدربات معتمدات مع التوصيل من وإلى المنزل يمثل ٦٠٪ من إيرادات المنصة في التجمع والمعادي والشيخ زايد.'
                    : 'Over 62% of female learners refuse informal male trainers. Offering verified female coaches with doorstep pickup captures 60% of early platform bookings in New Cairo and Zayed.'}
                </p>
              </div>
              <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                <h4 className="font-bold text-[#0A1230] text-sm mb-1">
                  {isAr ? '٣. تحديث اختبارات المرور الرقمية' : '3. Modernized Digital Moroor Testing'}
                </h4>
                <p className="text-xs text-[#3D4466] leading-relaxed">
                  {isAr
                    ? 'تحول إدارات المرور في مصر للاختبارات بالكمبيوتر وتدقيق السونار والركن الدقيق أدى لرسوب ٤٠٪ في أول محاولة. توفير محاكي أسئلة المرور والتدريب العملي يضمن نسبة نجاح تفوق ٩٥٪.'
                    : 'Egyptian traffic departments have moved to computerized exams and precision parking tracks with a 40% failure rate. Drevo mock simulations and coaching guarantee a 95%+ pass rate.'}
                </p>
              </div>
              <div className="p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
                <h4 className="font-bold text-[#0A1230] text-sm mb-1">
                  {isAr ? '٤. طفرة سوق السيارات المستعملة والتقسيط' : '4. Used Car Boom & Fintech (BNPL)'}
                </h4>
                <p className="text-xs text-[#3D4466] leading-relaxed">
                  {isAr
                    ? 'ارتفاع أسعار السيارات دفع العائلات المصرية للحفاظ على سياراتهم والاعتماد على خطط التقسيط. ربط باقات التدريب بخدمات صيانة السيارات يخلق عميلاً دائم القيمة مدى الحياة.'
                    : 'Surging car prices increased focus on vehicle longevity and installment payment (ValU, Sympl). Bridging driving education with car care converts one-off students into lifelong automotive clients.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MONETIZATION STRATEGIES */}
      {activeSection === 'monetization' && (
        <div className="space-y-6 yd-rise">
          <div className="bg-white p-6 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-5">
            <h3 className="text-lg font-bold text-[#0A1230] flex items-center gap-2">
              <PieChart className="w-5 h-5 text-[#0044FC]" />
              <span>{isAr ? 'استراتيجية الإيرادات متعددة المسارات' : 'Multi-Tiered Monetization Flywheel'}</span>
            </h3>
            <p className="text-sm text-[#3D4466]">
              {isAr
                ? 'لا تعتمد دريفو على عمولة الحصص فقط، بل نستخدم نموذج النمو المتسارع: نسترد تكلفة اكتساب العميل في مرحلة التعليم، ونحقق أعلى أرباح من خدمات صيانة وفحص السيارات.'
                : 'Drevo does not rely solely on driving lesson take-rates. We operate a flywheel where customer acquisition cost (CAC) is paid back via driving lessons, and high-margin recurring profit is generated via car care.'}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              {/* Stream 1 */}
              <div className="p-4 rounded-[16px] border border-[#A6E2C4] bg-[#E6F6EE] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded-[10px] bg-[#0B8A4E] text-white flex items-center justify-center font-bold text-sm mb-3">
                    1
                  </div>
                  <h4 className="font-bold text-[#0A1230] text-sm">
                    {isAr ? 'عمولة حصص القيادة (١٥٪)' : 'Lesson Take-Rate (15%)'}
                  </h4>
                  <p className="text-xs text-[#3D4466] mt-1">
                    {isAr
                      ? 'خصم تلقائي ١٥٪ من كل باقة تدريبية محفوظة للحصص، بمعدل ربح ٢٢٠ إلى ٨٧٠ ج.م لكل طالب.'
                      : 'Automatic 15% marketplace commission on every package pass kept for lessons (220 to 870 EGP net revenue per learner).'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#A6E2C4] text-xs font-bold text-[#0B8A4E] tabular-nums">
                  {isAr ? 'متوسط صافي الربح: ٦٣٠ ج.م' : 'Avg Margin: 630 EGP / student'}
                </div>
              </div>

              {/* Stream 2 */}
              <div className="p-4 rounded-[16px] border border-[#D6E0FF] bg-[#EBF0FF] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded-[10px] bg-[#0044FC] text-white flex items-center justify-center font-bold text-sm mb-3">
                    2
                  </div>
                  <h4 className="font-bold text-[#0A1230] text-sm">
                    {isAr ? 'عمولات صيانة السيارات' : 'Car Care Partnerships (8-12%)'}
                  </h4>
                  <p className="text-xs text-[#3D4466] mt-1">
                    {isAr
                      ? 'شراكات مع مراكز الخدمة المعتمدة لتغيير الزيوت، فحص الفرامل، وغسيل البخار المتنقل.'
                      : 'Affiliate commission with certified maintenance centers (Mobil 1, Fit & Fix, Petromin) for routine services and mobile detailing.'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#D6E0FF] text-xs font-bold text-[#0044FC] tabular-nums">
                  {isAr ? 'متوسط العمولة: ٢٢٠ – ٤٥٠ ج.م' : 'Avg Commission: 220 - 450 EGP'}
                </div>
              </div>

              {/* Stream 3 */}
              <div className="p-4 rounded-[16px] border border-[#F5DFA8] bg-[#FFF4DC] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded-[10px] bg-[#C27803] text-white flex items-center justify-center font-bold text-sm mb-3">
                    3
                  </div>
                  <h4 className="font-bold text-[#0A1230] text-sm">
                    {isAr ? 'خدمة فحص السيارات المستعملة' : 'Used Car Inspection (Pre-Purchase)'}
                  </h4>
                  <p className="text-xs text-[#3D4466] mt-1">
                    {isAr
                      ? 'إرسال فني متخصص لفحص الشاسيه والمحرك والكمبيوتر قبل شراء المتدرب لسيارته الأولى بسعر ١,٥٠٠ ج.م.'
                      : 'Mobile mechanic dispatched to inspect engine compression, chassis, and OBD diagnostics before the graduate buys their first car.'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#F5DFA8] text-xs font-bold text-[#7A4D00] tabular-nums">
                  {isAr ? 'ربح صافي: ٤٠٠ ج.م / فحص' : 'Net Margin: 400 EGP / inspection'}
                </div>
              </div>

              {/* Stream 4 */}
              <div className="p-4 rounded-[16px] border border-[#E4E7EF] bg-[#F6F7FA] flex flex-col justify-between">
                <div>
                  <div className="w-8 h-8 rounded-[10px] bg-[#0A1230] text-white flex items-center justify-center font-bold text-sm mb-3">
                    4
                  </div>
                  <h4 className="font-bold text-[#0A1230] text-sm">
                    {isAr ? 'مساعد المرور وخدمات التقسيط' : 'VIP Moroor & BNPL Rebates'}
                  </h4>
                  <p className="text-xs text-[#3D4466] mt-1">
                    {isAr
                      ? 'مرافقة مندوب داخل وحدة المرور لإنهاء الكشف الطبي والأوراق (٨٥٠ ج.م) بالإضافة لعمولة ٣–٤٪ من شركات التقسيط.'
                      : 'Traffic unit VIP concierge escort + 3-4% merchant rebate from Egyptian installment providers (ValU, Sympl, Souhoola).'}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E4E7EF] text-xs font-bold text-[#0A1230] tabular-nums">
                  {isAr ? 'ربح إضافي: ٣٠٠ – ٥٠٠ ج.م' : 'Extra Margin: 300 - 500 EGP'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ONBOARDING ROADMAP */}
      {activeSection === 'onboarding' && (
        <div className="space-y-6 yd-rise">
          <div className="bg-white p-6 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-6">
            <div>
              <h3 className="text-lg font-bold text-[#0A1230] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0B8A4E]" />
                <span>{isAr ? 'منظومة فحص واعتماد المدربين الصارمة' : 'Strict 4-Stage Captain Vetting Funnel'}</span>
              </h3>
              <p className="text-sm text-[#3D4466] mt-1">
                {isAr
                  ? 'لضمان أعلى معايير الأمان، نقبل فقط أفضل ٣٥٪ من المتقدمين عبر ٤ مراحل تدقيق موثقة:'
                  : 'To guarantee premium safety and institutional trust, Drevo accepts only the top 35% of applicants via 4 audited gates:'}
              </p>
            </div>

            <div className="relative border-s-2 border-[#0B8A4E] ms-4 space-y-8 ps-6">
              {/* Gate 1 */}
              <div className="relative">
                <div className="absolute -start-[31px] top-0 w-6 h-6 rounded-full bg-[#0B8A4E] text-white flex items-center justify-center text-xs font-black ring-4 ring-white">
                  1
                </div>
                <h4 className="font-bold text-[#0A1230] text-base">
                  {isAr ? 'المرحلة ١: التدقيق الجنائي والهوية الرقمية' : 'Stage 1: Digital KYC & Criminal Record Audit'}
                </h4>
                <p className="text-xs text-[#3D4466] mt-1">
                  {isAr
                    ? 'مراجعة بطاقة الرقم القومي (السن لا يقل عن ٢٥ سنة)، رخصة قيادة مهنية أو خاصة سارية منذ ٣+ سنوات، صحيفة الحالة الجنائية، وتحليل طبي معتمد.'
                    : 'Audit of National ID (min age 25), valid driver license (>3 yrs clean history), criminal background clearance (Fish w Tashbih), and mandatory drug screen from certified Egyptian lab.'}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#F0F2F7] text-[#3D4466] text-xs font-medium tabular-nums">
                  <span>{isAr ? 'معدل الاجتياز التقديري: ٦٥٪' : 'Estimated Gate Pass Rate: 65%'}</span>
                </div>
              </div>

              {/* Gate 2 */}
              <div className="relative">
                <div className="absolute -start-[31px] top-0 w-6 h-6 rounded-full bg-[#0B8A4E] text-white flex items-center justify-center text-xs font-black ring-4 ring-white">
                  2
                </div>
                <h4 className="font-bold text-[#0A1230] text-base">
                  {isAr ? 'المرحلة ٢: الفحص الفني للسيارة والبدال المزدوج' : 'Stage 2: Vehicle Mechanics & Certified Dual-Pedal Check'}
                </h4>
                <p className="text-xs text-[#3D4466] mt-1">
                  {isAr
                    ? 'فحص سيارة الكابتن (موديل ٢٠١٨ فما فوق)، سلامة الإطارات والشاسيه، كفاءة التكييف، وتركيب بدال فرامل إضافي للمساعد معتمد من ورشة فنية متعاقدة مع دريفو.'
                    : 'Physical inspection of car (2018 or newer), tire and chassis integrity, high-efficiency A/C (critical for Egyptian summer), and certified secondary instructor brake pedal installation.'}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#F0F2F7] text-[#3D4466] text-xs font-medium tabular-nums">
                  <span>{isAr ? 'معدل الاجتياز التقديري: ٥٠٪' : 'Estimated Gate Pass Rate: 50%'}</span>
                </div>
              </div>

              {/* Gate 3 */}
              <div className="relative">
                <div className="absolute -start-[31px] top-0 w-6 h-6 rounded-full bg-[#0B8A4E] text-white flex items-center justify-center text-xs font-black ring-4 ring-white">
                  3
                </div>
                <h4 className="font-bold text-[#0A1230] text-base">
                  {isAr ? 'المرحلة ٣: التقييم العملي والسلوكي على الطريق' : 'Stage 3: Practical Road Test & Pedagogy Evaluation'}
                </h4>
                <p className="text-xs text-[#3D4466] mt-1">
                  {isAr
                    ? 'اختبار قيادة مدته ٤٥ دقيقة مع خبير قيادة من دريفو لتقييم سرعة رد الفعل للتدخل، الصبر وعدم إرباك المتدرب، والقدرة على شرح قواعد المرور بطريقة مبسطة.'
                    : '45-minute driving and teaching session with a Drevo Master Coach evaluating emergency intervention reflexes, psychological patience, and zero-shouting communication standards.'}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#F0F2F7] text-[#3D4466] text-xs font-medium tabular-nums">
                  <span>{isAr ? 'معدل الاجتياز التقديري: ٣٥٪' : 'Estimated Gate Pass Rate: 35%'}</span>
                </div>
              </div>

              {/* Gate 4 */}
              <div className="relative">
                <div className="absolute -start-[31px] top-0 w-6 h-6 rounded-full bg-[#0B8A4E] text-white flex items-center justify-center text-xs font-black ring-4 ring-white">
                  4
                </div>
                <h4 className="font-bold text-[#0A1230] text-base">
                  {isAr ? 'المرحلة ٤: أكاديمية كباتن دريفو والتفعيل' : 'Stage 4: Drevo Captain Academy & App Activation'}
                </h4>
                <p className="text-xs text-[#3D4466] mt-1">
                  {isAr
                    ? 'توقيع ميثاق الشرف الأخلاقي، تدريب على استخدام تطبيق الكابتن، ربط الحساب البنكي أو إنستاباي للدفع اليومي، وتسليم حقيبة الكابتن الرسمية.'
                    : 'Code of conduct signing, Captain App training (1-tap acceptance, calendar availability), InstaPay setup for instant daily payouts, and Drevo welcome kit (seat covers, roof cone).'}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#E6F6EE] text-[#0B8A4E] border border-[#A6E2C4] text-xs font-bold">
                  <span>{isAr ? 'التفعيل النهائي: كابتن معتمد بشارة ذهبية' : 'Final Activation: Gold-Verified Drevo Captain'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: REVENUE & ECONOMICS SANDBOX CALCULATOR */}
      {activeSection === 'calculator' && (
        <div className="space-y-6 yd-rise">
          <div className="bg-white p-6 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-[#0A1230] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#0044FC]" />
                  <span>{isAr ? 'حاسبة المحاكاة المالية واقتصاديات التشغيل' : 'Interactive Unit Economics Sandbox'}</span>
                </h3>
                <p className="text-xs text-[#5F6582]">
                  {isAr
                    ? 'عدّل المعطيات أدناه لتوقع الإيرادات الشهرية والسنوية وحصة الكباتن في سوق القاهرة والجيزة.'
                    : 'Adjust the sliders below to simulate monthly GMV, take-rate revenue, captain earnings, and car care cross-sell.'}
                </p>
              </div>
            </div>

            {/* Sliders Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-[16px] bg-[#F6F7FA] border border-[#E4E7EF]">
              <div>
                <label className="block text-xs font-bold text-[#3D4466] mb-1">
                  {isAr ? 'عدد الطلاب شهرياً:' : 'Monthly Students:'} <span className="text-[#0044FC] font-black font-mono tabular-nums">{monthlyStudents}</span>
                </label>
                <input
                  type="range"
                  min="20"
                  max="2000"
                  step="20"
                  value={monthlyStudents}
                  onChange={(e) => setMonthlyStudents(Number(e.target.value))}
                  className="w-full accent-[#0044FC] cursor-pointer"
                />
                <span className="text-[10px] text-[#5F6582]">
                  {isAr ? 'من ٢٠ إلى ٢,٠٠٠ متدرب شهرياً' : '20 to 2,000 learners/mo'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D4466] mb-1">
                  {isAr ? 'متوسط سعر الباقة:' : 'Avg Package Price:'} <span className="text-[#0044FC] font-black font-mono tabular-nums">{avgPackagePrice} {isAr ? 'ج.م' : 'EGP'}</span>
                </label>
                <input
                  type="range"
                  min="1500"
                  max="6000"
                  step="100"
                  value={avgPackagePrice}
                  onChange={(e) => setAvgPackagePrice(Number(e.target.value))}
                  className="w-full accent-[#0044FC] cursor-pointer"
                />
                <span className="text-[10px] text-[#5F6582]">
                  {isAr ? 'من ١,٥٠٠ إلى ٦,٠٠٠ ج.م' : '1,500 to 6,000 EGP'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D4466] mb-1">
                  {isAr ? 'عمولة المنصة (%):' : 'Platform Take-Rate (%):'} <span className="text-[#0044FC] font-black font-mono tabular-nums">{takeRatePercent}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="25"
                  step="1"
                  value={takeRatePercent}
                  onChange={(e) => setTakeRatePercent(Number(e.target.value))}
                  className="w-full accent-[#0044FC] cursor-pointer"
                />
                <span className="text-[10px] text-[#5F6582]">
                  {isAr ? 'النسبة القياسية ١٥٪ في مصر' : 'Standard 15% in Egypt'}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3D4466] mb-1">
                  {isAr ? 'نسبة شراء صيانة السيارات (%):' : 'Car Care Conversion (%):'}{' '}
                  <span className="text-[#0B8A4E] font-black font-mono tabular-nums">{carCareAttachRate}%</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="70"
                  step="5"
                  value={carCareAttachRate}
                  onChange={(e) => setCarCareAttachRate(Number(e.target.value))}
                  className="w-full accent-[#0B8A4E] cursor-pointer"
                />
                <span className="text-[10px] text-[#5F6582]">
                  {isAr ? 'نحو ٣٥٪ من الخريجين خلال ٦ أشهر' : '~35% of graduates within 6 mos'}
                </span>
              </div>
            </div>

            {/* Calculated Output Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-[16px] border border-[#E4E7EF] bg-white yd-card-subtle">
                <p className="text-xs text-[#5F6582] font-medium">
                  {isAr ? 'إجمالي حجم المعاملات الشهري' : 'Monthly GMV (Gross)'}
                </p>
                <p className="text-2xl font-black text-[#0A1230] font-mono tabular-nums mt-1">
                  {monthlyGmvEgp.toLocaleString()} <span className="text-xs font-semibold font-sans text-[#5F6582]">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-[11px] text-[#5F6582] mt-1">
                  {isAr ? 'إجمالي ما يدفعه الطلاب عبر المنصة' : 'Total payments processed by the platform'}
                </p>
              </div>

              <div className="p-4 rounded-[16px] border border-[#A6E2C4] bg-[#E6F6EE] yd-card-subtle">
                <p className="text-xs text-[#0B8A4E] font-medium">
                  {isAr ? 'صافي إيراد المنصة الشهري' : 'Monthly Net Revenue (MRR)'}
                </p>
                <p className="text-2xl font-black text-[#0A1230] font-mono tabular-nums mt-1">
                  {totalMonthlyNetRevenueEgp.toLocaleString()} <span className="text-xs font-semibold font-sans text-[#0B8A4E]">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-[11px] text-[#0B8A4E] font-mono tabular-nums mt-1">
                  {monthlyLessonRevenueEgp.toLocaleString()} {isAr ? 'ج.م دروس' : 'EGP lessons'} + {monthlyCarCareRevenueEgp.toLocaleString()} {isAr ? 'ج.م صيانة' : 'EGP care'}
                </p>
              </div>

              <div className="p-4 rounded-[16px] border border-[#D6E0FF] bg-[#EBF0FF] yd-card-subtle">
                <p className="text-xs text-[#0044FC] font-medium">
                  {isAr ? 'صافي أرباح المنصة السنوية' : 'Annual Net Run-Rate (ARR)'}
                </p>
                <p className="text-2xl font-black text-[#0A1230] font-mono tabular-nums mt-1">
                  {annualNetRevenueEgp.toLocaleString()} <span className="text-xs font-semibold font-sans text-[#0044FC]">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-[11px] text-[#0044FC] font-mono tabular-nums mt-1">
                  ~ ${(annualNetRevenueEgp / 49).toFixed(0).toLocaleString()} {isAr ? 'دولار (سعر صرف تقريبي)' : 'USD (Approx. FX)'}
                </p>
              </div>

              <div className="p-4 rounded-[16px] border border-[#E4E7EF] bg-white yd-card-subtle">
                <p className="text-xs text-[#5F6582] font-medium">
                  {isAr ? 'مستحقات ومدفوعات الكباتن شهرياً' : 'Monthly Captain Payouts'}
                </p>
                <p className="text-2xl font-black text-[#0A1230] font-mono tabular-nums mt-1">
                  {monthlyInstructorsPayoutEgp.toLocaleString()} <span className="text-xs font-semibold font-sans text-[#5F6582]">{isAr ? 'ج.م' : 'EGP'}</span>
                </p>
                <p className="text-[11px] text-[#5F6582] mt-1">
                  {isAr ? 'تحول فورياً عبر إنستاباي وفودافون كاش' : 'Disbursed directly via InstaPay & IPN'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FUNDRAISING & ROADMAP */}
      {activeSection === 'fundraising' && (
        <div className="space-y-6 yd-rise">
          <div className="bg-white p-6 rounded-[20px] border border-[#E4E7EF] yd-card-subtle space-y-6">
            <h3 className="text-lg font-bold text-[#0A1230] flex items-center gap-2">
              <Building className="w-5 h-5 text-[#0044FC]" />
              <span>{isAr ? 'استراتيجية التمويل والانطلاق في مصر' : 'Fundraising Roadmap & Angel Pitching'}</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-5 rounded-[16px] border border-[#E4E7EF] bg-[#F6F7FA] space-y-3">
                <h4 className="font-bold text-[#0A1230] text-sm flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0044FC]"></span>
                  <span>{isAr ? 'مرحلة البداية الذاتية (١٠٠ – ١٥٠ ألف ج.م)' : 'Phase 1: Bootstrap (100k - 150k EGP)'}</span>
                </h4>
                <ul className="text-xs text-[#3D4466] space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? 'تجهيز ١٥ كابتن في التجمع والمعادي بملصقات وأقماع دريفو المغناطيسية (٢٥,٠٠٠ ج.م).'
                        : 'Onboard 15 verified captains in New Cairo/Maadi with rooftop cones & inspection (25k EGP).'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? 'حملات فيديو مركزة على الفتيات وطلبة الجامعات (٤٠,٠٠٠ ج.م).'
                        : 'Laser-focused TikTok/Reels ads targeting female learners & university campuses (40k EGP).'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? 'تأسيس شركة ذات مسؤولية محدودة وسجل تجاري وبطاقة ضريبية (٢٠,٠٠٠ ج.م).'
                        : 'LLC incorporation, tax card, and commercial register (20k EGP).'}
                    </span>
                  </li>
                </ul>
              </div>

              <div className="p-5 rounded-[16px] border border-[#A6E2C4] bg-[#E6F6EE] space-y-3">
                <h4 className="font-bold text-[#0A1230] text-sm flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0B8A4E]"></span>
                  <span>{isAr ? 'مرحلة التمويل التأسيسي (١٠٠ – ١٥٠ ألف دولار)' : 'Phase 2: Seed Accelerator ($100k - $150k USD)'}</span>
                </h4>
                <ul className="text-xs text-[#3D4466] space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#0A1230]">{isAr ? 'فلات ٦ لابز القاهرة:' : 'Flat6Labs Cairo:'}</strong>{' '}
                      {isAr
                        ? 'برنامج التمويل الأولي يقدم ٥٠ إلى ٧٥ ألف دولار كاش + تدريب واستشارات قانونية لدخول السوق المصري.'
                        : 'Offers $50k-$75k cash + regulatory mentorship for tech-enabled marketplace models.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#0A1230]">{isAr ? 'فلك للشركات الناشئة:' : 'Falak Startups:'}</strong>{' '}
                      {isAr
                        ? 'مدعومة من وزارة التعاون الدولي وتركز على حلول النقل الذكي والأمان على الطرق.'
                        : 'Backed by Egypt’s Ministry of Int. Cooperation, prioritizing smart mobility & road safety.'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0B8A4E] shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-[#0A1230]">{isAr ? 'ملائكة القاهرة:' : 'Cairo Angels:'}</strong>{' '}
                      {isAr
                        ? 'شبكة مستثمرين ملائكيين تضم قيادات قطاع السيارات ورجال الأعمال في مصر.'
                        : 'Leading angel syndicate with strong automotive executive connections in Egypt.'}
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
