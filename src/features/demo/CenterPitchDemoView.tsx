import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '@core/store/AppContext';
import { useMobileNavigation } from '@navigation/MobileNavigationContext';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  Film,
  Globe,
  GraduationCap,
  Lock,
  MapPin,
  Pause,
  Play,
  Presentation,
  ShieldCheck,
  Sparkles,
  Smartphone,
  UserCheck,
  Wallet,
} from 'lucide-react';
import logoWhiteImg from '@assets/drevo/logoWhite.png';
import logoColourImg from '@assets/drevo/logoColour.png';
import welcomeImg from '@assets/drevo/welcome.jpg';
import moroorImg from '@assets/drevo/poster-moroor.jpg';

interface DemoSlide {
  id: string;
  tagEn: string;
  tagAr: string;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  bulletsEn: string[];
  bulletsAr: string[];
  highlightMetric: string;
  highlightLabelEn: string;
  highlightLabelAr: string;
  speakerNotesAr: string;
  speakerNotesEn: string;
  visualType:
    | 'cover'
    | 'problem'
    | 'ecosystem'
    | 'student'
    | 'escrow'
    | 'center'
    | 'coach'
    | 'moroor'
    | 'roi'
    | 'launch';
}

const DEMO_SLIDES: DemoSlide[] = [
  {
    id: 'cover',
    tagEn: 'DRIVING CENTER PARTNERSHIP',
    tagAr: 'عرض شراكة مراكز القيادة',
    titleEn: 'Drevo — The Complete Driving School Ecosystem in Egypt',
    titleAr: 'منظومة Drevo المتكاملة لمراكز تعليم القيادة في مصر',
    subtitleEn:
      'One connected platform uniting Students, Driving Centers, and Certified Coaches with protected payments and live GPS verification.',
    subtitleAr:
      'منصة واحدة بتربط المتدرب، والسنتر، والمدرب بحجوزات فورية، دفع مضمون، ومتابعة حية بالـ GPS.',
    bulletsEn: [
      'Brings pre-paid learners in your coverage zones',
      'Dedicated Center Portal for fleet, branches & payouts',
      'Built specifically for Egypt (InstaPay, EGP, Moroor)',
    ],
    bulletsAr: [
      'عملاء جاهزين ومدفوعين مقدماً في مناطق فروع السنتر',
      'لوحة تحكم للسنتر لإدارة المدربين والعربيات والحسابات',
      'مصمم للسوق المصري (InstaPay، الجنيه المصري، اختبار المرور)',
    ],
    highlightMetric: '3-in-1',
    highlightLabelEn: 'Student · Center · Coach',
    highlightLabelAr: 'طالب · سنتر · مدرب',
    speakerNotesAr:
      'ابدأ بجملة واضحة: "إحنا مش جايين ننافس السنتر، إحنا بنقدملكم سيستم متكامل يجيبلكم عملاء جاهزين وينظم شغل المدربين والعربيات والفلوس في مكان واحد."',
    speakerNotesEn:
      'Open with: "We are not competing with your center — we bring you ready-to-book students and give you full control over fleet, coaches, and payouts."',
    visualType: 'cover',
  },
  {
    id: 'problem',
    tagEn: 'THE MARKET CHALLENGE',
    tagAr: 'التحدي الحالي في السوق',
    titleEn: 'Why Traditional Driving Centers Lose Time & Revenue',
    titleAr: 'ليه مراكز تعليم القيادة بتخسر وقت ومجهود كل يوم؟',
    subtitleEn:
      'High ad spend, unverified cancellations, and zero visibility once the car leaves the branch.',
    subtitleAr:
      'تكلفة إعلانات عالية، إلغاء مفاجئ بيضيع وقت العربية، وصعوبة متابعة المدرب بره الفرع.',
    bulletsEn: [
      'Expensive social ads with low booking commitment',
      'Last-minute student cancellations waste instructor & car hours',
      'Hard to verify actual start/end times or off-ledger cash',
    ],
    bulletsAr: [
      'إعلانات سوشيال ميديا مكلفة مع استفسارات كتير بدون حجز جاد',
      'إلغاء المتدرب قبل الحصة بساعة بيضيع وقت المدرب والعربية',
      'صعوبة التأكد من التزام المدرب بالمواعيد أو تحصيل مبالغ بره السنتر',
    ],
    highlightMetric: '40%',
    highlightLabelEn: 'Lost fleet time from manual scheduling',
    highlightLabelAr: 'وقت ضائع من الإدارة اليدوية',
    speakerNotesAr:
      'اسأل مدير السنتر: "بيحصل كام مرة إن عميل يحجز ويلغي قبلها بساعة أو يسأل على السعر وميكملش؟ السيستم ده بيحل النقطة دي تماماً."',
    speakerNotesEn:
      'Ask the manager: "How often does a student cancel 1 hour before class or inquire without paying? Our platform solves both automatically."',
    visualType: 'problem',
  },
  {
    id: 'ecosystem',
    tagEn: 'THE CONNECTED SOLUTION',
    tagAr: 'الحل المتكامل',
    titleEn: 'Three Synchronized Apps Working Together in Real Time',
    titleAr: '٣ تطبيقات مترابطة لحظياً تخدم السنتر',
    subtitleEn:
      'Every booking flows seamlessly from student checkout to center dispatch to coach GPS verification.',
    subtitleAr:
      'كل حجز بيتنقل أوتوماتيك من تطبيق الطالب لبورتال السنتر لتطبيق المدرب بالـ GPS.',
    bulletsEn: [
      'Student App: Browse, filter, book, pay & study Moroor signs',
      'Center Portal (/center): Accept orders, assign fleet & track revenue',
      'Coach App: Instant alerts, GPS + OTP start & student skill grading',
    ],
    bulletsAr: [
      'تطبيق المتدرب: فلترة، حجز، دفع، ومذاكرة إشارات المرور',
      'لوحة السنتر (/center): استلام الطلبات، تعيين المدرب والعربية، وتقارير الأرباح',
      'تطبيق المدرب: إشعارات فورية، تأكيد بالـ GPS والـ OTP، وتقييم الطالب',
    ],
    highlightMetric: '100%',
    highlightLabelEn: 'Live sync across all 3 portals',
    highlightLabelAr: 'ربط لحظي بين الـ ٣ أطراف',
    speakerNotesAr:
      'وضّحله إن الدائرة مقفولة: الطالب ميعرفش يروح للمدرب من ورا السنتر، والسنتر شايف كل حصة وكل جنيه في لوحة واحدة.',
    speakerNotesEn:
      'Highlight the closed loop: students cannot bypass the center, and management sees every lesson and payout in one dashboard.',
    visualType: 'ecosystem',
  },
  {
    id: 'student',
    tagEn: 'STUDENT APP FLOW',
    tagAr: 'رحلة المتدرب على الموبايل',
    titleEn: 'Book a Verified Coach or Center Package in Under 60 Seconds',
    titleAr: 'حجز باقة كاملة في أقل من دقيقة بأسلوب احترافي',
    subtitleEn:
      'Smart filters for Cairo/Giza areas, Automatic/Manual transmission, and Coach gender preference.',
    subtitleAr:
      'فلترة بالمنطقة، نوع الفتيس (أوتوماتيك / مانيوال)، وتفضيل مدرب أو مدربة مع التحقق بالـ OTP.',
    bulletsEn: [
      'Egyptian mobile OTP verification prevents fake bookings',
      'Transparent hourly & multi-session packages (5 / 10 / 20 hrs)',
      'Real car photos, short reels & verified student reviews',
    ],
    bulletsAr: [
      'تسجيل وتأكيد برقم الموبايل المصري (OTP) لمنع الحجوزات الوهمية',
      'باقات واضحة بالساعة (٥ / ١٠ / ٢٠ ساعة) مع تثبيت مواعيد الأسبوع',
      'عرض صور العربية والريلز وتقييمات المتدربين السابقين لزيادة الثقة',
    ],
    highlightMetric: '< 60s',
    highlightLabelEn: 'From search to confirmed booking',
    highlightLabelAr: 'من البحث لتأكيد الحجز',
    speakerNotesAr:
      'ورّيله تطبيق المتدرب على موبايلك هنا، وخلّيه يشوف إن المتدرب بيدخل يختار المنطقة ونوع العربية فبيجيله حاجات جاهزة ومناسبة للسنتر.',
    speakerNotesEn:
      'Show the Student App on your phone here so the manager sees how smoothly students pick area, transmission, and package.',
    visualType: 'student',
  },
  {
    id: 'escrow',
    tagEn: 'INSTAPAY ESCROW & 6H / 2H POLICY',
    tagAr: 'الدفع الآمن وسياسة حماية المواعيد',
    titleEn: 'Pre-Paid Escrow & Smart 6h / 2h Cancellation Rules',
    titleAr: 'دفع مقدم عبر InstaPay + سياسة إلغاء تحفظ حق السنتر',
    subtitleEn:
      'Students pay upfront; our automated policy shields your fleet from last-minute no-shows.',
    subtitleAr:
      'المتدرب بيدفع مقدماً في نظام ضمان، وقواعد الإلغاء والتعديل التلقائية بتحمي وقت العربية والمدرب.',
    bulletsEn: [
      '6+ hours before lesson: Free reschedule or 100% wallet refund',
      '2–6 hours before lesson: Reschedule locked; cancel refunds 50% (50% stays)',
      'Under 2 hours: Locked completely — full lesson fee protected',
    ],
    bulletsAr: [
      'قبل الحصة بـ ٦ ساعات أو أكثر: تعديل أو إلغاء مجاني ١٠٠٪',
      'قبل الحصة بـ ٢ إلى ٦ ساعات: التعديل مقفول، والإلغاء بخصم ٥٠٪ تعويضاً للسنتر والمدرب',
      'أقل من ساعتين: الحصة مقفولة تماماً ولا يوجد استرداد لحماية وقت الأسطول',
    ],
    highlightMetric: '6h / 2h',
    highlightLabelEn: 'Automated fleet protection',
    highlightLabelAr: 'حماية تلقائية للأسطول',
    speakerNotesAr:
      'دي أكتر نقطة بتعجب أصحاب المراكز: لو طالب لغى قبلها بساعتين أو تلاتة، السنتر والمدرب حقهم محفوظ أوتوماتيك من غير أي جدال.',
    speakerNotesEn:
      'Center owners love this rule: if a student cancels within 2–6h or <2h, your coach and vehicle time is automatically protected.',
    visualType: 'escrow',
  },
  {
    id: 'center',
    tagEn: 'CENTER PORTAL (/center)',
    tagAr: 'لوحة تحكم السنتر (/center)',
    titleEn: 'Full Command Center for Branches, Fleet & Coach Dispatch',
    titleAr: 'لوحة إدارة شاملة للفروع، الطلبات، والمدربين',
    subtitleEn:
      'Receive incoming regional bookings, assign any car/coach in one click, and monitor every pound.',
    subtitleAr:
      'استقبل طلبات منطقتك لحظياً، وزّعها على مدربينك وعربياتك بضغطة، وتابع الساعات والأرباح.',
    bulletsEn: [
      'Live request queue filtered to your branches & pickup zones',
      'One-click assignment of your own coaches and training cars',
      'Track completed hours, active GPS sessions & escrow releases',
    ],
    bulletsAr: [
      'استقبال طلبات الحجز القريبة من فروع السنتر فورياً',
      'تخصيص المدرب المتاح والعربية المناسبة بضغطة زر وإشعار المتدرب',
      'متابعة إجمالي الساعات المنفذة، أرباح كل مدرب، والتسويات المالية',
    ],
    highlightMetric: '1 Click',
    highlightLabelEn: 'Dispatch coach & vehicle',
    highlightLabelAr: 'تعيين المدرب والعربية',
    speakerNotesAr:
      'افتحله بورتال السنتر لايف (/center) من الزرار اللي تحت وورّيه شكل جدول الطلبات وتعيين المدربين — دي اللحظة اللي بيحس فيها إن عنده سيستم شركة كبيرة.',
    speakerNotesEn:
      'Click the live Center Portal button below to show the dispatch queue and fleet roster live.',
    visualType: 'center',
  },
  {
    id: 'coach',
    tagEn: 'FIELD VERIFICATION',
    tagAr: 'الرقابة الميدانية بالـ GPS والـ OTP',
    titleEn: 'GPS Proximity & OTP Check-In Eliminates Off-App Leakage',
    titleAr: 'توثيق كل حصة بالـ GPS وكود OTP لمنع أي تلاعب',
    subtitleEn:
      'Lessons only start when coach & learner meet at the pin and confirm the session OTP.',
    subtitleAr:
      'الحصة مبتبدأش رسمياً إلا لما المدرب والطالب يتقابلوا في اللوكيشن ويتأكدوا بكود الـ OTP.',
    bulletsEn: [
      'Coach arrives at pinned pickup location with live proximity check',
      'Dual verification locks start & end timestamps accurately',
      'Coach scores driving skills (parking, highway, traffic) after class',
    ],
    bulletsAr: [
      'مطابقة وصول المدرب ونقطة الالتقاء على الخريطة',
      'تأكيد كود الحصة يضمن بداية ونهاية فعلية للساعة التدريبية',
      'تقييم مهارات المتدرب بعد كل درس يرفع تقييم السنتر على المنصة',
    ],
    highlightMetric: 'GPS + OTP',
    highlightLabelEn: 'Zero fake check-ins',
    highlightLabelAr: 'توثيق فعلي للحضور',
    speakerNotesAr:
      'وضّح إن ده بيحمي السنتر قبل الطالب: تقدر تعرف المدرب وصل إمتى وخلّص إمتى بالظبط من غير مكالمات متابعة.',
    speakerNotesEn:
      'Explain that this protects the center: management knows exact arrival and completion times without manual phone check-ins.',
    visualType: 'coach',
  },
  {
    id: 'moroor',
    tagEn: 'EGYPT MOROOR ACADEMY',
    tagAr: 'أكاديمية المرور والاختبارات النظرية',
    titleEn: 'Real Egyptian Traffic Signs, Video Guides & Mock Exams',
    titleAr: 'إشارات المرور الحقيقية وامتحانات نظرية جاهزة للطلاب',
    subtitleEn:
      'Gives your students higher pass rates while keeping lightweight video previews fast on mobile.',
    subtitleAr:
      'بتجهز طلاب السنتر لاختبار المرور النظري والعملي بفيديوهات خفيفة وعلامات مرور حقيقية.',
    bulletsEn: [
      'Complete Arabic/English catalog of Egyptian road signs',
      'Interactive mock theory exams with instant scoring',
      'Digital Skill Passport tracking progress toward the license',
    ],
    bulletsAr: [
      'دليل شامل لعلامات المرور المصرية الحقيقية (تحذير، منع، إلزام، إرشاد)',
      'اختبارات مرور نظرية تفاعلية بالدرجة الفورية والتصحيح',
      'جواز مهارات رقمي يتابع تطور الطالب من أول حصة لحد الرخصة',
    ],
    highlightMetric: '95%+',
    highlightLabelEn: 'Higher student readiness',
    highlightLabelAr: 'جاهزية أعلى لاختبار المرور',
    speakerNotesAr:
      'قوله: "العميل لما يلاقي عندك نظام متابعة وامتحانات مرور مجانية جوه التطبيق، هيفضّل سنترك عن أي مكان تاني."',
    speakerNotesEn:
      'Tell them: "Students choose your center over competitors when they get free Moroor practice exams and skill tracking included."',
    visualType: 'moroor',
  },
  {
    id: 'roi',
    tagEn: 'PARTNERSHIP IMPACT',
    tagAr: 'العائد المباشر للسنتر',
    titleEn: 'Why Partner With Drevo Today?',
    titleAr: 'ليه تنضم لمنظومة Drevo النهارده؟',
    subtitleEn:
      'Zero upfront software cost — unlock digital bookings, fleet utilization, and protected payouts.',
    subtitleAr:
      'بدون أي تكلفة تأسيس برمجية — زيادة إشغال العربيات، تحصيل مضمون، وواجهة رقمية باسم سنترك.',
    bulletsEn: [
      '0 EGP setup cost — ready-to-use Center Portal & Coach App',
      'Higher fleet utilization during off-peak morning & afternoon slots',
      'Verified center badge builds instant trust with families & learners',
    ],
    bulletsAr: [
      'صفر تكلفة برمجة أو تطوير — السيستم كله جاهز وشغال',
      'ملء ساعات الفراغ للعربيات والمدربين في الأوقات الهادية',
      'شارة توثيق السنتر بتزود ثقة أولياء الأمور والمتدربين الجدد',
    ],
    highlightMetric: '0 EGP',
    highlightLabelEn: 'Upfront setup cost',
    highlightLabelAr: 'تكلفة تأسيس',
    speakerNotesAr:
      'ركّز هنا على إن السنتر مش بيدفع فلوس في الأول، وإحنا بنشاركهم النجاح مع كل حجز حقيقي يتم.',
    speakerNotesEn:
      'Emphasize zero upfront risk — the center pays nothing to onboard and gains verified bookings immediately.',
    visualType: 'roi',
  },
  {
    id: 'launch',
    tagEn: '48-HOUR ONBOARDING',
    tagAr: 'خطوات التشغيل خلال ٤٨ ساعة',
    titleEn: 'Ready to Go Live This Week in 3 Simple Steps',
    titleAr: 'جاهزين نبدأ التشغيل التجريبي معاكم خلال ٤٨ ساعة',
    subtitleEn:
      'Onboard your branches, register your coaches & vehicles, and start receiving pre-paid bookings.',
    subtitleAr:
      'تسجيل الفروع، إضافة المدربين والعربيات، واستلام أول حجوزات في منطقتكم فوراً.',
    bulletsEn: [
      'Step 1: Register Center profile, branches & service areas',
      'Step 2: Add verified coaches & dual-control cars (Auto/Manual)',
      'Step 3: Go live & accept your first pre-paid Drevo learners',
    ],
    bulletsAr: [
      '١. تسجيل بيانات السنتر والفروع وتحديد مناطق التغطية والباقات',
      '٢. إضافة المدربين المعتمدين وربط السيارات (أوتوماتيك / مانيوال)',
      '٣. تفعيل لوحة السنتر واستقبال أول حجوزات مدفوعة فوراً',
    ],
    highlightMetric: '48 hrs',
    highlightLabelEn: 'From signup to live bookings',
    highlightLabelAr: 'من التسجيل لأول حجز',
    speakerNotesAr:
      'اقفل بسؤال مباشر: "إيه أكتر فرع تحب نبدأ بيه التشغيل التجريبي الأسبوع ده، وكام مدرب عندكم جاهزين نضيفهم؟"',
    speakerNotesEn:
      'Close with a clear ask: "Which branch should we start our pilot with this week, and how many coaches should we onboard first?"',
    visualType: 'launch',
  },
];

