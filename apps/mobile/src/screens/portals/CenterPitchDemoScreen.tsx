import React, { useEffect, useState } from 'react';
import {
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Lock,
  Pause,
  Play,
  Presentation,
  Smartphone,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react-native';
import { DREVO_ASSETS } from '../../assets/drevoAssets';
import { useApp } from '../../context/MobileAppContext';
import { useMobileNavigation } from '../../navigation/MobileNavigationContext';
import {
  DREVO_COLORS,
  DREVO_TYPE,
  rtlFlip,
  rtlRow,
  rtlText,
} from '../../theme/drevoTheme';
import { translate, type TextKey } from '../../helpers/translate';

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

interface DemoSlideTextKeys {
  tag: TextKey;
  title: TextKey;
  subtitle: TextKey;
  bullets: TextKey[];
  highlightLabel: TextKey;
  speakerNotes: TextKey;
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

const DEMO_SLIDE_TRANSLATIONS: Record<string, DemoSlideTextKeys> = {
  cover: {
    tag: 'common.demo_cover_tag',
    title: 'common.demo_cover_title',
    subtitle: 'common.demo_cover_subtitle',
    bullets: ['common.demo_cover_bullet_1', 'common.demo_cover_bullet_2', 'common.demo_cover_bullet_3'],
    highlightLabel: 'common.demo_cover_highlightLabel',
    speakerNotes: 'common.demo_cover_speakerNotes',
  },
  problem: {
    tag: 'common.demo_problem_tag',
    title: 'common.demo_problem_title',
    subtitle: 'common.demo_problem_subtitle',
    bullets: ['common.demo_problem_bullet_1', 'common.demo_problem_bullet_2', 'common.demo_problem_bullet_3'],
    highlightLabel: 'common.demo_problem_highlightLabel',
    speakerNotes: 'common.demo_problem_speakerNotes',
  },
  ecosystem: {
    tag: 'common.demo_ecosystem_tag',
    title: 'common.demo_ecosystem_title',
    subtitle: 'common.demo_ecosystem_subtitle',
    bullets: ['common.demo_ecosystem_bullet_1', 'common.demo_ecosystem_bullet_2', 'common.demo_ecosystem_bullet_3'],
    highlightLabel: 'common.demo_ecosystem_highlightLabel',
    speakerNotes: 'common.demo_ecosystem_speakerNotes',
  },
  student: {
    tag: 'common.demo_student_tag',
    title: 'common.demo_student_title',
    subtitle: 'common.demo_student_subtitle',
    bullets: ['common.demo_student_bullet_1', 'common.demo_student_bullet_2', 'common.demo_student_bullet_3'],
    highlightLabel: 'common.demo_student_highlightLabel',
    speakerNotes: 'common.demo_student_speakerNotes',
  },
  escrow: {
    tag: 'common.demo_escrow_tag',
    title: 'common.demo_escrow_title',
    subtitle: 'common.demo_escrow_subtitle',
    bullets: ['common.demo_escrow_bullet_1', 'common.demo_escrow_bullet_2', 'common.demo_escrow_bullet_3'],
    highlightLabel: 'common.demo_escrow_highlightLabel',
    speakerNotes: 'common.demo_escrow_speakerNotes',
  },
  center: {
    tag: 'common.demo_center_tag',
    title: 'common.demo_center_title',
    subtitle: 'common.demo_center_subtitle',
    bullets: ['common.demo_center_bullet_1', 'common.demo_center_bullet_2', 'common.demo_center_bullet_3'],
    highlightLabel: 'common.demo_center_highlightLabel',
    speakerNotes: 'common.demo_center_speakerNotes',
  },
  coach: {
    tag: 'common.demo_coach_tag',
    title: 'common.demo_coach_title',
    subtitle: 'common.demo_coach_subtitle',
    bullets: ['common.demo_coach_bullet_1', 'common.demo_coach_bullet_2', 'common.demo_coach_bullet_3'],
    highlightLabel: 'common.demo_coach_highlightLabel',
    speakerNotes: 'common.demo_coach_speakerNotes',
  },
  moroor: {
    tag: 'common.demo_moroor_tag',
    title: 'common.demo_moroor_title',
    subtitle: 'common.demo_moroor_subtitle',
    bullets: ['common.demo_moroor_bullet_1', 'common.demo_moroor_bullet_2', 'common.demo_moroor_bullet_3'],
    highlightLabel: 'common.demo_moroor_highlightLabel',
    speakerNotes: 'common.demo_moroor_speakerNotes',
  },
  roi: {
    tag: 'common.demo_roi_tag',
    title: 'common.demo_roi_title',
    subtitle: 'common.demo_roi_subtitle',
    bullets: ['common.demo_roi_bullet_1', 'common.demo_roi_bullet_2', 'common.demo_roi_bullet_3'],
    highlightLabel: 'common.demo_roi_highlightLabel',
    speakerNotes: 'common.demo_roi_speakerNotes',
  },
  launch: {
    tag: 'common.demo_launch_tag',
    title: 'common.demo_launch_title',
    subtitle: 'common.demo_launch_subtitle',
    bullets: ['common.demo_launch_bullet_1', 'common.demo_launch_bullet_2', 'common.demo_launch_bullet_3'],
    highlightLabel: 'common.demo_launch_highlightLabel',
    speakerNotes: 'common.demo_launch_speakerNotes',
  },
};

export const CenterPitchDemoScreen: React.FC<{ onExitDemo?: () => void }> = ({
  onExitDemo,
}) => {
  const { setRole, language, setLanguage, setAuthScreen } = useApp();
  const { setActiveTab } = useMobileNavigation();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [demoLang, setDemoLang] = useState<'ar' | 'en'>(language);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showNotes, setShowNotes] = useState(false);

  const isRtl = demoLang === 'ar';
  const currentSlide = DEMO_SLIDES[currentIndex];

  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [isPlaying]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % DEMO_SLIDES.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + DEMO_SLIDES.length) % DEMO_SLIDES.length);
  };

  const jumpToLivePortal = (target: 'student' | 'center' | 'instructor') => {
    setLanguage(demoLang);
    if (target === 'center') {
      setRole('center');
    } else if (target === 'instructor') {
      setRole('instructor');
      setAuthScreen(null);
    } else {
      setRole('student');
      setAuthScreen(null);
      setActiveTab('home');
    }
    onExitDemo?.();
  };

  const handleShareDeck = async () => {
    const text = translate('common.ui_drevo_egypt_driving_center_partnership_presentat');

    try {
      await Share.share({ message: text });
    } catch {
      // Ignore share cancellation
    }
  };

  const renderVisual = () => {
    if (currentSlide.visualType === 'cover') {
      return (
        <View style={styles.visualCardCover}>
          <Image
            source={DREVO_ASSETS.welcome}
            style={styles.visualImg}
            resizeMode="cover"
          />
          <View style={styles.coverOverlay}>
            <View style={[styles.coverBottomRow, rtlRow(isRtl)]}>
              <Image source={DREVO_ASSETS.logoWhite} style={styles.coverLogo} resizeMode="contain" />
              <View style={styles.coverBadge}>
                <Text style={styles.coverBadgeText}>
                  {translate('common.ui_official_pitch_deck')}
                </Text>
              </View>
            </View>
          </View>
        </View>
      );
    }

    if (currentSlide.visualType === 'moroor') {
      return (
        <View style={styles.visualCardCover}>
          <Image
            source={DREVO_ASSETS.posterMoroor}
            style={styles.visualImg}
            resizeMode="cover"
          />
          <View style={styles.coverOverlay}>
            <View style={styles.moroorTextWrap}>
              <Text style={styles.moroorTag}>
                {translate('common.ui_road_signs_exams')}
              </Text>
              <Text style={styles.moroorDesc}>
                {translate('common.ui_built_in_theory_sign_practice')}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    if (currentSlide.visualType === 'escrow') {
      return (
        <View style={styles.visualCardLight}>
          <View style={[styles.visualLightHeader, rtlRow(isRtl)]}>
            <Text style={styles.visualLightTitle}>
              {translate('common.ui_6h_2h_cancellation_policy')}
            </Text>
            <Lock size={16} color={DREVO_COLORS.cobalt} />
          </View>
          <View style={styles.escrowRules}>
            <View style={styles.escrowRuleGreen}>
              <Text style={styles.escrowRuleGreenText}>
                {translate('common.ui_6_hrs_free_reschedule_100_refund')}
              </Text>
            </View>
            <View style={styles.escrowRuleAmber}>
              <Text style={styles.escrowRuleAmberText}>
                {translate('common.ui_2_6_hrs_reschedule_locked_50_refund')}
              </Text>
            </View>
            <View style={styles.escrowRuleRed}>
              <Text style={styles.escrowRuleRedText}>
                {translate('common.ui_2_hrs_fully_locked_for_fleet_safety')}
              </Text>
            </View>
          </View>
          <View style={[styles.escrowWalletWrap, rtlRow(isRtl)]}>
            <Wallet size={14} color={DREVO_COLORS.cobalt} />
            <Text style={styles.escrowWalletText}>
              {translate('common.ui_instapay_protected_escrow')}
            </Text>
          </View>
        </View>
      );
    }

    if (currentSlide.visualType === 'center') {
      return (
        <View style={styles.visualCardLight}>
          <View style={[styles.visualLightHeader, rtlRow(isRtl)]}>
            <View style={[styles.centerHeadLeft, rtlRow(isRtl)]}>
              <View style={styles.centerIconWrap}>
                <Building2 size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.centerPortalTitle}>Center Portal</Text>
                <Text style={styles.centerPortalSub}>/center</Text>
              </View>
            </View>
            <View style={styles.liveTagPill}>
              <Text style={styles.liveTagText}>Live</Text>
            </View>
          </View>
          <View style={styles.centerRequestsMock}>
            <View style={[styles.mockRow, rtlRow(isRtl)]}>
              <Text style={styles.mockRowText}>
                {translate('common.ui_new_booking_nasr_city_10_hrs')}
              </Text>
              <Text style={styles.mockPrice}>3,450 EGP</Text>
            </View>
            <View style={[styles.mockRow, rtlRow(isRtl)]}>
              <Text style={styles.mockRowText}>
                {translate('common.ui_assigned_capt_mohamed')}
              </Text>
              <CheckCircle2 size={14} color={DREVO_COLORS.emeraldBright} />
            </View>
          </View>
          <TouchableOpacity accessibilityRole="button"
            onPress={() => jumpToLivePortal('center')}
            activeOpacity={0.82}
            style={styles.openCenterBtn}
          >
            <Text style={styles.openCenterBtnText}>
              {translate('common.ui_open_live_center_portal')}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }

    // Default Ecosystem / Feature Grid
    return (
      <View style={styles.visualCardTranslucent}>
        {[
          {
            icon: <Smartphone size={16} color="#FFFFFF" />,
            title: translate('common.ui_student_app'),
            sub: translate('common.ui_book_pay_learn_moroor'),
          },
          {
            icon: <Building2 size={16} color="#FFFFFF" />,
            title: translate('common.ui_center_portal'),
            sub: translate('common.ui_manage_requests_fleet'),
          },
          {
            icon: <UserCheck size={16} color="#FFFFFF" />,
            title: translate('common.ui_coach_app'),
            sub: translate('common.ui_gps_otp_check_ins'),
          },
        ].map((item, idx) => (
          <View key={idx} style={[styles.ecosystemRow, rtlRow(isRtl)]}>
            <View style={styles.ecosystemIcon}>{item.icon}</View>
            <View style={styles.ecosystemInfo}>
              <Text style={[styles.ecosystemTitle, rtlText(isRtl)]}>{item.title}</Text>
              <Text style={[styles.ecosystemSub, rtlText(isRtl)]}>{item.sub}</Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Controls Bar */}
      <View style={[styles.topBar, rtlRow(isRtl)]}>
        <View style={[styles.topBrandRow, rtlRow(isRtl)]}>
          <Presentation size={18} color={DREVO_COLORS.amber} />
          <Text style={styles.topBrandText}>Drevo Demo</Text>
          <View style={styles.slideCounterPill}>
            <Text style={styles.slideCounterText}>
              {currentIndex + 1} / {DEMO_SLIDES.length}
            </Text>
          </View>
        </View>

        <View style={[styles.topActionsRow, rtlRow(isRtl)]}>
          <TouchableOpacity accessibilityRole="button"
            onPress={() => setDemoLang(demoLang === 'ar' ? 'en' : 'ar')}
            style={styles.iconBtn}
          >
            <Globe size={16} color="#FFFFFF" />
            <Text style={styles.iconBtnText}>{demoLang === 'ar' ? 'EN' : 'عربي'}</Text>
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            onPress={() => setIsPlaying(!isPlaying)}
            style={styles.iconBtn}
          >
            {isPlaying ? (
              <Pause size={16} color="#FFFFFF" />
            ) : (
              <Play size={16} color="#FFFFFF" />
            )}
          </TouchableOpacity>

          <TouchableOpacity accessibilityRole="button"
            onPress={handleShareDeck}
            style={styles.iconBtn}
          >
            <Download size={16} color="#FFFFFF" />
          </TouchableOpacity>

          {onExitDemo && (
            <TouchableOpacity accessibilityRole="button" onPress={onExitDemo} style={styles.closeBtn}>
              <X size={18} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Slide Scroll */}
      <ScrollView
        style={styles.slideScroll}
        contentContainerStyle={styles.slideScrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.slideCard}>
          {/* Slide Tag & Metric Banner */}
          <View style={[styles.tagRow, rtlRow(isRtl)]}>
            <Text style={styles.slideTag}>
              {translate(DEMO_SLIDE_TRANSLATIONS[currentSlide.id].tag)}
            </Text>
            <View style={styles.metricPill}>
              <Text style={styles.metricNumber}>{currentSlide.highlightMetric}</Text>
              <Text style={styles.metricLabel}>
                {translate(DEMO_SLIDE_TRANSLATIONS[currentSlide.id].highlightLabel)}
              </Text>
            </View>
          </View>

          {/* Slide Title & Subtitle */}
          <Text style={[styles.slideTitle, rtlText(isRtl)]}>
            {translate(DEMO_SLIDE_TRANSLATIONS[currentSlide.id].title)}
          </Text>
          <Text style={[styles.slideSubtitle, rtlText(isRtl)]}>
            {translate(DEMO_SLIDE_TRANSLATIONS[currentSlide.id].subtitle)}
          </Text>

          {/* Slide Bullets */}
          <View style={styles.bulletsWrap}>
            {DEMO_SLIDE_TRANSLATIONS[currentSlide.id].bullets.map((bullet, idx) => (
              <View key={idx} style={[styles.bulletRow, rtlRow(isRtl)]}>
                <CheckCircle2
                  size={16}
                  color={DREVO_COLORS.amber}
                  style={styles.bulletCheck}
                />
                <Text style={[styles.bulletText, rtlText(isRtl)]}>{translate(bullet)}</Text>
              </View>
            ))}
          </View>

          {/* Dynamic Visual Box */}
          <View style={styles.visualContainer}>{renderVisual()}</View>

          {/* Speaker Notes Toggle */}
          <TouchableOpacity accessibilityRole="button"
            onPress={() => setShowNotes(!showNotes)}
            activeOpacity={0.8}
            style={[styles.notesToggle, rtlRow(isRtl)]}
          >
            <Text style={styles.notesToggleText}>
              {showNotes
                ? translate('common.ui_hide_speaker_guidance')
                : translate('common.ui_show_speaker_guidance')}
            </Text>
          </TouchableOpacity>

          {showNotes && (
            <View style={styles.notesBox}>
              <Text style={[styles.notesText, rtlText(isRtl)]}>
                💡 {translate(DEMO_SLIDE_TRANSLATIONS[currentSlide.id].speakerNotes)}
              </Text>
            </View>
          )}

          {/* Live Portal Jumps */}
          <View style={styles.jumpsSection}>
            <Text style={[styles.jumpsTitle, rtlText(isRtl)]}>
              {translate('common.ui_explore_live_apps')}
            </Text>
            <View style={[styles.jumpsButtonsRow, rtlRow(isRtl)]}>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => jumpToLivePortal('student')}
                style={styles.jumpBtn}
              >
                <Smartphone size={14} color="#FFFFFF" />
                <Text style={styles.jumpBtnText}>{translate('common.ui_student_app')}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => jumpToLivePortal('center')}
                style={[styles.jumpBtn, { backgroundColor: DREVO_COLORS.cobalt }]}
              >
                <Building2 size={14} color="#FFFFFF" />
                <Text style={styles.jumpBtnText}>{translate('common.ui_center_portal')}</Text>
              </TouchableOpacity>
              <TouchableOpacity accessibilityRole="button"
                onPress={() => jumpToLivePortal('instructor')}
                style={styles.jumpBtn}
              >
                <UserCheck size={14} color="#FFFFFF" />
                <Text style={styles.jumpBtnText}>{translate('common.ui_coach_app')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Bottom Sticky Slide Navigation Bar */}
      <View style={[styles.bottomNav, rtlRow(isRtl)]}>
        <TouchableOpacity accessibilityRole="button"
          onPress={handlePrev}
          style={styles.navBtn}
          accessibilityLabel="Previous slide"
        >
          <ChevronLeft size={22} color="#FFFFFF" style={rtlFlip(isRtl)} />
          <Text style={styles.navBtnText}>{translate('common.ui_prev')}</Text>
        </TouchableOpacity>

        {/* 10 Dots */}
        <View style={styles.dotsRow}>
          {DEMO_SLIDES.map((_, i) => (
            <TouchableOpacity accessibilityRole="button"
              key={i}
              onPress={() => setCurrentIndex(i)}
              style={[
                styles.dot,
                i === currentIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity accessibilityRole="button"
          onPress={handleNext}
          style={[styles.navBtn, styles.navBtnPrimary]}
          accessibilityLabel="Next slide"
        >
          <Text style={styles.navBtnTextWhite}>{translate('common.ui_next')}</Text>
          <ChevronRight size={22} color="#FFFFFF" style={rtlFlip(isRtl)} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1230',
  },
  topBar: {
    paddingTop: 48,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topBrandRow: {
    alignItems: 'center',
    gap: 8,
  },
  topBrandText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  slideCounterPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  slideCounterText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  topActionsRow: {
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  iconBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slideScroll: {
    flex: 1,
  },
  slideScrollContent: {
    padding: 16,
    paddingBottom: 90,
  },
  slideCard: {
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    gap: 14,
  },
  tagRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  slideTag: {
    fontSize: 10,
    fontWeight: '900',
    color: DREVO_COLORS.amber,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  metricPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 68, 252, 0.4)',
    borderWidth: 1,
    borderColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
  },
  metricNumber: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: DREVO_TYPE.mono.fontFamily,
  },
  metricLabel: {
    fontSize: 9,
    color: '#DCE4FF',
  },
  slideTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 26,
  },
  slideSubtitle: {
    fontSize: 13,
    color: '#DCE4FF',
    lineHeight: 18,
  },
  bulletsWrap: {
    gap: 8,
    paddingVertical: 4,
  },
  bulletRow: {
    alignItems: 'flex-start',
    gap: 8,
  },
  bulletCheck: {
    marginTop: 2,
  },
  bulletText: {
    flex: 1,
    fontSize: 12,
    color: '#FFFFFF',
    lineHeight: 18,
    fontWeight: '600',
  },
  visualContainer: {
    minHeight: 180,
    marginVertical: 4,
  },
  visualCardCover: {
    height: 180,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#0A1230',
  },
  visualImg: {
    width: '100%',
    height: '100%',
    opacity: 0.85,
  },
  coverOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(10, 18, 48, 0.55)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  coverBottomRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  coverLogo: {
    width: 80,
    height: 24,
  },
  coverBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: DREVO_COLORS.cobalt,
  },
  coverBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  moroorTextWrap: {
    gap: 2,
  },
  moroorTag: {
    fontSize: 11,
    fontWeight: '800',
    color: DREVO_COLORS.amber,
  },
  moroorDesc: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  visualCardLight: {
    padding: 14,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    gap: 10,
  },
  visualLightHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  visualLightTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.cobalt,
  },
  escrowRules: {
    gap: 6,
  },
  escrowRuleGreen: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
  },
  escrowRuleGreenText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.emeraldBright,
  },
  escrowRuleAmber: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.amberSoft,
  },
  escrowRuleAmberText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.amberTextDeep,
  },
  escrowRuleRed: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.crimsonSoft,
  },
  escrowRuleRedText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.crimson,
  },
  escrowWalletWrap: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  escrowWalletText: {
    fontSize: 10,
    fontWeight: '700',
    color: DREVO_COLORS.cobalt,
  },
  centerHeadLeft: {
    alignItems: 'center',
    gap: 8,
  },
  centerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPortalTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: DREVO_COLORS.ink,
  },
  centerPortalSub: {
    fontSize: 10,
    color: DREVO_COLORS.inkMuted,
  },
  liveTagPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.emeraldSoftAlt,
  },
  liveTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: DREVO_COLORS.emeraldBright,
  },
  centerRequestsMock: {
    gap: 6,
  },
  mockRow: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: DREVO_COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mockRowText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.ink,
  },
  mockPrice: {
    fontSize: 11,
    fontWeight: '900',
    color: DREVO_COLORS.cobalt,
  },
  openCenterBtn: {
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: DREVO_COLORS.cobalt,
    alignItems: 'center',
  },
  openCenterBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  visualCardTranslucent: {
    padding: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.08)',
    gap: 8,
  },
  ecosystemRow: {
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  ecosystemIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ecosystemInfo: {
    flex: 1,
    gap: 2,
  },
  ecosystemTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  ecosystemSub: {
    fontSize: 10,
    color: '#DCE4FF',
  },
  notesToggle: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  notesToggleText: {
    fontSize: 11,
    fontWeight: '700',
    color: DREVO_COLORS.amber,
  },
  notesBox: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 181, 71, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255, 181, 71, 0.3)',
  },
  notesText: {
    fontSize: 11,
    color: '#FFDFA8',
    lineHeight: 16,
  },
  jumpsSection: {
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  jumpsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#DCE4FF',
  },
  jumpsButtonsRow: {
    gap: 6,
  },
  jumpBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  jumpBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(10, 18, 48, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  navBtnPrimary: {
    backgroundColor: DREVO_COLORS.cobalt,
  },
  navBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  navBtnTextWhite: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 16,
    backgroundColor: DREVO_COLORS.amber,
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
});