function buildStandaloneOfflineHtml(slides: DemoSlide[]): string {
  const serialized = JSON.stringify(slides).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="Drevo Demo" />
<title>Drevo — Center Pitch Demo</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, Arial, sans-serif; background: #0A1230; color: #FFFFFF; min-height: 100vh; display: flex; flex-direction: column; }
  .topbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 18px; background: rgba(255,255,255,0.06); border-bottom: 1px solid rgba(255,255,255,0.12); flex-wrap: wrap; }
  .brand { font-weight: 900; font-size: 18px; letter-spacing: -0.02em; display: flex; align-items: center; gap: 8px; }
  .badge { background: #0044FC; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 800; }
  .controls { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .btn { background: rgba(255,255,255,0.12); color: #fff; border: 1px solid rgba(255,255,255,0.2); padding: 8px 14px; border-radius: 12px; font-size: 13px; font-weight: 700; cursor: pointer; }
  .btn.primary { background: #0044FC; border-color: #0044FC; }
  .stage { flex: 1; display: flex; align-items: center; justify-content: center; padding: 20px; }
  .card { width: 100%; max-width: 980px; background: linear-gradient(155deg, #0030B8 0%, #0A1230 68%); border: 1px solid rgba(255,255,255,0.16); border-radius: 28px; padding: 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
  .tag { color: #FFB020; font-size: 12px; font-weight: 800; letter-spacing: 0.06em; margin-bottom: 10px; }
  .title { font-size: clamp(24px, 3.6vw, 38px); font-weight: 900; line-height: 1.25; margin-bottom: 12px; }
  .sub { color: #DCE5FF; font-size: 16px; line-height: 1.6; margin-bottom: 22px; }
  .grid { display: grid; grid-template-columns: 1fr 240px; gap: 18px; align-items: stretch; }
  @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  .bullets { background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
  .bullet { display: flex; align-items: flex-start; gap: 10px; font-size: 15px; line-height: 1.55; }
  .dot { width: 22px; height: 22px; border-radius: 999px; background: #0B8A4E; color: #fff; font-size: 12px; font-weight: 900; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; }
  .kpi { background: #FFFFFF; color: #0A1230; border-radius: 20px; padding: 20px; display: flex; flex-direction: column; justify-content: center; text-align: center; }
  .kpi-val { font-size: 36px; font-weight: 900; color: #0044FC; line-height: 1.1; }
  .kpi-lbl { font-size: 13px; font-weight: 700; color: #3D4466; margin-top: 8px; }
  .notes { margin-top: 16px; background: rgba(255, 176, 32, 0.14); border: 1px solid rgba(255, 176, 32, 0.35); border-radius: 14px; padding: 12px 16px; font-size: 13px; color: #FFE8B3; line-height: 1.55; }
  .progress { height: 4px; background: rgba(255,255,255,0.12); border-radius: 999px; overflow: hidden; margin-top: 18px; }
  .bar { height: 100%; background: #FFB020; transition: width 0.3s ease; }
</style>
</head>
<body>
  <div class="topbar">
    <div class="brand">Drevo <span class="badge">Center Offline Demo</span></div>
    <div class="controls">
      <button class="btn" onclick="toggleLang()" id="langBtn">English</button>
      <button class="btn primary" onclick="togglePlay()" id="playBtn">▶ تشغيل تلقائي</button>
      <button class="btn" onclick="prev()">السابق</button>
      <span id="counter" style="font-size:13px;font-weight:700;padding:0 6px;">1 / 10</span>
      <button class="btn" onclick="next()">التالي</button>
    </div>
  </div>
  <div class="stage">
    <div class="card">
      <div class="tag" id="tag"></div>
      <div class="title" id="title"></div>
      <div class="sub" id="sub"></div>
      <div class="grid">
        <div class="bullets" id="bullets"></div>
        <div class="kpi">
          <div class="kpi-val" id="kpiVal"></div>
          <div class="kpi-lbl" id="kpiLbl"></div>
        </div>
      </div>
      <div class="notes" id="notes"></div>
      <div class="progress"><div class="bar" id="bar"></div></div>
    </div>
  </div>
<script>
const SLIDES = ${serialized};
let idx = 0, lang = 'ar', timer = null;
function render() {
  const s = SLIDES[idx];
  const isAr = lang === 'ar';
  document.documentElement.dir = isAr ? 'rtl' : 'ltr';
  document.getElementById('tag').textContent = isAr ? s.tagAr : s.tagEn;
  document.getElementById('title').textContent = isAr ? s.titleAr : s.titleEn;
  document.getElementById('sub').textContent = isAr ? s.subtitleAr : s.subtitleEn;
  const list = isAr ? s.bulletsAr : s.bulletsEn;
  document.getElementById('bullets').innerHTML = list.map(b => '<div class="bullet"><span class="dot">✓</span><span>' + b + '</span></div>').join('');
  document.getElementById('kpiVal').textContent = s.highlightMetric;
  document.getElementById('kpiLbl').textContent = isAr ? s.highlightLabelAr : s.highlightLabelEn;
  document.getElementById('notes').textContent = (isAr ? 'كلام العرض: ' : 'Speaker Note: ') + (isAr ? s.speakerNotesAr : s.speakerNotesEn);
  document.getElementById('counter').textContent = (idx + 1) + ' / ' + SLIDES.length;
  document.getElementById('bar').style.width = (((idx + 1) / SLIDES.length) * 100) + '%';
  document.getElementById('langBtn').textContent = isAr ? 'English' : 'عربي';
  document.getElementById('playBtn').textContent = timer ? (isAr ? '⏸ إيقاف' : '⏸ Pause') : (isAr ? '▶ تشغيل تلقائي' : '▶ Auto-Play');
}
function next() { idx = (idx + 1) % SLIDES.length; render(); }
function prev() { idx = (idx - 1 + SLIDES.length) % SLIDES.length; render(); }
function toggleLang() { lang = lang === 'ar' ? 'en' : 'ar'; render(); }
function togglePlay() {
  if (timer) { clearInterval(timer); timer = null; }
  else { timer = setInterval(next, 5500); }
  render();
}
document.addEventListener('keydown', e => { if (e.key === 'ArrowRight') next(); if (e.key === 'ArrowLeft') prev(); });
render();
</script>
</body>
</html>`;
}

export interface CenterPitchDemoViewProps {
  onExitDemo?: () => void;
}

export const CenterPitchDemoView: React.FC<CenterPitchDemoViewProps> = ({ onExitDemo }) => {
  const { setRole, setAuthScreen, language, setLanguage } = useApp();
  const { setActiveTab } = useMobileNavigation();

  const [demoLang, setDemoLang] = useState<'ar' | 'en'>(language === 'en' ? 'ar' : language);
  const [slideIndex, setSlideIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(true);

  const isRtl = demoLang === 'ar';
  const currentSlide = DEMO_SLIDES[slideIndex];

  useEffect(() => {
    if (!isAutoPlaying || showVideoPlayer) return;
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
    }, 6000);
    return () => window.clearInterval(id);
  }, [isAutoPlaying, showVideoPlayer]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setSlideIndex((prev) => (isRtl ? (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length : (prev + 1) % DEMO_SLIDES.length));
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => (isRtl ? (prev + 1) % DEMO_SLIDES.length : (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length));
      } else if (e.key === ' ') {
        e.preventDefault();
        setIsAutoPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isRtl]);

  const progressPct = useMemo(
    () => Math.round(((slideIndex + 1) / DEMO_SLIDES.length) * 100),
    [slideIndex]
  );

  const handleDownloadOfflineHtml = () => {
    const html = buildStandaloneOfflineHtml(DEMO_SLIDES);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Drevo-Center-Demo-Offline.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const jumpToLivePortal = (target: 'student' | 'center' | 'instructor') => {
    setLanguage(demoLang);
    if (target === 'center') {
      window.history.pushState({}, '', '/center');
      setRole('center');
    } else if (target === 'instructor') {
      window.history.pushState({}, '', '/');
      setRole('instructor');
      setAuthScreen(null);
    } else {
      window.history.pushState({}, '', '/');
      setRole('student');
      setAuthScreen(null);
      setActiveTab('home');
    }
    onExitDemo?.();
  };

  const renderSlideVisual = (slide: DemoSlide) => {
    if (slide.visualType === 'cover') {
      return (
        <div className="relative h-full min-h-[260px] rounded-[22px] overflow-hidden border border-white/15 bg-[#0A1230]">
          <img
            src={welcomeImg}
            alt="Drevo Egypt"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230] via-[#0A1230]/25 to-transparent" />
          <div className="absolute bottom-4 inset-x-4 flex items-center justify-between gap-2">
            <img src={logoWhiteImg} alt="Drevo" className="h-7 w-auto" />
            <span className="px-3 py-1 rounded-full bg-[#0044FC] text-white text-[11px] font-extrabold">
              {isRtl ? 'جاري العرض التلقائي' : 'Auto Demo Ready'}
            </span>
          </div>
        </div>
      );
    }

    if (slide.visualType === 'moroor') {
      return (
        <div className="relative h-full min-h-[260px] rounded-[22px] overflow-hidden border border-white/15 bg-[#0A1230]">
          <img
            src={moroorImg}
            alt="Moroor Academy"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1230]/90 via-transparent to-transparent" />
          <div className="absolute bottom-4 inset-x-4 text-white">
            <p className="text-xs font-bold text-[#FFB020]">
              {isRtl ? 'إشارات المرور والامتحانات' : 'Road Signs & Exams'}
            </p>
            <p className="text-sm font-extrabold mt-0.5">
              {isRtl ? 'محتوى متكامل لرفع نسبة نجاح المتدربين' : 'Built-in theory & sign practice'}
            </p>
          </div>
        </div>
      );
    }

    if (slide.visualType === 'escrow') {
      return (
        <div className="h-full rounded-[22px] bg-white text-[#0A1230] p-4 flex flex-col justify-between gap-2.5 border border-[#E4E7EF]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#0044FC]">
              {isRtl ? 'سياسة الإلغاء والتعديل الذكية' : '6h / 2h Cancellation Policy'}
            </span>
            <Lock className="w-4 h-4 text-[#0044FC]" />
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#E6F6EE] text-[#0B8A4E] font-bold">
              {isRtl ? '٦+ ساعات: تعديل أو إلغاء مجاني ١٠٠٪' : '6+ hrs: Free reschedule / 100% refund'}
            </div>
            <div className="p-2.5 rounded-xl bg-[#FFF4DC] text-[#9A5B00] font-bold">
              {isRtl ? '٢–٦ ساعات: التعديل مغلق · استرداد ٥٠٪' : '2–6 hrs: Reschedule locked · 50% refund'}
            </div>
            <div className="p-2.5 rounded-xl bg-[#FDECEC] text-[#B42318] font-bold">
              {isRtl ? 'أقل من ساعتين: الموعد مقفول بالكامل' : '< 2 hrs: Fully locked for fleet safety'}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#EBF0FF] text-[#0044FC] text-[11px] font-bold flex items-center gap-2">
            <Wallet className="w-4 h-4 shrink-0" />
            <span>
              {isRtl ? 'InstaPay + حفظ المبلغ في Escrow آمن' : 'InstaPay + Protected Escrow'}
            </span>
          </div>
        </div>
      );
    }

    if (slide.visualType === 'center') {
      return (
        <div className="h-full rounded-[22px] bg-white text-[#0A1230] p-4 flex flex-col justify-between gap-3 border border-[#E4E7EF]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#0044FC] text-white flex items-center justify-center">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold">Center Portal</p>
                <p className="text-[10px] text-[#5F6582]">/center</p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F6EE] text-[#0B8A4E] text-[10px] font-extrabold">
              Live
            </span>
          </div>
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between">
              <span className="font-bold">{isRtl ? 'طلب حجز · مدينة نصر (١٠ ساعات)' : 'New Booking · Nasr City (10 hrs)'}</span>
              <span className="text-[#0044FC] font-extrabold">3,450 EGP</span>
            </div>
            <div className="p-2.5 rounded-xl bg-[#F6F7FA] border border-[#E4E7EF] flex items-center justify-between">
              <span className="font-bold">{isRtl ? 'تعيين: كابتن محمد + إلنترا أوتوماتيك' : 'Assigned: Capt. Mohamed · Auto'}</span>
              <CheckCircle2 className="w-4 h-4 text-[#0B8A4E]" />
            </div>
          </div>
          <button
            type="button"
            onClick={() => jumpToLivePortal('center')}
            className="w-full py-2.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-extrabold cursor-pointer transition-colors"
          >
            {isRtl ? 'افتح لوحة السنتر لايف الآن' : 'Open Live Center Portal'}
          </button>
        </div>
      );
    }

    if (slide.visualType === 'ecosystem') {
      return (
        <div className="h-full rounded-[22px] bg-white/10 border border-white/15 p-4 flex flex-col justify-center gap-2.5">
          {[
            {
              icon: <Smartphone className="w-4 h-4" />,
              title: isRtl ? 'تطبيق المتدرب' : 'Student App',
              sub: isRtl ? 'حجز ودفع واستعداد للمرور' : 'Book, pay & learn Moroor',
            },
            {
              icon: <Building2 className="w-4 h-4" />,
              title: isRtl ? 'بورتال السنتر' : 'Center Portal',
              sub: isRtl ? 'إدارة الطلبات والمدربين والعربيات' : 'Manage requests, fleet & payouts',
            },
            {
              icon: <UserCheck className="w-4 h-4" />,
              title: isRtl ? 'تطبيق المدرب' : 'Coach App',
              sub: isRtl ? 'تأكيد الحصة بالـ GPS والـ OTP' : 'GPS + OTP verified check-ins',
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-3 rounded-2xl bg-white text-[#0A1230] flex items-center gap-3 shadow-xs"
            >
              <div className="w-9 h-9 rounded-xl bg-[#EBF0FF] text-[#0044FC] flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold">{item.title}</p>
                <p className="text-[11px] text-[#5F6582] truncate">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div className="h-full rounded-[22px] bg-white text-[#0A1230] p-5 flex flex-col justify-between border border-[#E4E7EF]">
        <div className="flex items-center justify-between">
          <img src={logoColourImg} alt="Drevo" className="h-6 w-auto" />
          <span className="px-2.5 py-1 rounded-full bg-[#EBF0FF] text-[#0044FC] text-[10px] font-extrabold">
            {isRtl ? currentSlide.tagAr : currentSlide.tagEn}
          </span>
        </div>
        <div className="my-4 text-center py-4 rounded-2xl bg-[#F6F7FA] border border-[#E4E7EF]">
          <p className="text-4xl font-black text-[#0044FC] tracking-tight">
            {slide.highlightMetric}
          </p>
          <p className="text-xs font-bold text-[#3D4466] mt-1.5 px-3">
            {isRtl ? slide.highlightLabelAr : slide.highlightLabelEn}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold text-center text-[#5F6582]">
          <div className="p-2 rounded-xl bg-[#F6F7FA] flex flex-col items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[#0044FC]" />
            <span>GPS</span>
          </div>
          <div className="p-2 rounded-xl bg-[#F6F7FA] flex flex-col items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-[#0B8A4E]" />
            <span>6h / 2h</span>
          </div>
          <div className="p-2 rounded-xl bg-[#F6F7FA] flex flex-col items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FFB020]" />
            <span>Escrow</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      lang={isRtl ? 'ar' : 'en'}
      style={{
        fontFamily: isRtl
          ? "'Cairo', system-ui, sans-serif"
          : "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
      className="min-h-screen bg-[#070D22] text-white flex flex-col"
    >
      {/* Top Presenter & Download Toolbar */}
      <header className="sticky top-0 z-30 bg-[#0A1230]/95 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-3">
            {onExitDemo && (
              <button
                type="button"
                onClick={onExitDemo}
                className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className={`w-4 h-4 ${isRtl ? 'rotate-180' : ''}`} />
                <span>{isRtl ? 'رجوع للتطبيق' : 'Back to App'}</span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <img src={logoWhiteImg} alt="Drevo" className="h-6 w-auto" />
              <span className="px-2.5 py-0.5 rounded-full bg-[#0044FC] text-[11px] font-extrabold">
                {isRtl ? 'عرض السنتر التفاعلي' : 'Center Pitch Demo'}
              </span>
            </div>
          </div>

          {/* Export / Download Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/Drevo-Center-Pitch-Deck.pptx"
              download="Drevo-Center-Pitch-Deck.pptx"
              className="px-3 py-2 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تنزيل PowerPoint (.pptx)' : 'Download PowerPoint'}</span>
            </a>

            <a
              href="/Drevo-Center-Demo.mp4"
              download="Drevo-Center-Demo.mp4"
              className="px-3 py-2 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors"
            >
              <Film className="w-3.5 h-3.5" />
              <span>{isRtl ? 'تنزيل الفيديو (MP4)' : 'Download Video (MP4)'}</span>
            </a>

            <button
              type="button"
              onClick={handleDownloadOfflineHtml}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileDown className="w-3.5 h-3.5 text-[#FFB020]" />
              <span>{isRtl ? 'نسخة أوفلاين للموبايل (.html)' : 'Offline Mobile Deck'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowVideoPlayer((v) => !v)}
              className="px-3 py-2 rounded-xl bg-[#FFB020] hover:bg-[#E59B10] text-[#0A1230] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {showVideoPlayer
                  ? isRtl
                    ? 'رجوع للشرائح'
                    : 'Back to Slides'
                  : isRtl
                  ? 'تشغيل الفيديو الجاهز'
                  : 'Watch MP4 Video'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setDemoLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{demoLang === 'ar' ? 'English' : 'عربي'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Presentation Stage */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-5 flex flex-col gap-4">
        {showVideoPlayer ? (
          <div className="bg-[#0A1230] border border-white/15 rounded-[24px] p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold">
                  {isRtl ? 'فيديو الديمو التنفيذي لـ Drevo (MP4)' : 'Drevo Executive Demo Video (MP4)'}
                </h2>
                <p className="text-xs text-white/70">
                  {isRtl
                    ? 'تقدر تشغله هنا مباشرة أو تنزله وتبعته على الواتساب لتشغيله أوفلاين على الآيفون.'
                    : 'Play directly here or download the MP4 file for offline iPhone / WhatsApp playback.'}
                </p>
              </div>
              <a
                href="/Drevo-Center-Demo.mp4"
                download="Drevo-Center-Demo.mp4"
                className="px-3.5 py-2 rounded-xl bg-[#0B8A4E] text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>{isRtl ? 'حفظ الفيديو' : 'Save MP4'}</span>
              </a>
            </div>
            <video
              src="/Drevo-Center-Demo.mp4"
              controls
              autoPlay
              playsInline
              className="w-full max-h-[65vh] rounded-2xl bg-black border border-white/10"
            />
          </div>
        ) : (
          <>
            {/* Slide Controls Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/5 border border-white/10 rounded-2xl px-4 py-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((p) => !p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isAutoPlaying
                      ? 'bg-[#FFB020] text-[#0A1230]'
                      : 'bg-[#0044FC] text-white'
                  }`}
                >
                  {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {isAutoPlaying
                      ? isRtl
                        ? 'إيقاف التشغيل التلقائي'
                        : 'Pause Auto-Demo'
                      : isRtl
                      ? 'تشغيل تلقائي كفيديو'
                      : 'Auto-Play Demo'}
                  </span>
                </button>
                <span className="text-xs font-mono text-white/75">
                  {slideIndex + 1} / {DEMO_SLIDES.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length)
                  }
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                  <span>{isRtl ? 'السابق' : 'Prev'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % DEMO_SLIDES.length)}
                  className="px-3 py-1.5 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>{isRtl ? 'التالي' : 'Next'}</span>
                  {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* 16:9 Slide Canvas */}
            <div className="rounded-[28px] bg-gradient-to-br from-[#0036C7] via-[#0A184C] to-[#0A1230] border border-white/15 p-5 sm:p-8 shadow-2xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Text Column */}
                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#FFB020] text-[11px] font-extrabold tracking-wide">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isRtl ? currentSlide.tagAr : currentSlide.tagEn}</span>
                    </span>

                    <h1 className="text-2xl sm:text-3xl font-black leading-tight text-white">
                      {isRtl ? currentSlide.titleAr : currentSlide.titleEn}
                    </h1>

                    <p className="text-sm sm:text-base text-[#DCE5FF] leading-relaxed">
                      {isRtl ? currentSlide.subtitleAr : currentSlide.subtitleEn}
                    </p>
                  </div>

                  <div className="space-y-2.5 bg-white/8 border border-white/12 rounded-2xl p-4">
                    {(isRtl ? currentSlide.bulletsAr : currentSlide.bulletsEn).map((b, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-sm leading-relaxed">
                        <span className="w-5 h-5 rounded-full bg-[#0B8A4E] text-white text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">
                          ✓
                        </span>
                        <span className="text-white/95 font-medium">{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual Mockup Column */}
                <div className="lg:col-span-5">{renderSlideVisual(currentSlide)}</div>
              </div>

              {/* Timeline Progress Bar */}
              <div className="mt-6 h-1.5 bg-white/12 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#FFB020] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Slide Thumbnails Strip */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {DEMO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setSlideIndex(idx);
                  }}
                  className={`px-3 py-2 rounded-xl border text-start shrink-0 transition-all cursor-pointer max-w-[190px] ${
                    idx === slideIndex
                      ? 'bg-[#0044FC] border-[#4D7CFF] text-white'
                      : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                  }`}
                >
                  <span className="text-[10px] font-mono opacity-80 block">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-bold block truncate">
                    {isRtl ? s.titleAr : s.titleEn}
                  </span>
                </button>
              ))}
            </div>

            {/* Presenter Speaker Notes */}
            <div className="bg-[#111B40] border border-[#FFB020]/30 rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-extrabold text-[#FFB020] flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>
                    {isRtl
                      ? 'نصيحة العرض (تقول إيه لمدير السنتر في الشريحة دي):'
                      : 'Presenter Speaker Note:'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowSpeakerNotes((v) => !v)}
                  className="text-[11px] font-bold text-white/70 hover:text-white cursor-pointer"
                >
                  {showSpeakerNotes ? (isRtl ? 'إخفاء' : 'Hide') : isRtl ? 'إظهار' : 'Show'}
                </button>
              </div>
              {showSpeakerNotes && (
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  {isRtl ? currentSlide.speakerNotesAr : currentSlide.speakerNotesEn}
                </p>
              )}
            </div>
          </>
        )}

        {/* Quick Live App Launchers for Live Demo */}
        <section className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-extrabold text-white">
              {isRtl ? 'عايز توريله النظام شغال لايف دلوقتي؟' : 'Want to jump into the live interactive system?'}
            </p>
            <p className="text-xs text-white/70">
              {isRtl
                ? 'تنقل بضغطة واحدة بين تطبيق المتدرب، بورتال السنتر، ولوحة المدرب.'
                : 'Switch live between the Student App, Center Portal, and Coach Dashboard.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => jumpToLivePortal('student')}
              className="px-3.5 py-2 rounded-xl bg-white text-[#0A1230] hover:bg-[#EBF0FF] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 text-[#0044FC]" />
              <span>{isRtl ? 'تطبيق الطالب لايف' : 'Live Student App'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => jumpToLivePortal('center')}
              className="px-3.5 py-2 rounded-xl bg-[#0044FC] hover:bg-[#0030B8] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>{isRtl ? 'لوحة السنتر لايف' : 'Live Center Portal'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => jumpToLivePortal('instructor')}
              className="px-3.5 py-2 rounded-xl bg-[#0B8A4E] hover:bg-[#08703E] text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              <span>{isRtl ? 'تطبيق المدرب لايف' : 'Live Coach App'}</span>
              <ArrowRight className={`w-3.5 h-3.5 ${isRtl ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
