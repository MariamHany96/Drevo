export type TheoryCategoryId =
  | 'car_types'
  | 'common_faults'
  | 'mechanical'
  | 'electrical'
  | 'engine_cooling'
  | 'safety_brakes'
  | 'traffic_signs';

export type TheorySceneId =
  | 'car_types_compare'
  | 'faults_diagnostics'
  | 'parking_maneuvers'
  | 'engine_bay'
  | 'electrical_circuit'
  | 'cooling_system'
  | 'braking_tires'
  | 'dashboard_lights'
  | 'traffic_priority';

export interface TheoryPartInfo {
  id: string;
  nameEn: string;
  nameAr: string;
  roleEn: string;
  roleAr: string;
  inspectionTipEn: string;
  inspectionTipAr: string;
  failureSymptomEn: string;
  failureSymptomAr: string;
}

export interface TheoryVideoChapter {
  id: string;
  startSec: number;
  endSec: number;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  highlightPartId?: string;
}

export interface TheoryQuizQuestion {
  id: string;
  signCode?: string;
  questionEn: string;
  questionAr: string;
  options: Array<{ id: string; en: string; ar: string }>;
  correctOptionId: string;
  explanationEn: string;
  explanationAr: string;
}

export interface TheoreticalLesson {
  id: string;
  category: TheoryCategoryId;
  sceneId: TheorySceneId;
  posterKey?: 'engine' | 'faults' | 'brakes' | 'moroor';
  posterUrl?: string;
  videoUrl?: string;
  videoUrlAr?: string;
  youtubeChannel?: string;
  isReelShort?: boolean;
  durationSec: number;
  durationLabel: string;
  levelEn: string;
  levelAr: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  keyTakeawayEn: string;
  keyTakeawayAr: string;
  parts: TheoryPartInfo[];
  chapters: TheoryVideoChapter[];
  quiz: TheoryQuizQuestion[];
}

export const THEORY_CATEGORIES: Array<{
  id: 'all' | TheoryCategoryId;
  labelEn: string;
  labelAr: string;
}> = [
  { id: 'all', labelEn: 'All Lessons', labelAr: 'كل الدروس' },
  { id: 'car_types', labelEn: 'Car Types & Controls', labelAr: 'أنواع السيارات' },
  { id: 'common_faults', labelEn: 'Common Faults (Reels)', labelAr: 'الأعطال الشائعة (ريلز)' },
  { id: 'mechanical', labelEn: 'Mechanical', labelAr: 'الميكانيكا' },
  { id: 'electrical', labelEn: 'Electrical', labelAr: 'الكهرباء' },
  { id: 'engine_cooling', labelEn: 'Engine & Cooling', labelAr: 'المحرك والتبريد' },
  { id: 'safety_brakes', labelEn: 'Brakes & Parking', labelAr: 'الفرامل والركن' },
  { id: 'traffic_signs', labelEn: 'Traffic & Signs', labelAr: 'المرور والإشارات' },
];

export const THEORETICAL_LESSONS: TheoreticalLesson[] = [
  {
    id: 'lesson-mech-hood',
    category: 'mechanical',
    sceneId: 'engine_bay',
    posterKey: 'engine',
    posterUrl: 'https://img.youtube.com/vi/0zC-CLcdkN4/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=0zC-CLcdkN4',
    videoUrlAr: 'https://www.youtube.com/watch?v=0kETVAJqlKE',
    youtubeChannel: 'YouTube · Under-Hood Inspection',
    durationSec: 48,
    durationLabel: '0:48',
    levelEn: 'Foundation · Lesson 1',
    levelAr: 'الأساسيات · الدرس ١',
    titleEn: 'Under the Hood: Core Mechanical Parts',
    titleAr: 'تحت الكبوت: أجزاء الميكانيكا الأساسية',
    summaryEn:
      'Interactive walkthrough of engine pistons, oil dipstick checks, serpentine belt drive, air intake filter, and vital under-hood reservoirs before every drive.',
    summaryAr:
      'شرح عملي وتفاعلي لغرفة المحرك: حركة البساتم، قياس زيت المحرك، سير المجموعة، فلتر الهواء، وقرب السوائل الأساسية قبل الانطلاق.',
    keyTakeawayEn:
      'Always check engine oil on level ground while the engine is cool, keeping levels between MIN and MAX.',
    keyTakeawayAr:
      'افحص مقاس زيت المحرك والسيارة على أرض مستوية وهي باردة للتأكد أن المستوى بين علامتي الحد الأدنى والأقصى.',
    parts: [
      {
        id: 'engine_block',
        nameEn: 'Engine Block & Pistons',
        nameAr: 'كتلة المحرك والبساتم',
        roleEn:
          'Converts fuel combustion into rotational torque transferred through the crankshaft to the gearbox and wheels.',
        roleAr:
          'يحوّل احتراق الوقود داخل الأسطوانات إلى حركة دورانية تنتقل عبر عمود الكرنك إلى الفتيس ثم العجلات.',
        inspectionTipEn:
          'Listen for steady idle rhythm without knocking sounds or visible oil leaks around the cylinder cover.',
        inspectionTipAr:
          'استمع لصوت سلانسيه منتظم بدون طقطقة أو ترشيح زيت حول غطاء التاكيهات.',
        failureSymptomEn:
          'Rough shaking at idle, loss of acceleration power, or blue/white exhaust smoke.',
        failureSymptomAr:
          'رعشة واضحة أثناء التوقف، ضعف السحب، أو خروج دخان أزرق أو أبيض من الشكمان.',
      },
      {
        id: 'oil_dipstick',
        nameEn: 'Oil Dipstick & Filler Cap',
        nameAr: 'مقاس الزيت وغطاء التزويد',
        roleEn:
          'Lubricates moving pistons and bearings to prevent metal-on-metal friction and carry away internal heat.',
        roleAr:
          'يزيّت الأجزاء المعدنية المتحركة لمنع التآكل والاحتكاك ويساعد في تبديد حرارة المحرك الداخلية.',
        inspectionTipEn:
          'Pull dipstick, wipe clean with cloth, re-insert fully, and inspect oil film between MIN and MAX notches.',
        inspectionTipAr:
          'اسحب المقاس وامسحه بقماشة، ثم أعده بالكامل واسحبه مجدداً للتأكد أن الزيت بين الحد الأدنى والأقصى ولونه ذهبي/عسلي.',
        failureSymptomEn:
          'Red oil-can lamp on dashboard, loud metallic ticking, or burnt dark sludge on stick.',
        failureSymptomAr:
          'إضاءة لمبة الزيت الحمراء بالتابلوه، صوت تكتكة معدنية، أو زيت أسود متفحم.',
      },
      {
        id: 'serpentine_belt',
        nameEn: 'Serpentine Drive Belt',
        nameAr: 'سير المجموعة',
        roleEn:
          'Drives the alternator, AC compressor, and water/power-steering pulleys simultaneously from crankshaft rotation.',
        roleAr:
          'ينقل الحركة من المحرك لتشغيل الدينامو، كمبريسور التكييف، وطرمبة المياه والباور.',
        inspectionTipEn:
          'Inspect belt ribs visually for cracks, fraying edges, or glazed shiny rubber.',
        inspectionTipAr:
          'افحص السير بالعين للتأكد من عدم وجود تشققات أو تآكل في الأطراف أو ارتخاء زائد.',
        failureSymptomEn:
          'Sharp squealing noise on cold morning start or sudden loss of battery charging and power steering.',
        failureSymptomAr:
          'صوت صفير حاد عند تدوير المحرك صباحاً أو توقف مفاجئ لشحن البطارية وثقل في الدريكسيون.',
      },
      {
        id: 'air_filter',
        nameEn: 'Air Filter Box & Reservoirs',
        nameAr: 'فلتر الهواء وقرب السوائل',
        roleEn:
          'Blocks Cairo dust and grit from entering cylinders while windshield washer and brake reservoirs keep visibility & stopping safe.',
        roleAr:
          'يمنع الأتربة من دخول غرفة الاحتراق، بينما تضمن قرب المياه والباكم وضوح الرؤية وكفاءة الفرامل.',
        inspectionTipEn:
          'Tap out dust or replace air filter every 10,000 km; check brake fluid reservoir translucency monthly.',
        inspectionTipAr:
          'نظّف أو غيّر فلتر الهواء كل ١٠,٠٠٠ كم وتابع مستوى سائل الفرامل ومياه المساحات بانتظام.',
        failureSymptomEn:
          'Higher fuel consumption and sluggish pickup when filter is clogged with dust.',
        failureSymptomAr:
          'زيادة استهلاك البنزين وضعف استجابة دواسة الوقود عند انسداد الفلتر بالأتربة.',
      },
    ],
    chapters: [
      {
        id: 'ch-mech-1',
        startSec: 0,
        endSec: 12,
        titleEn: 'Engine Block & 4-Stroke Rhythm',
        titleAr: 'كتلة المحرك ودورة الاحتراق',
        captionEn:
          'Inside the engine block, synchronized pistons compress air and fuel to turn the crankshaft smoothly.',
        captionAr:
          'داخل كتلة المحرك، تتحرك البساتم بتوقيت دقيق لضغط الهواء والوقود وتوليد عزم الدوران للسيارة.',
        highlightPartId: 'engine_block',
      },
      {
        id: 'ch-mech-2',
        startSec: 12,
        endSec: 24,
        titleEn: 'Checking the Oil Dipstick',
        titleAr: 'طريقة فحص مقاس الزيت الصحيحة',
        captionEn:
          'Pull, wipe clean, dip back in, and verify oil sits cleanly between the MIN and MAX markers.',
        captionAr:
          'اسحب المقاس وامسحه أولاً ثم أعده بالكامل واقرأ المستوى للتأكد أن الزيت بين علامتي الحد الأدنى والأقصى.',
        highlightPartId: 'oil_dipstick',
      },
      {
        id: 'ch-mech-3',
        startSec: 24,
        endSec: 36,
        titleEn: 'Serpentine Belt & Pulleys',
        titleAr: 'سير المجموعة والبكرات',
        captionEn:
          'The serpentine belt links engine power directly to your alternator and AC compressor.',
        captionAr:
          'يربط سير المجموعة حركة المحرك مباشرة بالدينامو والتكييف وطرمبة التبريد.',
        highlightPartId: 'serpentine_belt',
      },
      {
        id: 'ch-mech-4',
        startSec: 36,
        endSec: 48,
        titleEn: 'Air Filter & Fluid Reservoirs',
        titleAr: 'فلتر الهواء وقرب السوائل',
        captionEn:
          'Clean intake air saves fuel while full washer & brake reservoirs prevent sudden emergencies.',
        captionAr:
          'فلتر الهواء النظيف يوفر البنزين، وفحص القرب يضمن سلامة المساحات والفرامل.',
        highlightPartId: 'air_filter',
      },
    ],
    quiz: [
      {
        id: 'q-mech-1',
        questionEn: 'When is the most accurate time to check your engine oil dipstick?',
        questionAr: 'ما هو التوقيت الأصح لفحص مقاس زيت المحرك؟',
        options: [
          { id: 'a', en: 'On level ground after the engine cools down', ar: 'على أرض مستوية بعد أن يبرد المحرك' },
          { id: 'b', en: 'While parked on a steep bridge ramp', ar: 'أثناء الوقوف على مطلع كوبري مائل' },
          { id: 'c', en: 'While the engine is revving at 3,000 RPM', ar: 'أثناء تشغيل المحرك على سرعة عالية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Oil settles in the sump on level ground when cool, giving an accurate reading.',
        explanationAr: 'استقرار الزيت في الكارتيرة على أرض مستوية يعطي قراءة دقيقة لمستوى الزيت الفعلي.',
      },
      {
        id: 'q-mech-2',
        questionEn: 'What does a sharp squealing sound under the hood during startup usually point to?',
        questionAr: 'على ماذا يدل صوت الصفير الحاد أسفل الكبوت عند تشغيل السيارة؟',
        options: [
          { id: 'a', en: 'Loose or worn serpentine belt', ar: 'تآكل أو ارتخاء سير المجموعة' },
          { id: 'b', en: 'Low windshield washer water', ar: 'نقص مياه المساحات' },
          { id: 'c', en: 'High tire air pressure', ar: 'زيادة هواء الإطارات' },
        ],
        correctOptionId: 'a',
        explanationEn: 'A slipping serpentine belt screeches over pulleys on startup and should be inspected promptly.',
        explanationAr: 'انزلاق سير المجموعة فوق البكرات يسبب صوت صفير واضح ويستلزم الفحص فوراً.',
      },
    ],
  },
  {
    id: 'lesson-elec-circuit',
    category: 'electrical',
    sceneId: 'electrical_circuit',
    posterKey: 'faults',
    posterUrl: 'https://img.youtube.com/vi/4CUS-s_dLdQ/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=4CUS-s_dLdQ',
    videoUrlAr: 'https://www.youtube.com/shorts/O-9Zm5KKJZE',
    youtubeChannel: 'YouTube · Electrical & Battery',
    durationSec: 52,
    durationLabel: '0:52',
    levelEn: 'Electrical · Lesson 2',
    levelAr: 'الكهرباء · الدرس ٢',
    titleEn: 'Car Electrical System: Battery, Starter & Alternator',
    titleAr: 'دائرة كهرباء السيارة: البطارية والمارش والدينامو',
    summaryEn:
      'See how 12V battery power wakes the dashboard, cranks the starter motor, and how the alternator recharges the battery at 14.2V through the fuse box.',
    summaryAr:
      'شاهد تدفق التيار الكهربائي ١٢ فولت من البطارية لتشغيل الكونتاكت والمارش، وكيف يقوم الدينامو بإعادة شحن البطارية بجهد ١٤.٢ فولت عبر علبة الفيوزات.',
    keyTakeawayEn:
      'Battery starts the car (12.6V), and the Alternator powers electronics and recharges it while driving (13.8–14.4V).',
    keyTakeawayAr:
      'البطارية مسؤولة عن بدء التشغيل (١٢.٦ فولت)، والدينامو يشغّل كل الكهرباء ويشحن البطارية أثناء السير (١٣.٨ - ١٤.٤ فولت).',
    parts: [
      {
        id: 'battery_12v',
        nameEn: '12V Automotive Battery',
        nameAr: 'بطارية السيارة ١٢ فولت',
        roleEn:
          'Stores chemical energy to supply high cranking amps to the starter motor and stabilize electronics.',
        roleAr:
          'تخزن الطاقة الكهربائية لإمداد المارش بتيار قوي لتدوير المحرك وتثبيت فولت الحساسات.',
        inspectionTipEn:
          'Keep positive (+) red and negative (-) black terminals tight and free of white/green corrosion powder.',
        inspectionTipAr:
          'تأكد من ربط أقطاب البطارية (+) الأحمر و(-) الأسود بإحكام ونظافتها من التكلسات الخضراء أو البيضاء.',
        failureSymptomEn:
          'Rapid clicking when turning the key, dim headlights, or inability to crank the engine.',
        failureSymptomAr:
          'صوت تكتكة سريعة عند تدوير المفتاح، ضعف الإضاءة، أو عدم دوران المارش.',
      },
      {
        id: 'starter_motor',
        nameEn: 'Starter Motor (Solenoid)',
        nameAr: 'المارش (موتور بدء الحركة)',
        roleEn:
          'Draws strong burst current from the battery only during cranking to spin the engine flywheel.',
        roleAr:
          'يسحب تياراً قوياً من البطارية لثوانٍ معدودة عند التشغيل لتدوير حدافة المحرك.',
        inspectionTipEn:
          'Never hold the key in CRANK position longer than 5 seconds; pause 15 seconds if engine fails to catch.',
        inspectionTipAr:
          'لا تثبّت المفتاح على وضع التشغيل أكثر من ٥ ثوانٍ متواصلة لتفادي سخونة واحتراق ملفات المارش.',
        failureSymptomEn:
          'Single dull "clunk" sound with healthy 12.6V battery or intermittent no-crank.',
        failureSymptomAr:
          'صوت طقة واحدة مكتومة رغم سلامة البطارية وشحنها الكامل.',
      },
      {
        id: 'alternator',
        nameEn: 'Alternator (Charging Generator)',
        nameAr: 'الدينامو (مولد الشحن)',
        roleEn:
          'Driven by the serpentine belt to generate ~14.2V DC, running headlights, AC blower, ECU, and recharging battery.',
        roleAr:
          'يدور مع سير المجموعة لإنتاج نحو ١٤.٢ فولت لتشغيل كل أنظمة السيارة وإعادة شحن البطارية باستمرار.',
        inspectionTipEn:
          'If the red battery warning lamp stays lit while driving, the alternator—not just the battery—has stopped charging.',
        inspectionTipAr:
          'إذا أضاءت لمبة البطارية الحمراء أثناء السير، فهذا يعني توقف الدينامو عن الشحن وليس تلف البطارية فقط.',
        failureSymptomEn:
          'Battery indicator light ON while driving, flickering cabin lights, and eventual engine stall.',
        failureSymptomAr:
          'بقاء لمبة البطارية مضاءة أثناء القيادة، تذبذب الإضاءة، ثم توقف السيارة عند نفاذ الشحن.',
      },
      {
        id: 'fuse_box',
        nameEn: 'Fuse & Relay Box',
        nameAr: 'علبة الفيوزات والكتاوت',
        roleEn:
          'Protects wiring harnesses and sensitive ECU modules by melting a calibrated strip during a short circuit.',
        roleAr:
          'تحمي الضفيرة الكهربائية والكمبيوتر من الحريق بفصل الدائرة تلقائياً عند زيادة الأحمال أو حدوث قفلة.',
        inspectionTipEn:
          'Check the lid diagram before replacing any blown fuse—always match the exact Amp color rating (e.g. 15A Blue, 20A Yellow).',
        inspectionTipAr:
          'راجع خريطة الغطاء واستبدل الفيوز المحترق بنفس قيمة الأمبير تماماً دون استخدام سلك أو أمبير أعلى.',
        failureSymptomEn:
          'A single isolated circuit stops working (radio, wipers, headlights, or 12V socket) while the car runs normally.',
        failureSymptomAr:
          'توقف جزء كهربائي محدد فقط (مثل المساحات أو الكاسيت أو الفوانيس) مع عمل المحرك بشكل طبيعي.',
      },
    ],
    chapters: [
      {
        id: 'ch-elec-1',
        startSec: 0,
        endSec: 13,
        titleEn: 'Stage 1: 12V Battery & ACC Wake-Up',
        titleAr: 'المرحلة ١: البطارية وتنشيط التابلوه',
        captionEn:
          'Turning the key to ACC sends 12.6V from the battery to the fuse box, waking dashboard gauges and fuel pump.',
        captionAr:
          'فتح الكونتاكت في وضع التنشيط يرسل ١٢.٦ فولت من البطارية لعلبة الفيوزات لتشغيل التابلوه وطرمبة البنزين.',
        highlightPartId: 'battery_12v',
      },
      {
        id: 'ch-elec-2',
        startSec: 13,
        endSec: 26,
        titleEn: 'Stage 2: Cranking the Starter Motor',
        titleAr: 'المرحلة ٢: سحب تيار المارش',
        captionEn:
          'Turning to CRANK delivers high amperage to the starter motor, spinning the engine flywheel until combustion catches.',
        captionAr:
          'إدارة المفتاح للتشغيل ترسل تياراً عالياً للمارش ليدير المحرك حتى يبدأ الاحتراق الذاتي.',
        highlightPartId: 'starter_motor',
      },
      {
        id: 'ch-elec-3',
        startSec: 26,
        endSec: 39,
        titleEn: 'Stage 3: Alternator Recharging Loop (14.2V)',
        titleAr: 'المرحلة ٣: شحن الدينامو أثناء السير',
        captionEn:
          'Once running, the belt spins the alternator to feed 14.2V back into the battery and headlights.',
        captionAr:
          'بمجرد دوران المحرك، يولّد الدينامو ١٤.٢ فولت ليغذي الأضواء والتكييف ويعيد شحن البطارية.',
        highlightPartId: 'alternator',
      },
      {
        id: 'ch-elec-4',
        startSec: 39,
        endSec: 52,
        titleEn: 'Stage 4: Fuse Box Circuit Protection',
        titleAr: 'المرحلة ٤: حماية علبة الفيوزات',
        captionEn:
          'Every circuit—lights, wipers, ECU—passes through color-coded fuses to prevent wiring damage.',
        captionAr:
          'كل دائرة تمر عبر فيوز محدد القيمة لحماية ضفيرة الكهرباء والكمبيوتر من القفلات.',
        highlightPartId: 'fuse_box',
      },
    ],
    quiz: [
      {
        id: 'q-elec-1',
        questionEn: 'If the red battery light turns ON while you are driving on the highway, what most likely failed?',
        questionAr: 'إذا أضاءت لمبة البطارية الحمراء أثناء سيرك على الطريق، فما السبب الأرجح؟',
        options: [
          { id: 'a', en: 'Alternator or serpentine belt charging failure', ar: 'توقف الدينامو أو انقطاع سير المجموعة عن الشحن' },
          { id: 'b', en: 'Windshield wiper fuse', ar: 'فيوز المساحات' },
          { id: 'c', en: 'Low radiator coolant level', ar: 'نقص مياه الردياتير' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Once the engine runs, the alternator must keep voltage ~14V; if charging stops, the red battery lamp warns you.',
        explanationAr: 'أثناء السير يتولى الدينامو الشحن؛ وإضاءة اللمبة تعني توقف الشحن وقرب فراغ البطارية.',
      },
      {
        id: 'q-elec-2',
        questionEn: 'What rule must you follow when replacing a blown 15A fuse in the fuse box?',
        questionAr: 'ما القاعدة الذهبية عند تغيير فيوز محترق بقيمة ١٥ أمبير؟',
        options: [
          { id: 'a', en: 'Replace strictly with another 15A fuse', ar: 'استبداله بفيوز ١٥ أمبير مطابق تماماً' },
          { id: 'b', en: 'Bridge it with copper wire or a 30A fuse', ar: 'وضع سلك نحاس أو فيوز ٣٠ أمبير' },
          { id: 'c', en: 'Pour water on the fuse box first', ar: 'تنظيف العلبة بالماء أولاً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Installing a higher-amp fuse or wire defeats safety protection and risks melting the car wiring harness.',
        explanationAr: 'استخدام أمبير أعلى أو سلك يلغي الحماية وقد يؤدي لاحتراق ضفيرة السيارة بالكامل.',
      },
    ],
  },
  {
    id: 'lesson-cool-system',
    category: 'engine_cooling',
    sceneId: 'cooling_system',
    posterKey: 'brakes',
    posterUrl: 'https://img.youtube.com/vi/Obctu_NABQI/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=Obctu_NABQI',
    videoUrlAr: 'https://www.youtube.com/watch?v=Y4Bp21FidQc',
    youtubeChannel: 'YouTube · Engine Cooling',
    durationSec: 44,
    durationLabel: '0:44',
    levelEn: 'Thermal Care · Lesson 3',
    levelAr: 'التبريد والحرارة · الدرس ٣',
    titleEn: 'Cooling System & Preventing Overheating in Traffic',
    titleAr: 'دائرة التبريد ومنع سخونة المحرك في الزحام',
    summaryEn:
      'Understand how coolant flows through the engine, thermostat, radiator fins, and electric fan—plus safe emergency steps if the temperature gauge spikes.',
    summaryAr:
      'افهم كيف تدور مياه التبريد بين المحرك والثرموستات والردياتير والمروحة، وكيف تتصرف بأمان لو ارتفع مؤشر الحرارة في زحام القاهرة.',
    keyTakeawayEn:
      'NEVER twist open a hot radiator cap—steam pressure can scald you. Let the engine cool 20–30 minutes first.',
    keyTakeawayAr:
      'ممنوع تماماً فتح غطاء الردياتير والمحرك ساخن لتفادي اندفاع البخار المغلي؛ انتظر ٢٠-٣٠ دقيقة حتى يبرد تماماً.',
    parts: [
      {
        id: 'radiator',
        nameEn: 'Radiator & Cooling Fins',
        nameAr: 'الردياتير وشبكة التبريد',
        roleEn:
          'Dissipates intense heat absorbed from the engine cylinders into passing outside airflow.',
        roleAr:
          'يبدد الحرارة المرتفعة القادمة من المحرك عبر أنابيب رفيعة معرضة لتيار الهواء.',
        inspectionTipEn:
          'Use dedicated colored anti-rust coolant (Green/Red/Blue), never untreated tap water which causes rust clogging.',
        inspectionTipAr:
          'استخدم مياه تبريد مخصصة مضادة للصدأ بدلاً من مياه الحنفية التي تسبب أملاحاً وانسداداً في الردياتير.',
        failureSymptomEn:
          'Rising temperature gauge in slow Cairo traffic or coolant puddles under the front bumper.',
        failureSymptomAr:
          'ارتفاع مؤشر الحرارة في الزحام أو ظهور تسريب مياه ملونة أسفل الإكصدام الأمامي.',
      },
      {
        id: 'cooling_fan',
        nameEn: 'Electric Radiator Fan',
        nameAr: 'مروحة التبريد الكهربائية',
        roleEn:
          'Pulls air across radiator fins whenever the car is stopped in traffic or AC pressure rises.',
        roleAr:
          'تسحب الهواء عبر الردياتير أثناء توقف السيارة في الإشارات أو عند تشغيل التكييف.',
        inspectionTipEn:
          'Check that the fan spins automatically when temperature reaches mid-gauge or when AC is switched ON.',
        inspectionTipAr:
          'تأكد من اشتغال المروحة تلقائياً عند المنتصف أو فور تشغيل التكييف.',
        failureSymptomEn:
          'Temperature stays normal on highway speeds (natural wind) but climbs rapidly at traffic lights.',
        failureSymptomAr:
          'ثبات الحرارة على السريع فقط وارتفاعها سريعاً بمجرد الوقوف في إشارة مرور.',
      },
      {
        id: 'thermostat',
        nameEn: 'Thermostat Valve & Water Pump',
        nameAr: 'الثرموستات وطرمبة المياه',
        roleEn:
          'Thermostat holds coolant inside the engine for fast warm-up, then opens at ~90°C so the water pump circulates heat.',
        roleAr:
          'يفتح الثرموستات عند نحو ٩٠ درجة لتضخ الطرمبة المياه الساخنة إلى الردياتير وتستقبل المياه المبردة.',
        inspectionTipEn:
          'Watch the temperature needle: it should settle steadily just below or at the center mark (90°C).',
        inspectionTipAr:
          'يجب أن يستقر مؤشر الحرارة في المنتصف تقريباً (٩٠ درجة مئوية) دون تذبذب مفاجئ.',
        failureSymptomEn:
          'Sudden needle spike while upper radiator hose stays cold (stuck thermostat).',
        failureSymptomAr:
          'ارتفاع مفاجئ في الحرارة مع برودة خرطوم الردياتير العلوي (تعلق الثرموستات).',
      },
      {
        id: 'overflow_tank',
        nameEn: 'Coolant Expansion Reservoir (Qerba)',
        nameAr: 'قربة مياه التبريد الاحتياطية',
        roleEn:
          'Safely checks coolant level visually without ever opening the pressurized metal radiator cap.',
        roleAr:
          'تسمح بمتابعة منسوب المياه بأمان بالعين المجردة دون الحاجة لفتح غطاء الردياتير.',
        inspectionTipEn:
          'Check weekly that fluid sits between LOW and FULL lines on the translucent tank when cold.',
        inspectionTipAr:
          'تأكد أسبوعياً وهي باردة من وجود سائل التبريد بين علامتي الحد الأدنى والأقصى على جانب القربة الشفافة.',
        failureSymptomEn:
          'Dry empty expansion tank or brownish rust buildup inside.',
        failureSymptomAr:
          'فراغ القربة تماماً أو تغير لون السائل إلى بني صدئ.',
      },
    ],
    chapters: [
      {
        id: 'ch-cool-1',
        startSec: 0,
        endSec: 15,
        titleEn: 'Hot Coolant Leaving Engine',
        titleAr: 'خروج المياه الساخنة من المحرك',
        captionEn:
          'As engine heat reaches 90°C, the thermostat opens and pumps hot coolant out to the top of the radiator.',
        captionAr:
          'عند وصول المحرك لحرارة التشغيل، يفتح الثرموستات ليسمح بضخ المياه الساخنة إلى أعلى الردياتير.',
        highlightPartId: 'thermostat',
      },
      {
        id: 'ch-cool-2',
        startSec: 15,
        endSec: 30,
        titleEn: 'Radiator & Fan Heat Drop',
        titleAr: 'التبريد عبر الردياتير والمروحة',
        captionEn:
          'Air pulled by the electric fan cools the liquid down the radiator fins before it returns to protect the pistons.',
        captionAr:
          'تسحب المروحة الهواء عبر شبكة الردياتير لتبريد السائل قبل عودته لحماية المحرك.',
        highlightPartId: 'cooling_fan',
      },
      {
        id: 'ch-cool-3',
        startSec: 30,
        endSec: 44,
        titleEn: 'Checking the Qerba Safely',
        titleAr: 'فحص القربة وتصرف الطوارئ',
        captionEn:
          'Inspect levels at the translucent tank. If overheating occurs: pull over safely, turn OFF AC, wait until cool.',
        captionAr:
          'راقب القربة الشفافة. وإذا ارتفعت الحرارة: قف جانباً بأمان، أغلق التكييف، ولا تفتح الغطاء أبداً وهي ساخنة.',
        highlightPartId: 'overflow_tank',
      },
    ],
    quiz: [
      {
        id: 'q-cool-1',
        questionEn: 'What should you NEVER do immediately when steam or overheating happens under the hood?',
        questionAr: 'ما الإجراء الخطر الذي يجب تجنبه فوراً عند ارتفاع حرارة السيارة وخروج بخار؟',
        options: [
          { id: 'a', en: 'Open the hot pressurized radiator cap', ar: 'فتح غطاء الردياتير أو القربة فوراً وهي ساخنة' },
          { id: 'b', en: 'Pull over safely and turn on hazard lights', ar: 'الوقوف بأمان وتشغيل الانتظار' },
          { id: 'c', en: 'Switch off the AC compressor', ar: 'إغلاق التكييف لتخفيف الحمل على المحرك' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Pressurized boiling coolant erupts violently if opened hot. Wait 20–30 minutes for pressure to drop.',
        explanationAr: 'الضغط الحراري قد يقذف المياه المغلية للوجه؛ يجب الانتظار حتى تبرد السيارة تماماً.',
      },
    ],
  },
  {
    id: 'lesson-brake-abs',
    category: 'safety_brakes',
    sceneId: 'braking_tires',
    posterKey: 'brakes',
    posterUrl: 'https://img.youtube.com/vi/vuPG0pSbLsk/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=vuPG0pSbLsk',
    videoUrlAr: 'https://www.youtube.com/watch?v=5ATy4_WB8Fs',
    youtubeChannel: 'YouTube · Braking & ABS',
    isReelShort: true,
    durationSec: 46,
    durationLabel: '0:46',
    levelEn: 'Active Safety · Lesson 4',
    levelAr: 'أنظمة الأمان · الدرس ٤',
    titleEn: 'Hydraulic Brakes, ABS & Tire Safety Inspection',
    titleAr: 'الفرامل الهيدروليكية، نظام مانع الانغلاق وفحص الإطارات',
    summaryEn:
      'Test live ABS modulation versus regular braking, understand master cylinder & brake booster mechanics, and read tire tread & PSI safety margins.',
    summaryAr:
      'اختبر تفاعلياً عمل الباكم والماستر العمومي ونظام منع الانغلاق مقارنة بالفرامل العادية، وتعلّم فحص نقشة الكاوتش وضغط الهواء الصحيح.',
    keyTakeawayEn:
      'When ABS pulses rapidly under your foot during emergency braking, keep pressing firmly and steer around danger—do NOT pump the pedal.',
    keyTakeawayAr:
      'عند الشعور باهتزاز نبضي في دواسة الفرامل أثناء الكبح المفاجئ، فهذا هو نظام مانع الانغلاق يعمل؛ استمر بالضغط بثبات مع التوجيه.',
    parts: [
      {
        id: 'brake_booster',
        nameEn: 'Master Cylinder & Vacuum Booster',
        nameAr: 'الماستر العمومي والباكم',
        roleEn:
          'Multiplies your foot pressure and converts pedal push into pressurized hydraulic brake fluid sent equally to all 4 wheels.',
        roleAr:
          'يضاعف قوة ضغط القدم ويحوّلها لضغط هيدروليكي متوازن عبر زيت الباكم إلى العجلات الأربع.',
        inspectionTipEn:
          'Ensure pedal feels firm (not spongy) and brake fluid stays clear amber, flushed every 2 years.',
        inspectionTipAr:
          'تأكد أن الدواسة صلبة وغير إسفنجية وأن زيت الباكم نقي ويُغيّر كل عامين لمنع امتصاص الرطوبة.',
        failureSymptomEn:
          'Spongy sinking brake pedal or hard rock-stiff pedal requiring heavy force (vacuum booster leak).',
        failureSymptomAr:
          'هبوط الدواسة للأسفل أو تحجرها تماماً (تلف باكم الفرامل أو وجود هواء بالدائرة).',
      },
      {
        id: 'disc_caliper',
        nameEn: 'Brake Disc Rotor, Caliper & ABS',
        nameAr: 'الطنابير والتيل وحساس مانع الانغلاق',
        roleEn:
          'Caliper squeezes brake pads onto spinning rotors; ABS pulses up to 15 times/sec so tires keep gripping & steering instead of skidding.',
        roleAr:
          'يضغط التيل على الطنابير لإيقاف العجلة، بينما يمنع نظام مانع الانغلاق قفل العجل كي لا تنزلق السيارة وتظل قابلة للتوجيه.',
        inspectionTipEn:
          'Inspect pad thickness through alloy spokes and listen for metal wear indicators (high screeching when braking).',
        inspectionTipAr:
          'راقب سُمك التيل ولا تهمل صوت الصرير المعدني أثناء الفرملة قبل أن يتآكل سطح الطنابير.',
        failureSymptomEn:
          'Steering wheel vibration when braking at highway speed (warped rotors) or ABS dash warning light.',
        failureSymptomAr:
          'رعشة في الدريكسيون عند الفرملة على سرعة أو إضاءة لمبة مانع الانغلاق بالتابلوه.',
      },
      {
        id: 'tire_tread',
        nameEn: 'Tire Tread Depth & Air Pressure',
        nameAr: 'نقشة الإطارات وضغط الهواء',
        roleEn:
          'Your only 4 palm-sized contact patches with asphalt; grooves evacuate water and provide lateral grip.',
        roleAr:
          'نقاط التلامس الوحيدة مع الأسفلت؛ القنوات العميقة تصرف المياه وتوفر الثبات عند الفرملة والمنعطفات.',
        inspectionTipEn:
          'Check tire pressure cold (typically 30–34 PSI listed on driver door sticker) including the spare tire.',
        inspectionTipAr:
          'اضبط ضغط الإطارات وهي باردة حسب الملصق الموجود بقائم باب السائق (غالباً ٣٠-٣٤ وحدة ضغط) ولا تنسَ الاستبن.',
        failureSymptomEn:
          'Sidewall bulges from potholes, bald tread below 1.6mm wear bars, or pulling to one side.',
        failureSymptomAr:
          'انتفاخات جانبية (بيضة) من المطبات، مسح النقشة، أو حدفة للسيارة نحو أحد الجانبين.',
      },
    ],
    chapters: [
      {
        id: 'ch-brk-1',
        startSec: 0,
        endSec: 15,
        titleEn: 'Vacuum Booster & Hydraulic Pressure',
        titleAr: 'مضاعفة الضغط في الباكم والماستر',
        captionEn:
          'Pressing the pedal multiplies force through the booster and sends fluid pressure down steel brake lines.',
        captionAr:
          'الضغط على الدواسة يتضاعف عبر الباكم ليصل زيت الفرامل بضغط متساوٍ للماسورات.',
        highlightPartId: 'brake_booster',
      },
      {
        id: 'ch-brk-2',
        startSec: 15,
        endSec: 32,
        titleEn: 'Caliper Clamp vs ABS Pulse',
        titleAr: 'الفرملة العادية مقارنة بمانع الانغلاق',
        captionEn:
          'ABS rapidly pulses caliper pressure when a wheel starts locking, keeping your steering active to avoid obstacles.',
        captionAr:
          'ينبض نظام مانع الانغلاق سريعاً لمنع زحف العجلات والحفاظ على قدرتك على لف الدريكسيون وتفادي الخطر.',
        highlightPartId: 'disc_caliper',
      },
      {
        id: 'ch-brk-3',
        startSec: 32,
        endSec: 46,
        titleEn: 'Tire Tread & Cold PSI Check',
        titleAr: 'فحص نقشة الإطار وضغط الهواء',
        captionEn:
          'Inspect sidewalls for bulges and check PSI cold using the driver door placard before highway trips.',
        captionAr:
          'افحص جوانب الإطار من الانتفاخات واضبط الهواء على البارد قبل طرق السفر السريعة.',
        highlightPartId: 'tire_tread',
      },
    ],
    quiz: [
      {
        id: 'q-brk-1',
        questionEn: 'When your brake pedal vibrates rapidly during an emergency stop on wet asphalt, what should you do?',
        questionAr: 'ماذا تفعل إذا شعرت باهتزاز ونبض سريع تحت قدمك على دواسة الفرامل في فرملة مفاجئة؟',
        options: [
          { id: 'a', en: 'Keep pressing firmly & steer—that is ABS working', ar: 'استمر في الضغط بثبات ووجّه السيارة لأن نظام مانع الانغلاق يعمل' },
          { id: 'b', en: 'Pull the handbrake at full speed', ar: 'ارفع فرامل اليد بأقصى سرعة' },
          { id: 'c', en: 'Take your foot completely off the brake', ar: 'ارفع قدمك تماماً عن الفرامل' },
        ],
        correctOptionId: 'a',
        explanationEn: 'That pulsing sensation is normal ABS modulation preventing wheel lockup so you retain steering control.',
        explanationAr: 'هذا النبض هو عمل نظام مانع الانغلاق الطبيعي لمنع انزلاق العجلات ومنحك القدرة على التوجيه.',
      },
    ],
  },
  {
    id: 'lesson-elec-lights',
    category: 'electrical',
    sceneId: 'dashboard_lights',
    posterKey: 'faults',
    posterUrl: 'https://img.youtube.com/vi/mVn8oeYZe48/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=mVn8oeYZe48',
    videoUrlAr: 'https://www.youtube.com/watch?v=k52oj98ESTo',
    youtubeChannel: 'YouTube · Dashboard Warning Lights',
    isReelShort: true,
    durationSec: 40,
    durationLabel: '0:40',
    levelEn: 'Diagnostics · Lesson 5',
    levelAr: 'أعطال التابلوه · الدرس ٥',
    titleEn: 'Dashboard Warning Lights: Red vs Amber Alerts',
    titleAr: 'لمبات أعطال التابلوه: متى تتوقف فوراً؟',
    summaryEn:
      'Decode critical RED stop-immediately icons (Oil Pressure, Engine Temp, Battery/Brakes) versus AMBER service-soon alerts (Check Engine, TPMS, ABS).',
    summaryAr:
      'تعلّم التفرقة السريعة بين اللمبات الحمراء الخطرة (زيت، حرارة، بطارية، فرامل) التي تتطلب التوقف فوراً، واللمبات الصفراء للفحص القريب.',
    keyTakeawayEn:
      'RED means STOP SAFELY NOW before major mechanical damage occurs. AMBER means drive cautiously and diagnose soon.',
    keyTakeawayAr:
      'اللون الأحمر يعني قف فوراً في أقرب مكان آمن لحماية المحرك؛ واللون الأصفر يعني تحذير يستدعي الفحص دون ذعر.',
    parts: [
      {
        id: 'oil_lamp',
        nameEn: 'Red Oil Pressure Lamp',
        nameAr: 'لمبة ضغط الزيت (أحمر)',
        roleEn:
          'Indicates critical loss of lubricating oil pressure inside the engine—driving even 2 minutes can seize the engine.',
        roleAr:
          'تنذر بهبوط حاد في ضغط الزيت؛ الاستمرار في السير لدقائق قليلة قد يؤدي لتلف المحرك بالكامل.',
        inspectionTipEn:
          'Pull over immediately, shut off ignition, wait 5 minutes, and check the engine oil dipstick.',
        inspectionTipAr:
          'توقف فوراً وأطفئ المحرك وانتظر ٥ دقائق ثم افحص مقاس الزيت ولا تتحرك قبل التأكد.',
        failureSymptomEn:
          'Stays illuminated after engine start or flickers on sharp corners when oil is dangerously low.',
        failureSymptomAr:
          'بقاء اللمبة مضاءة بعد التدوير أو وميضها في المنحنيات عند نقص الزيت الشديد.',
      },
      {
        id: 'temp_lamp',
        nameEn: 'Red Coolant Temperature Lamp',
        nameAr: 'لمبة حرارة المحرك (أحمر)',
        roleEn:
          'Warns that coolant temperature exceeded safe thresholds (>105°C) risking cylinder head gasket damage.',
        roleAr:
          'تحذر من ارتفاع حرارة المحرك فوق الحد الآمن بما قد يسبب تلف جوان وش السلندر.',
        inspectionTipEn:
          'Turn off AC, pull off the road safely, switch off engine, and NEVER open the hot radiator cap.',
        inspectionTipAr:
          'أطفئ التكييف وصفّ السيارة بأمان وأطفئ المحرك ولا تفتح غطاء القربة أو الردياتير وهي ساخنة.',
        failureSymptomEn:
          'Red thermometer light or needle entering the red zone above 90°C.',
        failureSymptomAr:
          'دخول إبرة الحرارة للمنطقة الحمراء أو إضاءة مؤشر المحرار الأحمر.',
      },
      {
        id: 'check_engine',
        nameEn: 'Amber Check Engine (OBD-II)',
        nameAr: 'لمبة فحص المحرك والأعطال (أصفر)',
        roleEn:
          'Logged sensor fault (O2 sensor, spark plug misfire, fuel cap, or catalytic issue) in the engine computer.',
        roleAr:
          'إشارة من كمبيوتر السيارة بوجود قراءة غير طبيعية بأحد الحساسات أو البوجيهات أو غطاء التانك.',
        inspectionTipEn:
          'If steady yellow: safe to drive home gently and run an OBD scan. If flashing: misfire—pull over soon.',
        inspectionTipAr:
          'إن كانت ثابتة يمكنك إكمال المشوار بهدوء وفحصها بجهاز الأعطال؛ أما لو ترمش فيجب التوقف لتفادي تلف علبة البيئة.',
        failureSymptomEn:
          'Higher fuel burn or uneven idle alongside amber engine silhouette.',
        failureSymptomAr:
          'إضاءة رمز المحرك الأصفر مع استهلاك بنزين أعلى أو تقطيع خفيف.',
      },
      {
        id: 'battery_lamp',
        nameEn: 'Red Charging & Brake Indicators',
        nameAr: 'لمبة البطارية والفرامل (أحمر)',
        roleEn:
          'Charging lamp flags alternator failure; red brake lamp flags engaged handbrake OR dangerously low brake fluid.',
        roleAr:
          'لمبة البطارية تعني توقف الشحن من الدينامو، ولمبة الفرامل تعني شد فرامل اليد أو نقص خطير في زيت الباكم.',
        inspectionTipEn:
          'If brake light stays ON even with handbrake completely down, inspect fluid level immediately before driving.',
        inspectionTipAr:
          'إذا بقيت لمبة الفرامل مضاءة بعد إنزال فرامل اليد، لا تتحرك قبل فحص زيت الفرامل.',
        failureSymptomEn:
          'Persistent red icon after releasing parking lever or while cruising.',
        failureSymptomAr:
          'استمرار إضاءة الرمز الأحمر رغم تحرير فرامل اليد.',
      },
    ],
    chapters: [
      {
        id: 'ch-diag-1',
        startSec: 0,
        endSec: 12,
        titleEn: 'Red Oil & Temp: Stop Immediately',
        titleAr: 'الأحمر الحرج: الزيت والحرارة',
        captionEn:
          'Red Oil Pressure or Red Coolant Temp demands pulling over immediately and shutting down the engine.',
        captionAr:
          'لمبة الزيت أو الحرارة الحمراء تعني التوقف الفوري وإطفاء المحرك لإنقاذ الموتور.',
        highlightPartId: 'oil_lamp',
      },
      {
        id: 'ch-diag-2',
        startSec: 12,
        endSec: 26,
        titleEn: 'Red Battery & Brake Circuit',
        titleAr: 'لمبة الشحن والفرامل',
        captionEn:
          'Battery icon while driving warns alternator stopped charging; Brake icon with lever down warns low fluid.',
        captionAr:
          'لمبة البطارية تعني توقف الدينامو، ولمبة الفرامل مع إنزال اليد تعني نقص زيت الباكم.',
        highlightPartId: 'battery_lamp',
      },
      {
        id: 'ch-diag-3',
        startSec: 26,
        endSec: 40,
        titleEn: 'Amber Alerts & OBD Diagnostics',
        titleAr: 'اللمبات الصفراء وفحص الكمبيوتر',
        captionEn:
          'Steady Amber Check Engine allows cautious driving to a service center for OBD-II computer fault scanning.',
        captionAr:
          'اللون الأصفر الثابت يسمح بالقيادة بحذر لأقرب مركز صيانة للفحص بجهاز كشف الأعطال بالكمبيوتر.',
        highlightPartId: 'check_engine',
      },
    ],
    quiz: [
      {
        id: 'q-diag-1',
        questionEn: 'Which dashboard warning color always requires stopping safely as soon as possible?',
        questionAr: 'أي لون في لمبات التابلوه يستوجب التوقف الآمن في أسرع وقت ممكن؟',
        options: [
          { id: 'a', en: 'Red warning symbols', ar: 'الرموز التحذيرية باللون الأحمر' },
          { id: 'b', en: 'Green turn-signal arrows', ar: 'أسهم الإشارات الخضراء' },
          { id: 'c', en: 'Blue high-beam indicator', ar: 'مؤشر النور العالي الأزرق' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Red icons represent immediate safety or severe engine damage hazards (oil, temperature, brakes).',
        explanationAr: 'الأحمر مخصص للمخاطر الفورية على السلامة أو المحرك مثل الزيت والحرارة والفرامل.',
      },
    ],
  },
  {
    id: 'lesson-traffic-rules',
    category: 'traffic_signs',
    sceneId: 'traffic_priority',
    posterKey: 'moroor',
    posterUrl: 'https://img.youtube.com/vi/RalPMCy81dg/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=RalPMCy81dg',
    videoUrlAr: 'https://www.youtube.com/watch?v=wikPxoWGl14',
    youtubeChannel: 'YouTube · Traffic Signs & Priority',
    durationSec: 45,
    durationLabel: '0:45',
    levelEn: 'Road Rules · Lesson 6',
    levelAr: 'قوانين المرور · الدرس ٦',
    titleEn: 'Traffic Signs, Roundabouts & Safe Following Distance',
    titleAr: 'إشارات المرور، أولوية الميادين ومسافة الأمان',
    summaryEn:
      'Master Egyptian Moroor sign shapes (Octagon Stop, Triangle Warning, Circle Regulatory), roundabout circle priority, and the 3-second safe following rule.',
    summaryAr:
      'إتقان أشكال إشارات المرور المصرية، قواعد الأولوية داخل الميادين، وتطبيق قاعدة الـ ٣ ثوانٍ لمسافة الأمان على الطرق السريعة.',
    keyTakeawayEn:
      'Traffic ALREADY INSIDE the roundabout always has the right-of-way over vehicles entering from side streets.',
    keyTakeawayAr:
      'الأولوية دائماً للسيارات الموجودة بالفعل داخل الميدان قبل السيارات القادمة للدخول إليه.',
    parts: [
      {
        id: 'roundabout_yield',
        nameEn: 'Roundabout Right-of-Way',
        nameAr: 'أولوية السير داخل الميدان',
        roleEn:
          'Vehicles circulating inside the roundabout hold strict priority; entering cars must slow, look left, and wait for a clear gap.',
        roleAr:
          'السيارات الدائرة داخل الميدان لها الأولوية؛ على القادم التهدئة والنظر لليسار والانتظار لمسافة آمنة.',
        inspectionTipEn:
          'Signal RIGHT just before taking your exit from the roundabout so drivers behind and waiting ahead read your path.',
        inspectionTipAr:
          'أعطِ إشارة يمين قبل الخروج مباشرة من الميدان لتنبيه السيارات المنتظرة والقادمة خلفك.',
        failureSymptomEn:
          'Forcing entry into an occupied roundabout triggers side-swipe collisions.',
        failureSymptomAr:
          'اقتحام الميدان أثناء مرور سيارة داخله يسبب تصادمات جانبية متكررة.',
      },
      {
        id: 'sign_shapes',
        nameEn: 'Sign Shapes: Stop, Triangle, Circle',
        nameAr: 'دلالات أشكال العلامات المرورية',
        roleEn:
          'Octagon = Mandatory Full Stop; Red-Border Triangle = Hazard Warning ahead; Blue/Red Circle = Mandatory Rule / Speed Limit.',
        roleAr:
          'الثماني = قف تماماً؛ المثلث الأحمر = تحذير خطر قادم؛ الدائرة = إلزام أو منع مثل السرعة القصوى أو ممنوع الدخول.',
        inspectionTipEn:
          'Read sign shape first even from a distance or in fog—shape identifies urgency before words are legible.',
        inspectionTipAr:
          'تمييز شكل اللوحة من مسافة بعيدة يخبرك فوراً هل هي إجبارية أو تحذيرية أو للتوقف الكامل.',
        failureSymptomEn:
          'Missing speed limit circles or pedestrian triangle warnings near schools and bridges.',
        failureSymptomAr:
          'تجاوز علامات السرعة الدائرية أو مثلثات عبور المشاة أمام المدارس.',
      },
      {
        id: 'three_sec_rule',
        nameEn: '3-Second Following Distance',
        nameAr: 'قاعدة الـ ٣ ثوانٍ لمسافة الأمان',
        roleEn:
          'Provides human reaction time (~1.5s) + braking distance so you never rear-end a sudden stop on the Ring Road.',
        roleAr:
          'توفر زمن رد الفعل البشري ومسافة الفرملة اللازمة لتجنب التصادم الخلفي على الدائري والمحاور.',
        inspectionTipEn:
          'Pick a streetlight ahead: when the car in front passes it, count "1001, 1002, 1003". Double to 6 seconds in rain.',
        inspectionTipAr:
          'اختر عمود إنارة: عند مرور السيارة الأمامية بجانبه عدّ ٣ ثوانٍ كاملة قبل وصولك لنفس النقطة (وتُضاعف في المطر).',
        failureSymptomEn:
          'Tailgating (<1 second) leaves zero margin if a microbus stops unexpectedly.',
        failureSymptomAr:
          'الالتصاق بالسيارة الأمامية يلغي أي فرصة للتفادي عند التوقف المفاجئ.',
      },
    ],
    chapters: [
      {
        id: 'ch-traf-1',
        startSec: 0,
        endSec: 15,
        titleEn: 'Roundabout Circle Priority',
        titleAr: 'قاعدة الأولوية داخل الميدان',
        captionEn:
          'The silver car inside the circle continues freely; the entering blue car yields at the dashed line until clear.',
        captionAr:
          'السيارة الدائرة داخل الميدان تكمل سيرها، بينما تنتظر السيارة القادمة عند الخط المتقطع حتى يخلو المسار.',
        highlightPartId: 'roundabout_yield',
      },
      {
        id: 'ch-traf-2',
        startSec: 15,
        endSec: 30,
        titleEn: 'Moroor Sign Shapes & Colors',
        titleAr: 'أشكال وألوان إشارات المرور',
        captionEn:
          'Octagon means Full Stop; Red Triangle warns of curves/bumps; Red Circle sets speed limits & prohibitions.',
        captionAr:
          'المثمن للتوقف الكامل، والمثلث للتحذير من المطبات والمنحنيات، والدائرة للسرعات والممنوعات.',
        highlightPartId: 'sign_shapes',
      },
      {
        id: 'ch-traf-3',
        startSec: 30,
        endSec: 45,
        titleEn: '3-Second Highway Buffer',
        titleAr: 'مسافة الأمان على الطرق السريعة',
        captionEn:
          'Maintain at least 3 full seconds behind the vehicle ahead on highways and bridges—6 seconds in rain or fog.',
        captionAr:
          'حافظ على مسافة ٣ ثوانٍ كاملة خلف السيارة أمامك على المحاور السريعة وضاعفها في المطر والشبورة.',
        highlightPartId: 'three_sec_rule',
      },
    ],
    quiz: [
      {
        id: 'q-traf-1',
        questionEn: 'At a roundabout in Egypt, which vehicle holds the legal right of way?',
        questionAr: 'في الميدان، لمن تكون أولوية المرور القانونية؟',
        options: [
          { id: 'a', en: 'Vehicles already circulating inside the roundabout', ar: 'للسيارات الموجودة وتدور بالفعل داخل الميدان' },
          { id: 'b', en: 'Whichever car honks louder while entering', ar: 'للسيارة القادمة من الشارع الجانبي الأسرع' },
          { id: 'c', en: 'Vehicles entering from the right only', ar: 'للسيارات الداخلة من اليمين دائماً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Circulating traffic inside the roundabout always has priority over incoming traffic waiting to merge.',
        explanationAr: 'الأولوية دائماً لحركة الدوران داخل الميدان لمنع تكدس وتصادم نقاط الدخول.',
      },
    ],
  },
  {
    id: 'lesson-car-types-guide',
    category: 'car_types',
    sceneId: 'car_types_compare',
    posterKey: 'engine',
    posterUrl: 'https://img.youtube.com/vi/p4eOQ6L85lM/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=p4eOQ6L85lM',
    videoUrlAr: 'https://www.youtube.com/watch?v=pYb_KJGREvI',
    youtubeChannel: 'YouTube · Automatic & Gearbox Guide',
    isReelShort: true,
    durationSec: 54,
    durationLabel: '0:54',
    levelEn: 'Vehicles · Lesson 7',
    levelAr: 'أنواع السيارات · الدرس ٧',
    titleEn: 'Car Types & Handling: Sedan, Manual, SUV, Hatchback & EV',
    titleAr: 'أنواع السيارات وقيادتها: سيدان، مانيوال، الدفع الرباعي، هاتشباك وهايبرد/كهرباء',
    summaryEn:
      'Compare how each vehicle class behaves in traffic: Automatic Sedan (PRND & creep), Manual Clutch bite point, High-Clearance SUV blind spots, City Hatchback turning radius, and Hybrid/EV regenerative braking.',
    summaryAr:
      'شرح تفاعلي لاختلاف القيادة بين أنواع السيارات: السيدان الأوتوماتيك، المانيوال ونقطة تعشيق الدبرياج، سيارات الدفع الرباعي المرتفعة والزوايا العمياء، الهاتشباك للركن الضيق، والسيارات الهايبرد/الكهرباء.',
    keyTakeawayEn:
      'Adapt your braking distance, mirror blind-spot scan, and gear strategy to the specific car body & drivetrain you drive.',
    keyTakeawayAr:
      'اضبط مسافة الفرملة، فحص الزاوية العمياء، وأسلوب الغيارات حسب نوع وهيكل السيارة التي تقودها.',
    parts: [
      {
        id: 'sedan_auto',
        nameEn: 'Automatic Sedan (PRND)',
        nameAr: 'السيدان الأوتوماتيك',
        roleEn:
          'Balanced wheelbase for daily commuting; P locks transmission, R reverses, N disconnects drive, D shifts gears automatically with gentle idle creep.',
        roleAr:
          'قاعدة عجلات متوازنة؛ وضع التوقف يثبت الفتيس عند التوقف الكامل، ووضع الرجوع للخلف، والحياد لفصل الحركة، ووضع القيادة ينقل الغيارات تلقائياً مع حركة زحف هادئة في الزحام.',
        inspectionTipEn:
          'Come to a COMPLETE stop with foot firmly on brake before shifting between D, R, and P to protect gearbox pawls.',
        inspectionTipAr:
          'توقف تماماً بالسيارة مع الضغط على الفرامل قبل النقل بين أوضاع القيادة والرجوع والتوقف لحماية تروس الفتيس.',
        failureSymptomEn:
          'Harsh clunk or jerk when shifting from P to R without pressing brake on an incline (always pull handbrake BEFORE releasing foot brake in P).',
        failureSymptomAr:
          'دبة قوية عند النقل من وضع التوقف؛ دائماً اسحب فرامل اليد على المطالع قبل رفع قدمك عن الفرامل في وضع التوقف.',
      },
      {
        id: 'manual_clutch',
        nameEn: 'Manual Gearbox & Clutch Bite Point',
        nameAr: 'السيارة المانيوال والدبرياج',
        roleEn:
          'Left foot controls the clutch plate connecting engine torque to gears 1–5 & R; smooth hill starts require finding the vibration "bite point".',
        roleAr:
          'القدم اليسرى تتحكم في الدبرياج لربط وفصل المحرك عن الفتيس؛ الانطلاق السلس يعتمد على تثبيت القدم لحظة عند نقطة التعشيق.',
        inspectionTipEn:
          'Never rest your left foot lightly on the clutch pedal while cruising—this wears the release bearing prematurely.',
        inspectionTipAr:
          'أبعد قدمك اليسرى تماماً عن دواسة الدبرياج أثناء السير لتجنب تآكل أسطوانة الدبرياج المبكر.',
        failureSymptomEn:
          'High engine RPM roar without matching speed gain or burnt clutch smell on inclines (slipping clutch disc).',
        failureSymptomAr:
          'ارتفاع صوت دورات المحرك دون تسارع فعلي أو رائحة شياط على المطالع عند تآكل الأسطوانة.',
      },
      {
        id: 'suv_crossover',
        nameEn: 'SUV / Crossover & Blind Spots',
        nameAr: 'سيارات الدفع الرباعي والكروس أوفر',
        roleEn:
          'Higher seating improves forward road view and speed-bump ground clearance, but widens rear pillar blind zones and raises cornering center of gravity.',
        roleAr:
          'ارتفاع الكرسي يمنح رؤية أمامية ممتازة وارتفاعاً عن المطبات، لكنه يزيد النقطة العمياء الخلفية ويرفع مركز الثقل في المنحنيات.',
        inspectionTipEn:
          'Slow down slightly more BEFORE curves and double-check shoulder blind zones & rear camera for low scooters/children.',
        inspectionTipAr:
          'هدئ السرعة قبل المنعطفات أكثر من السيدان، وافحص الزاوية العمياء والكاميرا الخلفية جيداً للأجسام المنخفضة.',
        failureSymptomEn:
          'Body roll sway during sudden lane changes or curb-scraping rear tires when turning too tight.',
        failureSymptomAr:
          'تمايل جانبي ملحوظ عند المناورة السريعة أو احتكاك الإطار الخلفي بالرصيف إذا لم توسع زاوية الدوران.',
      },
      {
        id: 'hatchback_city',
        nameEn: 'Compact Hatchback (Tight Streets)',
        nameAr: 'الهاتشباك للمدن والشوارع الضيقة',
        roleEn:
          'Short rear overhang aligns the rear bumper almost directly beneath the rear windshield, making tight street parking and U-turns far easier.',
        roleAr:
          'الشنطة المدمجة تجعل نهاية السيارة قريبة جداً من الزجاج الخلفي، مما يسهّل تقدير المسافات والركن في الشوارع المزدحمة.',
        inspectionTipEn:
          'Use the rear wiper in dusty/rainy conditions since upright hatchback glass accumulates road spray faster than sedans.',
        inspectionTipAr:
          'استخدم المساحة الخلفية عند الأتربة أو المطر لأن الزجاج الخلفي المستقيم يتسخ أسرع من السيدان.',
        failureSymptomEn:
          'Underestimating hood nose distance or skipping shoulder checks when squeezing into tight gaps.',
        failureSymptomAr:
          'الاعتماد الزائد على صغر الحجم وتجاهل فحص المرايا والكتف عند التجاوز.',
      },
      {
        id: 'hybrid_ev',
        nameEn: 'Hybrid & Electric (Regen Braking)',
        nameAr: 'السيارات الهايبرد والكهربائية',
        roleEn:
          'Electric motors deliver instant silent torque at 0 RPM and recapture kinetic energy back into the traction battery when lifting off the accelerator.',
        roleAr:
          'المحرك الكهربائي يعطي عزماً فورياً بصمت تام ويستعيد الطاقة للبطارية عند رفع القدم عن البنزين (الفرملة الاسترجاعية).',
        inspectionTipEn:
          'Anticipate pedestrians in quiet neighborhoods because EVs make minimal engine sound below 25 km/h.',
        inspectionTipAr:
          'انتبه للمشاة في الشوارع الجانبية لأن صوت السيارة الكهربائية يكاد يكون معدوماً على السرعات المنخفضة.',
        failureSymptomEn:
          'Unexpected strong deceleration when lifting foot in high One-Pedal / B-mode regen if unprepared.',
        failureSymptomAr:
          'تباطؤ قوي ومفاجئ عند رفع القدم في وضع استرجاع الطاقة العالي إذا لم تعتد عليه.',
      },
    ],
    chapters: [
      {
        id: 'ch-ctype-1',
        startSec: 0,
        endSec: 12,
        titleEn: 'Automatic Sedan (PRND)',
        titleAr: 'السيدان الأوتوماتيك',
        captionEn:
          'Sedans offer predictable weight balance; shift between D, R, and P only when wheels are 100% stopped.',
        captionAr:
          'السيدان الأوتوماتيك مثالية للتوازن اليومي؛ لا تنقل بين أوضاع القيادة والرجوع والتوقف إلا بعد التوقف التام بالسيارة.',
        highlightPartId: 'sedan_auto',
      },
      {
        id: 'ch-ctype-2',
        startSec: 12,
        endSec: 24,
        titleEn: 'Manual Clutch Control',
        titleAr: 'التحكم في المانيوال والدبرياج',
        captionEn:
          'Master the clutch bite point paired with gentle accelerator input for smooth hill starts without rolling back.',
        captionAr:
          'تثبيت الدبرياج لحظة عند نقطة الاهتزاز مع لمسة بنزين خفيفة يمنع رجوع السيارة للخلف في المطالع.',
        highlightPartId: 'manual_clutch',
      },
      {
        id: 'ch-ctype-3',
        startSec: 24,
        endSec: 36,
        titleEn: 'SUV Clearance & Blind Spots',
        titleAr: 'ارتفاع سيارات الدفع الرباعي والزوايا العمياء',
        captionEn:
          'SUVs clear high bumps comfortably but carry wider rear pillars—widen cornering arcs and check blind zones.',
        captionAr:
          'تتمتع سيارات الدفع الرباعي بارتفاع مريح عن المطبات، لكن يجب الحذر من الزوايا العمياء وتهدئة السرعة قبل المنعطفات.',
        highlightPartId: 'suv_crossover',
      },
      {
        id: 'ch-ctype-4',
        startSec: 36,
        endSec: 45,
        titleEn: 'City Hatchback Agility',
        titleAr: 'مرونة الهاتشباك في الركن',
        captionEn:
          'Short rear overhangs let hatchbacks pivot cleanly into tight parallel spots across dense Cairo avenues.',
        captionAr:
          'تتميز الهاتشباك بسهولة تقدير الطرف الخلفي والالتفاف السلس في الشوارع الضيقة.',
        highlightPartId: 'hatchback_city',
      },
      {
        id: 'ch-ctype-5',
        startSec: 45,
        endSec: 54,
        titleEn: 'Hybrid & EV Regen Drive',
        titleAr: 'الهايبرد والكهرباء والفرملة الذكية',
        captionEn:
          'Silent instant torque accelerates smoothly while regenerative braking charges the battery during coasting.',
        captionAr:
          'انطلاق صامت وعزم فوري مع إعادة شحن البطارية تلقائياً عند رفع القدم عن دواسة البنزين.',
        highlightPartId: 'hybrid_ev',
      },
    ],
    quiz: [
      {
        id: 'q-ctype-1',
        questionEn: 'Before shifting an automatic car from Drive (D) into Park (P) on a sloped street, what is the safest sequence?',
        questionAr: 'عند ركن سيارة أوتوماتيك على شارع مائل، ما الترتيب الأصح لحماية الفتيس؟',
        options: [
          { id: 'a', en: 'Hold foot brake -> Pull handbrake -> Shift to P -> Release foot brake', ar: 'ثبّت الفرامل -> ارفع فرامل اليد -> انقل إلى وضع التوقف -> ارفع قدمك عن الفرامل' },
          { id: 'b', en: 'Shift to P while still rolling at 5 km/h', ar: 'النقل إلى وضع التوقف والسيارة ما زالت تتحرك ببطء' },
          { id: 'c', en: 'Turn off the key while still in D', ar: 'إغلاق الكونتاكت والفتيس على وضع القيادة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Engaging the parking brake first holds the car weight on the brakes rather than straining the gearbox parking pin.',
        explanationAr: 'شد فرامل اليد أولاً يحمّل وزن السيارة على الفرامل ويحمي لسان الفتيس من الكسر.',
      },
      {
        id: 'q-ctype-2',
        questionEn: 'Compared to a compact sedan, what extra precaution does driving an SUV require?',
        questionAr: 'مقارنة بالسيدان الصغيرة، ما الاحتياط الإضافي المهم عند قيادة سيارة الدفع الرباعي المرتفعة؟',
        options: [
          { id: 'a', en: 'Lower cornering speed and deeper rear/side blind-spot checks', ar: 'تهدئة السرعة قبل المنحنيات ومراجعة أوسع للنقطة العمياء الخلفية' },
          { id: 'b', en: 'Never using side mirrors on bridges', ar: 'عدم استخدام المرايا الجانبية على الكباري' },
          { id: 'c', en: 'Keeping tire pressure at 15 PSI', ar: 'خفض ضغط الإطارات إلى ١٥ وحدة ضغط' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Higher center of gravity increases body roll in fast turns, and tall bodywork creates larger close-in blind spots.',
        explanationAr: 'الارتفاع الأعلى يزيد الميل في المنعطفات كما يوسع النقطة العمياء القريبة من السيارة.',
      },
    ],
  },
  {
    id: 'lesson-parking-maneuvers',
    category: 'safety_brakes',
    sceneId: 'parking_maneuvers',
    posterKey: 'moroor',
    posterUrl: 'https://img.youtube.com/vi/B2F8KoF3uv8/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=B2F8KoF3uv8',
    videoUrlAr: 'https://www.youtube.com/watch?v=u7G4Ro-pkBA',
    youtubeChannel: 'YouTube · Parking & Lane Merging',
    isReelShort: true,
    durationSec: 45,
    durationLabel: '0:45',
    levelEn: 'Maneuvers · Lesson 8',
    levelAr: 'المناورات والركن · الدرس ٨',
    titleEn: 'Parallel Parking, 90° Reverse Bay & Highway Merging',
    titleAr: 'الركن الموازي، الركن الخلفي العمودي والاندماج على السريع',
    summaryEn:
      'Step-by-step animated reference points for parallel parking between two cars, backing into a 90° mall bay, and safely changing lanes using the MSM (Mirror-Signal-Shoulder) routine.',
    summaryAr:
      'فيديو تعليمي تفاعلي لخطوات ونقاط الارتكاز في الركن الموازي بين سيارتين، الركن الخلفي ٩٠ درجة في الجراجات، وتغيير الحارة بأمان عبر فحص المرايا والكتف.',
    keyTakeawayEn:
      'Reverse maneuvers should happen at walking speed using mirrors + shoulder checks—never rush the steering lock.',
    keyTakeawayAr:
      'الركن بالرجوع للخلف يكون بأبطأ سرعة ممكنة مع مراقبة المرايا وزاوية الكتف دون استعجال لف الدريكسيون.',
    parts: [
      {
        id: 'parallel_park',
        nameEn: 'Parallel Parking (45° Method)',
        nameAr: 'الركن الموازي (زاوية ٤٥ درجة)',
        roleEn:
          'Align side-by-side with the front car, steer full right until 45°, straighten wheels while backing in, then steer full left to tuck nose cleanly.',
        roleAr:
          'حاذِ السيارة الأمامية، اكسر الدريكسيون يميناً حتى زاوية ٤٥ درجة، ثم عدّل العجل للرجوع المستقيم، ثم اكسر يساراً لإدخال المقدمة بمحازاة الرصيف.',
        inspectionTipEn:
          'Watch your curb-side mirror dipping slightly so alloy rims never scrape the sidewalk curb.',
        inspectionTipAr:
          'راقب المرآة الجانبية جهة الرصيف لتفادي احتكاك الجنط بالرصيف.',
        failureSymptomEn:
          'Turning left too late swings the rear tire onto the curb or leaves the front nose sticking into traffic.',
        failureSymptomAr:
          'التأخر في الكسر لليسار يؤدي إما لصعود الإطار الخلفي على الرصيف أو بقاء مقدمة السيارة بالخارج.',
      },
      {
        id: 'reverse_bay',
        nameEn: '90° Reverse Bay Parking',
        nameAr: 'الركن الخلفي العمودي (٩٠ درجة)',
        roleEn:
          'Pull 2 bays past target space for swing room, steer full toward bay once shoulder aligns with the divider line, and straighten when parallel.',
        roleAr:
          'تقدّم بمسافة كافية، وعند محاذاة كتفك لخط المنتصف وجّه السيارة للداخل ببطء مع متابعة المرايا الجانبية للخطوط البيضاء.',
        inspectionTipEn:
          'Parking rear-first gives front wheels steering clearance and full visibility when exiting the bay later.',
        inspectionTipAr:
          'الركن بالخلف يمنحك رؤية واضحة وآمنة تماماً عند الخروج من الموقف لاحقاً.',
        failureSymptomEn:
          'Forgetting to check front fender swing toward the parked car in the opposite row.',
        failureSymptomAr:
          'إهمال مراقبة الرفرف الأمامي أثناء التفاف المقدمة بالاتجاه المعاكس.',
      },
      {
        id: 'lane_merge',
        nameEn: 'MSM Highway Lane Change & Shoulder Check',
        nameAr: 'تغيير الحارة وفحص الزاوية العمياء',
        roleEn:
          'Mirror check -> Signal 3 seconds early -> Quick 0.5-second over-shoulder blind-spot glance -> Smooth gradual drift into target lane.',
        roleAr:
          'المرآة الداخلية والجانبية -> إشارة مبكرة ٣ ثوانٍ -> نظرة سريعة عبر الكتف للنقطة العمياء -> انتقال سلس دون كسر مفاجئ.',
        inspectionTipEn:
          'Keep speed steady or slightly matched to the target lane—never brake inside a fast lane before merging.',
        inspectionTipAr:
          'حافظ على سرعة متناسبة مع الحارة الجديدة ولا تفرمل فجأة قبل الاندماج.',
        failureSymptomEn:
          'Abrupt swerving without blind-spot verification misses motorcycles or sedans sitting beside your C-pillar.',
        failureSymptomAr:
          'الكسر المفاجئ دون نظرة الكتف قد يخفي دراجة نارية أو سيارة بجانب القائم الخلفي.',
      },
    ],
    chapters: [
      {
        id: 'ch-park-1',
        startSec: 0,
        endSec: 16,
        titleEn: 'Parallel Parking 3-Step Arc',
        titleAr: 'خطوات الركن الموازي الـ ٣',
        captionEn:
          'Align mirror-to-mirror, reverse at 45° until your rear corner clears the car ahead, then swing nose in smoothly.',
        captionAr:
          'حاذِ المرآة مع السيارة الأمامية، ارجع بزاوية ٤٥ درجة، ثم عدّل العجل واكسر عكسياً لتسوية المقدمة.',
        highlightPartId: 'parallel_park',
      },
      {
        id: 'ch-park-2',
        startSec: 16,
        endSec: 31,
        titleEn: '90° Reverse Mall Bay',
        titleAr: 'الركن الخلفي العمودي',
        captionEn:
          'Use both side mirrors to keep equal gaps from the painted white bay lines and watch front fender swing.',
        captionAr:
          'راقب الخطوط البيضاء في المرآتين معاً لضبط التوسط ومراقبة دوران الرفرف الأمامي.',
        highlightPartId: 'reverse_bay',
      },
      {
        id: 'ch-park-3',
        startSec: 31,
        endSec: 45,
        titleEn: 'Mirror-Signal-Shoulder Merge',
        titleAr: 'اندماج الطريق السريع',
        captionEn:
          'Always glance quickly over your shoulder before crossing dashed lane markings—mirrors alone have blind zones.',
        captionAr:
          'نظرة سريعة بالكتف قبل الانتقال للحارة المجاورة تكشف السيارات المختبئة في النقطة العمياء للمرآة.',
        highlightPartId: 'lane_merge',
      },
    ],
    quiz: [
      {
        id: 'q-park-1',
        questionEn: 'Why must you perform a brief over-the-shoulder glance right before changing lanes on a highway?',
        questionAr: 'لماذا نحتاج نظرة سريعة عبر الكتف قبل تغيير الحارة رغم وجود المرايا؟',
        options: [
          { id: 'a', en: 'To clear the blind spot alongside your rear pillar that mirrors cannot show', ar: 'لكشف المنطقة العمياء بجانب السيارة التي لا تظهرها المرايا' },
          { id: 'b', en: 'To adjust the AC vents while steering', ar: 'لضبط فتحات التكييف أثناء الدوران' },
          { id: 'c', en: 'To turn off headlights automatically', ar: 'لإطفاء الأنوار تلقائياً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Side mirrors leave a blind wedge beside your rear quarter panel where an adjacent car or bike can hide.',
        explanationAr: 'المرايا الجانبية تترك زاوية عمياء بجانب الباب الخلفي لا تُكشف إلا بنظرة كتف سريعة.',
      },
    ],
  },
  {
    id: 'lesson-common-faults',
    category: 'common_faults',
    sceneId: 'faults_diagnostics',
    posterKey: 'faults',
    posterUrl: 'https://img.youtube.com/vi/2hTrfdUpGNg/hqdefault.jpg',
    videoUrl: 'https://www.youtube.com/watch?v=2hTrfdUpGNg',
    videoUrlAr: 'https://www.youtube.com/watch?v=f4f9DbzF43Y',
    youtubeChannel: 'YouTube · Road Safety & Faults',
    isReelShort: true,
    durationSec: 48,
    durationLabel: '0:48',
    levelEn: 'Emergency Reel · Lesson 9',
    levelAr: 'ريلز الأعطال · الدرس ٩',
    titleEn: 'Common Car Faults & Roadside Emergency Diagnostics',
    titleAr: 'الأعطال الشائعة في السيارات وكيفية التصرف السريع',
    summaryEn:
      'Diagnose dead battery vs alternator failure, sudden engine overheating, red oil pressure warnings, and tire/ABS faults calmly without damaging the engine.',
    summaryAr:
      'تشخيص الأعطال الشائعة: البطارية مقابل الدينامو، سخونة المحرك المفاجئة، لمبة الزيت الحمراء، وانفجار الإطار أو لمبة مانع الانغلاق بدون إتلاف الموتور.',
    keyTakeawayEn:
      'Clicking on start = battery; battery lamp while driving = alternator; H gauge = stop safely & never open hot radiator cap; Red oil lamp = kill engine immediately.',
    keyTakeawayAr:
      'تكتكة التدوير = البطارية؛ لمبة البطارية أثناء المشي = الدينامو؛ ارتفاع الحرارة للمنطقة الحمراء = أوقف المحرك ولا تفتح الغطاء؛ لمبة الزيت الحمراء = أطفئ الموتور فوراً.',
    parts: [
      {
        id: 'fault_dead_battery',
        nameEn: 'Dead Battery vs Alternator Fault',
        nameAr: 'ضعف البطارية مقابل عطل الدينامو',
        roleEn: 'Clicking starter + dim cabin lights on startup points to weak battery; battery icon glowing while rolling points to alternator.',
        roleAr: 'صوت تكتكة مع خفوت الأنوار عند التدوير يعني ضعف البطارية؛ بينما ظهور لمبة البطارية أثناء السير يعني عطل شحن الدينامو.',
        inspectionTipEn: 'Check battery terminals for white/green corrosion and jump-start red (+) to (+) cleanly.',
        inspectionTipAr: 'افحص نظافة أقطاب البطارية واستخدم كابل الوصلة الموجب مع الموجب بأمان.',
        failureSymptomEn: 'Clicking sound only when turning key, or sudden power steering heaviness when alternator drops.',
        failureSymptomAr: 'تكتكة عند تشغيل المارش أو ثقل مفاجئ في الكهرباء عند توقف الدينامو عن الشحن.',
      },
      {
        id: 'fault_overheat',
        nameEn: 'Engine Overheating (Red "H" Gauge)',
        nameAr: 'ارتفاع حرارة المحرك (المنطقة الحمراء)',
        roleEn: 'Turn OFF A/C, pull over safely, shut off engine, and let cooling pressure drop for 30+ minutes.',
        roleAr: 'أغلق التكييف فوراً، اركن بأمان وأطفئ المحرك واتركه يبرد ٣٠ دقيقة قبل فحص قربة المياه.',
        inspectionTipEn: 'Never twist open a hot radiator or coolant expansion cap — pressurized steam scalds instantly.',
        inspectionTipAr: 'لا تفتح غطاء الردياتير أو قربة المياه والمحرك ساخن أبداً لتجنب الحروق بالبخار المضغوط.',
        failureSymptomEn: 'Steam from hood, sweet coolant smell, gauge rising past 90°C into red H zone.',
        failureSymptomAr: 'تصاعد بخار من الكبوت أو تخطي مؤشر الحرارة منتصف العداد باتجاه اللون الأحمر.',
      },
      {
        id: 'fault_oil_pressure',
        nameEn: 'Red Oil Pressure Warning Can',
        nameAr: 'لمبة ضغط الزيت الحمراء',
        roleEn: 'Indicates near-zero lubrication pressure inside the engine block; stop and turn off ignition within seconds.',
        roleAr: 'تدل على انعدام ضغط الزيت داخل المحرك مما يعرضه للاحتكاك والتلف؛ يجب إطفاء المحرك فوراً خلال ثوانٍ.',
        inspectionTipEn: 'Wait 5 minutes on level ground and pull yellow dipstick to check oil level & condition.',
        inspectionTipAr: 'انتظر ٥ دقائق على أرض مستوية وافحص مستوى الزيت بمقاس الزيت (الديبستيك).',
        failureSymptomEn: 'Glowing red oil can symbol accompanied by metallic ticking noise from upper valves.',
        failureSymptomAr: 'إضاءة لمبة إبريق الزيت باللون الأحمر مع صوت طقطقة معدنية من أعلى المحرك.',
      },
      {
        id: 'fault_tire_abs',
        nameEn: 'Tire Blowout & ABS / Brake Alert',
        nameAr: 'انفجار الإطار وتحذير مانع الانغلاق والفرامل',
        roleEn: 'Grip wheel firmly with both hands, ease off gas without slamming brakes, signal hazards, and glide to the shoulder.',
        roleAr: 'أمسك الدريكسيون بكلتا اليدين، ارفع قدمك عن البنزين بدون فرملة مفاجئة، شغّل الانتظار وتوقف يميناً بهدوء.',
        inspectionTipEn: 'Check spare tire PSI monthly and keep warning triangle + jack ready in the trunk.',
        inspectionTipAr: 'تأكد من ضغط الإطار الاحتياطي (الاستبن) شهرياً وتوافر المثلث والكوريك بالشنطة.',
        failureSymptomEn: 'Strong pull to one side, loud thumping noise, or illuminated red brake / amber ABS lamp.',
        failureSymptomAr: 'سحب قوي نحو أحد الجوانب مع صوت طرق متكرر أو إضاءة لمبة الفرامل الحمراء.',
      },
    ],
    chapters: [
      {
        id: 'ch-fault-1',
        startSec: 0,
        endSec: 12,
        titleEn: 'Battery Click vs Alternator Lamp',
        titleAr: 'البطارية مقابل الدينامو',
        captionEn: 'Distinguish weak starter cranking from mid-drive alternator failure using dashboard voltage clues.',
        captionAr: 'فرق بوضوح بين ضعف البطارية عند التدوير وتوقف الدينامو أثناء السير.',
        highlightPartId: 'fault_dead_battery',
      },
      {
        id: 'ch-fault-2',
        startSec: 12,
        endSec: 24,
        titleEn: 'Coolant Boil & Overheat Protocol',
        titleAr: 'التصرف عند ارتفاع الحرارة',
        captionEn: 'Kill A/C immediately, park off the live lane, shut down engine, and keep radiator cap closed until cool.',
        captionAr: 'أوقف التكييف واركن بأمان وأطفئ المحرك دون فتح غطاء الردياتير الساخن.',
        highlightPartId: 'fault_overheat',
      },
      {
        id: 'ch-fault-3',
        startSec: 24,
        endSec: 36,
        titleEn: 'Red Oil Pressure Critical Stop',
        titleAr: 'إيقاف فوري للمبة الزيت',
        captionEn: 'Red oil can means critical lubrication loss—never drive "just to the next mechanic".',
        captionAr: 'لمبة الزيت الحمراء تعني خطر تلف المحرك خلال ثوانٍ، أطفئه فوراً واطلب ونش أو فحص.',
        highlightPartId: 'fault_oil_pressure',
      },
      {
        id: 'ch-fault-4',
        startSec: 36,
        endSec: 48,
        titleEn: 'Highway Blowout Recovery',
        titleAr: 'السيطرة عند انفجار الإطار',
        captionEn: 'Hold wheel straight, stay off hard brakes, engage hazards, and coast smoothly onto the shoulder.',
        captionAr: 'ثبّت الدريكسيون بدون فرملة عنيفة وانحز بهدوء نحو جانب الطريق مع تشغيل الانتظار.',
        highlightPartId: 'fault_tire_abs',
      },
    ],
    quiz: [
      {
        id: 'cf-1',
        questionEn: 'Your temperature gauge shoots up toward the red "H" zone in Cairo traffic. What is your FIRST safe action?',
        questionAr: 'ارتفع مؤشر حرارة المحرك فجأة نحو المنطقة الحمراء في الزحام. ما أول تصرف آمن؟',
        options: [
          { id: 'a', en: 'Pull over safely, switch OFF A/C, shut off engine, and wait 30+ min before touching coolant cap', ar: 'الركن بأمان وإغلاق التكييف وإطفاء المحرك والانتظار ٣٠ دقيقة قبل فتح غطاء المياه' },
          { id: 'b', en: 'Open the radiator cap right away and pour ice water', ar: 'فتح غطاء الردياتير فوراً وسكب مياه مثلجة' },
          { id: 'c', en: 'Keep driving 20 km at high speed to cool the radiator', ar: 'الاستمرار في السير لمسافة ٢٠ كم بسرعة عالية لتبريد الموتور' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Pressurized boiling coolant sprays dangerously if opened hot, and driving an overheated engine warps the cylinder head.',
        explanationAr: 'فتح الغطاء والموتور ساخن يسبب حروقاً خطيرة من بخار المياه المغلي، كما أن السير بالحرارة المرتفعة يتلف وش السلندر.',
      },
      {
        id: 'cf-2',
        questionEn: 'Which warning lamp demands stopping and shutting OFF the engine IMMEDIATELY within seconds?',
        questionAr: 'أي لمبة تحذيرية تتطلب إيقاف السيارة وإطفاء المحرك فوراً خلال ثوانٍ؟',
        options: [
          { id: 'a', en: 'Red Oil Pressure Can symbol', ar: 'رمز إبريق الزيت الأحمر (ضغط الزيت)' },
          { id: 'b', en: 'Low windshield washer fluid icon', ar: 'لمبة انخفاض مياه المساحات' },
          { id: 'c', en: 'Cruise control active indicator', ar: 'مؤشر تفعيل مثبت السرعة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Zero oil pressure destroys pistons and bearings within seconds if the engine stays running.',
        explanationAr: 'انعدام ضغط الزيت يعني احتكاك أجزاء المحرك المعدنية بدون تزييت، مما يدمر الموتور خلال ثوانٍ.',
      },
      {
        id: 'cf-3',
        questionEn: 'While driving, a front tire suddenly bursts at 80 km/h. What should you NEVER do?',
        questionAr: 'أثناء السير بسرعة ٨٠ كم/س انفجر أحد الإطارات الأمامية فجأة. ما الخطأ القاتل الذي يجب تجنبه؟',
        options: [
          { id: 'a', en: 'Slamming the brakes hard or jerking the steering wheel violently', ar: 'الضغط بعنف على الفرامل أو لف الدريكسيون بقوة مفاجئة' },
          { id: 'b', en: 'Gripping wheel firmly with both hands, easing off gas, and braking gently', ar: 'مسك الدريكسيون بثبات بكلتا اليدين ورفع القدم عن البنزين والتهدئة تدريجياً' },
          { id: 'c', en: 'Switching on hazard flashers and gliding to the right shoulder', ar: 'تشغيل الانتظار الرباعي والانحياز بهدوء لجانب الطريق الأيمن' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Hard braking on a blown tire shifts weight forward violently and causes spin-outs; lift off gas first and steer steady.',
        explanationAr: 'الفرملة المفاجئة عند انفجار الإطار تفقدك السيطرة وتقلب اتجاه السيارة، الأصح رفع القدم عن البنزين وتوجيه الدريكسيون بثبات.',
      },
    ],
  },
];

export type TheoreticalExamCategory = 'traffic' | 'car_types' | 'mechanics' | 'comprehensive';

export interface TheoreticalExam {
  id: string;
  category: TheoreticalExamCategory;
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
  passPercent: number;
  estimatedMinutes: number;
  questions: TheoryQuizQuestion[];
}

export const THEORETICAL_EXAMS: TheoreticalExam[] = [
  {
    id: 'exam-traffic-signs',
    category: 'traffic',
    titleEn: 'Traffic Signs, Roundabouts & Moroor Rules Test',
    titleAr: 'اختبار إشارات المرور وقواعد الأولوية',
    descriptionEn: 'Official sign shapes, Egyptian Moroor speed limits, roundabout right-of-way, safety gaps, and road priority rules.',
    descriptionAr: 'أسئلة حقيقية مطابقة لاختبار المرور المصري: أشكال العلامات، السرعات القانونية، أولوية الميادين والمزلقانات، ومسافة الأمان.',
    passPercent: 80,
    estimatedMinutes: 8,
    questions: [
      {
        id: 'et-1',
        signCode: 'stop',
        questionEn: 'What does an 8-sided red OCTAGON road sign always command you to do?',
        questionAr: 'ماذا تعني اللافتة الحمراء المثمنة الأضلاع (٨ أضلاع) في قانون المرور؟',
        options: [
          { id: 'a', en: 'Come to a complete full stop at the line', ar: 'توقف تام وكامل بالسيارة عند الخط قبل التحرك' },
          { id: 'b', en: 'Slow down only if police are nearby', ar: 'تهدئة السرعة فقط إذا كان الطريق مزدحماً' },
          { id: 'c', en: 'Minimum highway speed 80 km/h', ar: 'الحد الأدنى للسرعة ٨٠ كم/س' },
        ],
        correctOptionId: 'a',
        explanationEn: 'The unique 8-sided STOP octagon requires a complete wheel halt and priority check.',
        explanationAr: 'علامة قف المثمنة تعني التوقف التام للعجلات وفحص خلو الطريق تماماً قبل الانطلاق.',
      },
      {
        id: 'et-2',
        signCode: 'roundabout',
        questionEn: 'At an unmarked roundabout (Midan), who has the legal right-of-way?',
        questionAr: 'عند الدخول إلى ميدان بدون إشارات ضوئية، لمن تكون أولوية المرور؟',
        options: [
          { id: 'a', en: 'Vehicles already circulating inside the roundabout', ar: 'السيارات الموجودة وتدور بالفعل داخل الميدان' },
          { id: 'b', en: 'Fastest vehicle approaching from outside', ar: 'أسرع سيارة قادمة من الشارع الخارجي' },
          { id: 'c', en: 'Largest truck or microbus', ar: 'أكبر سيارة حجماً في المكان' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Incoming cars yield at the boundary until circulating traffic inside the circle clears.',
        explanationAr: 'السيارات القادمة للدخول تنتظر حتى تمر السيارات التي تدور داخل الميدان.',
      },
      {
        id: 'et-3',
        signCode: 'warning_slippery',
        questionEn: 'In rain or morning fog, how should you adjust the 3-second safe following rule?',
        questionAr: 'في المطر أو الشبورة المائية، كيف تعدّل قاعدة الـ ٣ ثوانٍ لمسافة الأمان؟',
        options: [
          { id: 'a', en: 'Double it to at least 6 seconds behind the car ahead', ar: 'تضاعفها إلى ٦ ثوانٍ على الأقل خلف السيارة الأمامية' },
          { id: 'b', en: 'Drive closer (1 second) to follow their tail lights', ar: 'تقترب أكثر (ثانية واحدة) لتتبع أضواءها' },
          { id: 'c', en: 'Switch on high beams inside dense fog', ar: 'تستخدم النور العالي المبهر داخل الشبورة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Wet asphalt stretches braking distance; doubling to 6 seconds keeps an emergency buffer (and low beams + fog lamps reduce glare).',
        explanationAr: 'الطريق المبتل يزيد مسافة التوقف، لذا نضاعف مسافة الأمان ونستخدم النور المنخفض ومصابيح الشبورة.',
      },
      {
        id: 'et-4',
        signCode: 'warning_curve',
        questionEn: 'What does a red-bordered TRIANGLE road sign signify?',
        questionAr: 'إلى ماذا يرمز المثلث ذو الإطار الأحمر على الطريق؟',
        options: [
          { id: 'a', en: 'Warning of a road hazard ahead (bump, sharp curve, school)', ar: 'تحذير من خطر قادم (مطب، منحنى حاد، مدرسة)' },
          { id: 'b', en: 'Mandatory U-turn only', ar: 'إلزامي الدوران للخلف فقط' },
          { id: 'c', en: 'Free parking zone', ar: 'منطقة انتظار مجاني للسيارات' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Red-border triangles are hazard warnings giving early notice to reduce speed.',
        explanationAr: 'المثلثات الحمراء علامات تحذيرية تنبه السائق لتهدئة السرعة والاستعداد لخطر أمامه.',
      },
      {
        id: 'et-5',
        signCode: 'no_entry',
        questionEn: 'Which action must you take before switching lanes on the Ring Road?',
        questionAr: 'ما الإجراء الصحيح قبل الانتقال إلى حارة مجاورة على الطريق الدائري؟',
        options: [
          { id: 'a', en: 'Check mirrors -> Signal early -> Quick shoulder blind-spot glance', ar: 'فحص المرايا -> إشارة مبكرة -> نظرة سريعة للكتف لكشف الزاوية العمياء' },
          { id: 'b', en: 'Steer first then turn signal halfway through', ar: 'بدء الدوران أولاً ثم فتح الإشارة في المنتصف' },
          { id: 'c', en: 'Flash high beams and cross 2 lanes at once', ar: 'إعطاء نور عالي وقطع حارتين معاً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'MSM (Mirror-Signal-Shoulder-Maneuver) prevents collisions with vehicles hidden beside your rear pillar.',
        explanationAr: 'تسلسل المرايا والإشارة ونظرة الكتف يمنع التصادم مع السيارات المختبئة في النقطة العمياء.',
      },
      {
        id: 'et-6',
        signCode: 'no_stopping',
        questionEn: 'When should your hazard flashers (Double Intizar) be used on highways?',
        questionAr: 'متى يُسمح قانوناً وآمنياً بتشغيل أضواء الانتظار الرباعية؟',
        options: [
          { id: 'a', en: 'Emergency breakdown or warning behind traffic of sudden stationary standstill ahead', ar: 'عند تعطل السيارة أو تنبيه القادمين بتوقف مفاجئ غير متوقع على الطريق السريع' },
          { id: 'b', en: 'When weaving rapidly between lanes in traffic', ar: 'أثناء المناورة السريعة بين الحارات والغرز' },
          { id: 'c', en: 'Instead of turn signals when turning right', ar: 'بدلاً من إشارة الانعطاف يميناً أو يساراً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Hazards disable individual turn indicators and are reserved strictly for genuine breakdowns or sudden traffic stops.',
        explanationAr: 'الانتظار الرباعي مخصص للطوارئ والأعطال أو التنبيه بتوقف مفاجئ، ولا يغني عن إشارات الانعطاف.',
      },
      {
        id: 'et-7',
        signCode: 'speed_60',
        questionEn: 'Under Egyptian Traffic Law No. 66, what is the standard speed limit for private passenger cars INSIDE cities?',
        questionAr: 'طبقاً لقانون المرور المصري رقم ٦٦، ما هي السرعة القانونية المقررة للسيارات الملاكي داخل المدن والمناطق السكنية؟',
        options: [
          { id: 'a', en: '60 km/h unless posted otherwise', ar: '٦٠ كم/س ما لم توضع لافتة تحدد سرعة أخرى' },
          { id: 'b', en: '100 km/h on all neighborhood avenues', ar: '١٠٠ كم/س في كل الشوارع الرئيسية' },
          { id: 'c', en: '40 km/h on Ring Road and desert highways', ar: '٤٠ كم/س على كل المحاور' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Inside Egyptian cities, passenger cars are limited to 60 km/h (and slower near schools/residential lanes) unless signs allow higher.',
        explanationAr: 'السرعة القصوى القياسية داخل المدن هي ٦٠ كم/س ما لم تحدد اللافتات المرورية سرعة أقل أو أعلى.',
      },
      {
        id: 'et-8',
        signCode: 'warning_rail_crossing',
        questionEn: 'When approaching a railway level crossing (Mazlaqan) whose warning bell or red barrier activates, what must you do?',
        questionAr: 'عند الاقتراب من مزلقان سكة حديد وبدأ جرس الإنذار أو إغلاق الحاجز، ما التصرف القانوني الملزم؟',
        options: [
          { id: 'a', en: 'Stop completely behind the barrier line and never cross or overtake', ar: 'التوقف التام قبل خط الانتظار وعدم محاولة العبور أو التجاوز إطلاقاً' },
          { id: 'b', en: 'Accelerate quickly before the barrier closes fully', ar: 'الإسراع بالمرور قبل نزول الحاجز بالكامل' },
          { id: 'c', en: 'Drive around the lowered barrier on the opposite lane', ar: 'الالتفاف حول الحاجز من الحارة العكسية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Trains require hundreds of meters to stop; crossing active railway warnings is both deadly and a major Moroor violation.',
        explanationAr: 'القطار لا يمكنه التوقف المفاجئ؛ الوقوف الكامل خلف الحاجز يحمي الأرواح ويمنع سحب الرخصة.',
      },
      {
        id: 'et-9',
        signCode: 'no_horn',
        questionEn: 'Where is using the car horn (Klakse) strictly prohibited even during daytime?',
        questionAr: 'أين يُحظر تماماً استخدام آلة التنبيه (الكلاكس) حتى في ساعات النهار؟',
        options: [
          { id: 'a', en: 'Beside hospitals, schools, courts, places of worship, and No-Horn signs', ar: 'أمام المستشفيات والمدارس ودور العبادة وفي مناطق علامة ممنوع آلة التنبيه' },
          { id: 'b', en: 'Before entering a blind mountain curve', ar: 'للتنبيه عند المنحنيات الجبلية الحادة' },
          { id: 'c', en: 'Only inside private underground garages', ar: 'داخل الجراجات الخاصة فقط' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Egyptian Moroor rules ban unnecessary horn use across cities and strictly forbid it around hospitals, schools, and quiet zones.',
        explanationAr: 'يمنع القانون استخدام الكلاكس بدون مبرر، ويُشدد الحظر أمام المستشفيات والمدارس وعند وجود هذه اللوحة.',
      },
      {
        id: 'et-10',
        signCode: 'warning_pedestrian',
        questionEn: 'At an uncontrolled intersection of equal streets in Egypt (right-hand traffic), which car generally has priority?',
        questionAr: 'عند تقاطع شارعين متساويين في الأهمية بدون إشارات ضوئية في مصر، لمن تكون الأولوية؟',
        options: [
          { id: 'a', en: 'Vehicles coming from your RIGHT (unless a road sign states otherwise)', ar: 'للسيارة القادمة من جهة اليمين ما لم تضع علامة مرورية أولوية مختلفة' },
          { id: 'b', en: 'Vehicles coming from your LEFT always', ar: 'للسيارة القادمة من اليسار دائماً' },
          { id: 'c', en: 'Whichever vehicle flashes headlights first', ar: 'لمن يضيء النور العالي أولاً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Right-hand traffic systems grant priority at equal unmarked intersections to vehicles approaching from the right—and always to pedestrians already crossing.',
        explanationAr: 'في التقاطعات غير المنظمة تكون الأولوية للقادم من اليمين، مع إعطاء الأولوية دائماً للمشاة داخل خطوط العبور.',
      },
      {
        id: 'et-11',
        signCode: 'end_prohibition',
        questionEn: 'What does a white circular road sign with diagonal black parallel stripes indicate?',
        questionAr: 'ماذا تعني الدائرة البيضاء التي تقطعها خطوط سوداء مائلة متوازية على الطريق السريع؟',
        options: [
          { id: 'a', en: 'End of previous temporary restrictions (such as prior speed limit or no-overtaking zone)', ar: 'نهاية جميع القيود أو المحظورات السابقة (مثل نهاية تحديد سرعة سابق أو منع التجاوز)' },
          { id: 'b', en: 'Mandatory stop for police inspection', ar: 'توقف إجباري للتفتيش الأمني' },
          { id: 'c', en: 'Two-way traffic bridge ahead', ar: 'كوبري ذو اتجاهين أمامك' },
        ],
        correctOptionId: 'a',
        explanationEn: 'End-of-prohibition signs lift earlier temporary restrictions and return the road to standard national limits.',
        explanationAr: 'علامة نهاية المنع تُنهي مفعول الإشارة التحذيرية أو التحديد السابق وتعود السرعة للحد العام للطريق.',
      },
      {
        id: 'et-12',
        signCode: 'hospital_h',
        questionEn: 'When an ambulance, fire truck, or police vehicle approaches behind you with flashing lights and active sirens, what must you do?',
        questionAr: 'عند اقتراب سيارة إسعاف أو مطافئ أو شرطة خلفك بالسرينة والأضواء، ما الواجب القانوني عليك؟',
        options: [
          { id: 'a', en: 'Slow down, move calmly to the right, and clear the path immediately without blocking intersections', ar: 'التهدئة والانحياز لليمين بأمان لإفساح الطريق فوراً دون سد التقاطعات' },
          { id: 'b', en: 'Draft closely behind the ambulance to pass traffic lights', ar: 'السير ملاصقاً خلف سيارة الإسعاف لتخطي الزحام' },
          { id: 'c', en: 'Maintain your lane speed until the next exit', ar: 'البقاء في نفس حارتك حتى المخرج القادم' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Emergency vehicles have absolute priority; never follow closely behind an ambulance to bypass congestion.',
        explanationAr: 'سيارات الطوارئ لها أولوية مطلقة؛ أفسح لها المسار يميناً وممنوع السير خلفها للاستفادة من فتح الطريق.',
      },
    ],
  },
  {
    id: 'exam-car-types',
    category: 'car_types',
    titleEn: 'Car Types, Gearboxes & Maneuvering Test',
    titleAr: 'اختبار أنواع السيارات والفتيس والركن',
    descriptionEn: 'Questions covering Automatic vs Manual control, SUV handling, EV regeneration, and parking.',
    descriptionAr: 'اختبار الفرق بين الأوتوماتيك والمانيوال، قيادة سيارات الدفع الرباعي والهايبرد والكهرباء وأصول الركن.',
    passPercent: 80,
    estimatedMinutes: 4,
    questions: [
      {
        id: 'ect-1',
        questionEn: 'In an Automatic vehicle, what position must the shifter stay in while waiting 5 minutes at a railway crossing?',
        questionAr: 'في السيارة الأوتوماتيك، ما الوضع الأنسب عند التوقف لأكثر من دقيقة في زحام أو مزلقان؟',
        options: [
          { id: 'a', en: 'Shift to N (Neutral) or P with parking brake engaged', ar: 'النقل إلى وضع الحياد (أو وضع التوقف مع فرامل اليد) لتخفيف الحمل والحرارة عن الفتيس' },
          { id: 'b', en: 'Hold R (Reverse) with accelerator pressed', ar: 'تركها على وضع الرجوع للخلف مع ضغط البنزين' },
          { id: 'c', en: 'Alternately tap R and D while stopped', ar: 'التبديل السريع المتكرر بين وضع الرجوع والقيادة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Resting in N + brake/handbrake during long stops avoids unnecessary torque converter heat and brake-foot fatigue.',
        explanationAr: 'استخدام وضع الحياد مع الفرامل في الانتظار الطويل يريح الفتيس وقدم السائق ويقلل سخونة الزيت.',
      },
      {
        id: 'ect-2',
        questionEn: 'In a Manual transmission car, what causes premature wear on the clutch release bearing ("riding the clutch")?',
        questionAr: 'في السيارة المانيوال، ما العادة التي تتلف ديسك واسطوانة وبلية الدبرياج سريعاً؟',
        options: [
          { id: 'a', en: 'Keeping your left foot resting lightly on the clutch pedal while cruising', ar: 'ترك القدم اليسرى مستندة فوق دواسة الدبرياج أثناء السير' },
          { id: 'b', en: 'Placing left foot on the floor dead-pedal after shifting gears', ar: 'وضع القدم اليسرى على الأرضية بعد إتمام النقلة' },
          { id: 'c', en: 'Shifting into Neutral when parked', ar: 'وضع الفتيس على المور عند التوقف التام' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Even slight foot weight partially disengages the clutch fork, generating friction heat and premature wear.',
        explanationAr: 'أي ضغط خفيف مستمر يسبب احتكاكاً وتآكلاً في أسطوانة وبلية الدبرياج.',
      },
      {
        id: 'ect-3',
        questionEn: 'Why should an SUV driver approach tight highway exit curves slightly slower than a low sedan?',
        questionAr: 'لماذا ينبغي تهدئة السرعة قليلاً في المنعطفات الحادة عند قيادة سيارة دفع رباعي مرتفعة؟',
        options: [
          { id: 'a', en: 'Higher ground clearance raises the center of gravity, increasing body roll', ar: 'لأن ارتفاع السيارة عن الأرض يرفع مركز الثقل ويزيد قابلية التمايل' },
          { id: 'b', en: 'SUVs do not have front brakes', ar: 'لأن سيارات الدفع الرباعي لا تحتوي على فرامل أمامية' },
          { id: 'c', en: 'SUV steering wheels cannot turn past 90 degrees', ar: 'لأن الدريكسيون لا يلف أكثر من ربع لفة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Higher vehicles experience greater lateral weight transfer in turns; braking smoothly before the curve keeps all 4 tires planted.',
        explanationAr: 'ارتفاع مركز الثقل يستلزم تقليل السرعة قبل المنعطف وليس داخله لضمان ثبات الإطارات.',
      },
      {
        id: 'ect-4',
        questionEn: 'What special caution applies when driving an Electric (EV) or Hybrid car through residential streets?',
        questionAr: 'ما الاحتياط المهم عند قيادة سيارة كهربائية أو هايبرد داخل الشوارع الجانبية السكنية؟',
        options: [
          { id: 'a', en: 'Pedestrians may not hear the silent electric motor below 25 km/h', ar: 'انتباه إضافي للمشاة لأن المحرك الكهربائي صامت ولا يُسمع بسهولة على السرعات المنخفضة' },
          { id: 'b', en: 'EVs require engine oil dipstick checks every morning', ar: 'السيارة الكهربائية تحتاج فحص زيت المحرك يومياً' },
          { id: 'c', en: 'Neutral gear locks the steering wheel', ar: 'وضع الحياد يقفل الدريكسيون' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Quiet electric operation hides approaching cars from pedestrians relying on hearing.',
        explanationAr: 'الهدوء التام للسيارة الكهربائية يجعل بعض المشاة لا يلتفتون لاقترابها دون انتباه السائق.',
      },
      {
        id: 'ect-5',
        questionEn: 'When parallel parking between two cars, what is the biggest advantage of reversing in at ~45 degrees rather than nose-first?',
        questionAr: 'ما الميزة الأساسية للدخول بالخلف (بزاوية ٤٥ درجة) عند الركن الموازي بين سيارتين؟',
        options: [
          { id: 'a', en: 'Front steering wheels pivot the nose cleanly into tight spaces matching the curb', ar: 'حرية حركة العجل الأمامي تسمح بإدخال المقدمة بسهولة ومحاذاة الرصيف في مساحة صغيرة' },
          { id: 'b', en: 'Rear tires lock automatically', ar: 'الإطارات الخلفية تقفل تلقائياً عند الرجوع' },
          { id: 'c', en: 'You no longer need side mirrors', ar: 'تلغي الحاجة لاستخدام المرايا الجانبية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Just like a forklift, trailing the non-steered rear axle first lets the steered front axle swing the nose flush.',
        explanationAr: 'توجيه المحور الأمامي أثناء دخول الخلفية يمنح زاوية التفاف أدق بكثير داخل المساحات الضيقة.',
      },
    ],
  },
  {
    id: 'exam-mechanics-diag',
    category: 'mechanics',
    titleEn: 'Mechanics, Electrical, Cooling & Brakes Test',
    titleAr: 'اختبار الميكانيكا والكهرباء والتبريد والفرامل',
    descriptionEn: 'Essential troubleshooting questions covering oil, alternator vs battery, overheating, ABS, and dashboard lights.',
    descriptionAr: 'أسئلة عملية عن مقاس الزيت، الدينامو والبطارية، ارتفاع الحرارة، نظام مانع الانغلاق ولمبات الأعطال.',
    passPercent: 80,
    estimatedMinutes: 4,
    questions: [
      {
        id: 'emd-1',
        questionEn: 'The red Coolant Temperature light comes ON in summer traffic. What is your FIRST safe priority?',
        questionAr: 'أضاءت لمبة حرارة المحرك الحمراء في زحام الصيف؛ ما التصرف الأول الصحيح؟',
        options: [
          { id: 'a', en: 'Pull over safely, shut off AC & engine, and NEVER open the hot radiator cap', ar: 'التوقف بأمان، إغلاق التكييف والمحرك، وعدم فتح غطاء الردياتير الساخن نهائياً' },
          { id: 'b', en: 'Immediately unscrew the radiator cap while boiling', ar: 'فك غطاء الردياتير فوراً لتنفيس البخار' },
          { id: 'c', en: 'Pour ice-cold water directly onto the hot engine block', ar: 'سكب مياه مثلجة مباشرة على جسم المحرك الساخن' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Opening a hot cap unleashes boiling steam burns, and cold water on hot metal can crack the cylinder block.',
        explanationAr: 'فتح الغطاء الساخن يسبب حروق بخار شديدة، والماء البارد على معدن ملتهب قد يشرخ كتلة المحرك.',
      },
      {
        id: 'emd-2',
        questionEn: 'While driving, the red battery warning icon lights up steadily. Which component likely stopped working?',
        questionAr: 'أثناء السير أضاءت لمبة البطارية الحمراء في التابلوه؛ ما الجزء الذي توقف عن العمل غالباً؟',
        options: [
          { id: 'a', en: 'The Alternator charging circuit or serpentine drive belt', ar: 'الدينامو أو سير المجموعة المسؤول عن شحن البطارية أثناء السير' },
          { id: 'b', en: 'Windshield washer pump', ar: 'طرمبة مياه المساحات' },
          { id: 'c', en: 'ABS wheel speed sensor', ar: 'حساس سرعة العجلات' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Once running, the alternator supplies 14.2V; the red battery light means the car is draining its reserve without recharging.',
        explanationAr: 'إضاءة اللمبة والسيارة دائرة تعني أن الدينامو لم يعد يشحن البطارية ويجب فحصه سريعاً.',
      },
      {
        id: 'emd-3',
        questionEn: 'Your foot feels rapid mechanical pulsing/vibration in the brake pedal during a sudden wet stop. Why?',
        questionAr: 'عند الفرملة المفاجئة على أسفلت رطب شعرت بنبض واهتزاز سريع في الدواسة، لماذا؟',
        options: [
          { id: 'a', en: 'ABS is modulating brake pressure to keep wheels rolling & steerable', ar: 'نظام منع الانغلاق يعمل ويمنع زحف العجلات لتحافظ على التوجيه' },
          { id: 'b', en: 'Your transmission failed completely', ar: 'الفتيس انكسر بالكامل' },
          { id: 'c', en: 'Release the brake immediately so tires lock', ar: 'يجب رفع قدمك فوراً عن الفرامل' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Keep steady firm pressure on the pedal while steering cleanly around the hazard—ABS pulsing is normal safety action.',
        explanationAr: 'استمر في الضغط بثبات ووجّه السيارة بعيداً عن الخطر، فهذا النبض هو عمل مانع الانغلاق السليم.',
      },
      {
        id: 'emd-4',
        questionEn: 'A 10A red fuse blows inside your fuse box. What rating MUST you replace it with?',
        questionAr: 'احترق فيوز بقيمة ١٠ أمبير في علبة الفيوزات؛ بماذا تستبدله؟',
        options: [
          { id: 'a', en: 'An identical 10A automotive fuse only', ar: 'بفيوز ١٠ أمبير مطابق تماماً فقط' },
          { id: 'b', en: 'A 30A fuse so it never blows again', ar: 'بفيوز ٣٠ أمبير حتى لا يحترق مرة أخرى' },
          { id: 'c', en: 'Wrapped aluminum foil around the pins', ar: 'بلف سلك نحاس أو ورق فويل مكانه' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Fuses protect wires from overheating and electrical fire; oversizing melts wiring insulation.',
        explanationAr: 'الفيوز صمام أمان لحماية الضفيرة من الحريق؛ زيادته عن القيمة المحددة يعرض السيارة لماس كهربائي.',
      },
      {
        id: 'emd-5',
        questionEn: 'If the RED Oil Pressure lamp lights up while cruising, how urgent is stopping?',
        questionAr: 'ما مدى خطورة إضاءة لمبة ضغط الزيت الحمراء أثناء القيادة؟',
        options: [
          { id: 'a', en: 'Extreme emergency: pull over and turn off engine within seconds', ar: 'طارئ جداً: يجب التوقف وإطفاء المحرك فوراً خلال ثوانٍ لتجنب تلفه' },
          { id: 'b', en: 'Safe to drive 200 km until next weekend', ar: 'آمن للسير ٢٠٠ كم حتى موعد الصيانة القادم' },
          { id: 'c', en: 'Means windshield washer fluid is empty', ar: 'يعني نقص مياه المساحات فقط' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Zero oil pressure strips engine bearings within moments; turn ignition off immediately and check dipstick.',
        explanationAr: 'انخفاض ضغط الزيت يسبب احتكاكاً وتآكلاً فورياً في أجزاء المحرك الداخلية.',
      },
    ],
  },
  {
    id: 'exam-moroor-mock',
    category: 'comprehensive',
    titleEn: 'Full Official Moroor Theory Mock Exam (20 Questions)',
    titleAr: 'الاختبار النظري الشامل للرخصة المصرية (٢٠ سؤالاً)',
    descriptionEn: 'Comprehensive 20-question Moroor simulation covering Egyptian Traffic Law No. 66, signs, speeds, vehicle controls & safety.',
    descriptionAr: 'نموذج امتحان كامل من ٢٠ سؤالاً يحاكي اختبار المرور المصري: علامات المرور، السرعات القانونية، الأولوية، الأعطال والأمان.',
    passPercent: 80,
    estimatedMinutes: 15,
    questions: [
      {
        id: 'emm-1',
        questionEn: 'Before shifting an automatic car from D to R, what is mandatory?',
        questionAr: 'ما الشرط الإجباري قبل نقل عصا الفتيس الأوتوماتيك من وضع القيادة إلى الرجوع للخلف؟',
        options: [
          { id: 'a', en: 'Vehicle must be 100% stationary with foot brake pressed', ar: 'توقف السيارة تماماً عن الحركة مع الضغط على الفرامل' },
          { id: 'b', en: 'Press gas pedal to 2,500 RPM first', ar: 'الضغط على البنزين أولاً' },
          { id: 'c', en: 'Engage hazard lights and steer left', ar: 'لف الدريكسيون أقصى اليسار' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Shifting directions while rolling shocks the transmission planetary gearset and clutch packs.',
        explanationAr: 'النقل أثناء حركة السيارة يسبب صدمة ميكانيكية تضر بتروس الفتيس.',
      },
      {
        id: 'emm-2',
        signCode: 'yield',
        questionEn: 'At a roundabout or yield triangle, which vehicle yields before entering?',
        questionAr: 'في الميادين أو عند علامة أفسح الطريق المقلوبة، من يجب أن يتوقف ويعطي الأولوية؟',
        options: [
          { id: 'a', en: 'Vehicles waiting outside to enter the roundabout', ar: 'السيارة القادمة من الخارج للدخول إلى الميدان' },
          { id: 'b', en: 'Vehicles already circulating inside the roundabout', ar: 'السيارة التي تدور بالفعل داخل الميدان' },
          { id: 'c', en: 'Ambulances with active sirens', ar: 'سيارات الإسعاف المشغلة للسرينة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Circulating traffic inside the roundabout holds continuous priority so the circle never gridlocks.',
        explanationAr: 'القادم من الخارج ينتظر خلو المسار داخل الميدان لمنع اختناق الحركة.',
      },
      {
        id: 'emm-3',
        questionEn: 'Where should engine oil sit on the dipstick when checked level and cold?',
        questionAr: 'أين يجب أن يقف أثر الزيت على مقاس الزيت عند الفحص والسيارة مستوية وباردة؟',
        options: [
          { id: 'a', en: 'Between the MIN and MAX marks', ar: 'بين علامتي الحد الأدنى والأقصى' },
          { id: 'b', en: 'Far above the MAX notch by 5 cm', ar: 'أعلى من الحد الأقصى بمقدار ٥ سم' },
          { id: 'c', en: 'Completely dry dipstick', ar: 'المقاس جاف تماماً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Both under-filling and over-filling harm engine lubrication and seals; keep oil squarely between MIN and MAX.',
        explanationAr: 'نقص الزيت يسبب تآكلاً وزيادته المفرطة تضر بالأويل سيل؛ القراءة السليمة بين علامتي الحد الأدنى والأقصى.',
      },
      {
        id: 'emm-4',
        questionEn: 'When should you check cold tire PSI pressure (e.g., 30–34 PSI per door placard)?',
        questionAr: 'متى يُقاس ويُضبط ضغط هواء الإطارات بدقة وفق ملصق باب السائق؟',
        options: [
          { id: 'a', en: 'When tires are cold before long fast highway trips', ar: 'عندما تكون الإطارات باردة قبل السفر أو في الصباح' },
          { id: 'b', en: 'Immediately after 2 hours at 120 km/h', ar: 'فوراً بعد ساعتين من السير على ١٢٠ كم/س' },
          { id: 'c', en: 'Only when the tire visually goes completely flat', ar: 'فقط عندما ينام الإطار على الأرض تماماً' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Driving heats air inside tires and raises pressure readings artificially by 3–5 PSI; measure cold.',
        explanationAr: 'سخونة الإطار أثناء السير ترفع ضغط الهواء مؤقتاً وتضلل القراءة، لذا يُضبط وهو بارد.',
      },
      {
        id: 'emm-5',
        questionEn: 'Which statement is TRUE about a solid Amber (Yellow) Check Engine light?',
        questionAr: 'ما التصرف الصحيح عند إضاءة لمبة فحص المحرك الصفراء بشكل ثابت (غير متقطع)؟',
        options: [
          { id: 'a', en: 'Drive gently without high RPM and get an OBD diagnostic scan soon', ar: 'القيادة بهدوء وفحص السيارة بجهاز كشف الأعطال في أقرب فرصة' },
          { id: 'b', en: 'Immediate explosion hazard—abandon the car in the middle of the lane', ar: 'ترك السيارة فوراً في وسط الطريق السريع' },
          { id: 'c', en: 'Pour windshield fluid into the oil cap', ar: 'إضافة مياه مساحات في فتحة الزيت' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Solid amber warns of an emissions/sensor fault needing prompt diagnostic check; flashing amber signals urgent misfire.',
        explanationAr: 'الأصفر الثابت تنبيه لفحص الحساسات قريباً دون ذعر، أما الوميض المستمر فيستدعي التوقف.',
      },
      {
        id: 'emm-6',
        questionEn: 'When starting a Manual car uphill without rolling backward, what works together with the gas pedal?',
        questionAr: 'للانطلاق بسيارة مانيوال على مطلع دون الرجوع للخلف، ما الطريقة الأصح؟',
        options: [
          { id: 'a', en: 'Hold handbrake/footbrake while raising clutch to bite point, then add gas & release', ar: 'تثبيت السيارة باليد أو الفرامل حتى الوصول لنقطة تعشيق الدبرياج ثم التزويد بالبنزين والتحرير' },
          { id: 'b', en: 'Put shifter in 5th gear', ar: 'وضع الغيار الخامس' },
          { id: 'c', en: 'Dump the clutch completely with zero throttle', ar: 'رفع الدبرياج فجأة بدون بنزين' },
        ],
        correctOptionId: 'a',
        explanationEn: 'The clutch bite point holds the vehicle forward against gravity as you release the brake smoothly.',
        explanationAr: 'نقطة العض في الدبرياج تمنع تراجع السيارة لحظة تحرير الفرامل والضغط على البنزين.',
      },
      {
        id: 'emm-7',
        signCode: 'mandatory_right',
        questionEn: 'What does a blue circular road sign with a white right arrow indicate?',
        questionAr: 'على ماذا تدل هذه اللوحة الدائرية الزرقاء وبداخلها سهم أبيض يتجه يميناً؟',
        options: [
          { id: 'a', en: 'Mandatory instruction: vehicles must proceed right', ar: 'علامة إلزامية: الاتجاه الإجباري نحو اليمين' },
          { id: 'b', en: 'No right turns allowed', ar: 'ممنوع الدوران يميناً' },
          { id: 'c', en: 'Slippery road ahead', ar: 'تحذير طريق زلق' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Blue circles dictate mandatory positive directions/rules, whereas red-bordered circles indicate prohibitions.',
        explanationAr: 'الدائرة الزرقاء تفيد الإلزام باتجاه معين، بينما الدائرة ذات الإطار الأحمر تفيد المنع.',
      },
      {
        id: 'emm-8',
        questionEn: 'During a highway tire blowout, what should you do FIRST?',
        questionAr: 'في حال انفجار إطار فجأة على طريق سريع، ما هو الإجراء الأول الأصح؟',
        options: [
          { id: 'a', en: 'Grip steering wheel firmly straight, ease off gas slowly—do NOT slam brakes', ar: 'امسك الدريكسيون بقوة بثبات في خط مستقيم، ارفع قدمك تدريجياً عن البنزين ولا تضغط فرامل بقوة' },
          { id: 'b', en: 'Slam brakes hard and spin wheel toward guardrail', ar: 'اكبس فرامل فجأة بأقصى قوة' },
          { id: 'c', en: 'Pull handbrake at 110 km/h', ar: 'ارفع فرامل اليد على سرعة ١١٠ كم/س' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Slamming brakes shifts weight violently onto the blown corner and spins the car; steady steering and coasting stabilize it.',
        explanationAr: 'الفرملة العنيفة تخل بتوازن السيارة؛ التماسك وتخفيف السرعة تدريجياً حتى الهدوء يحافظ على الاستقرار.',
      },
      {
        id: 'emm-9',
        questionEn: 'What liquid belongs in the car cooling radiator reservoir for daily protection?',
        questionAr: 'ما السائل المناسب لتزويد دورة التبريد والردياتير لحماية المحرك؟',
        options: [
          { id: 'a', en: 'Dedicated anti-rust colored coolant (matching manufacturer spec)', ar: 'مياه تبريد ملونة مخصصة مضادة للصدأ والغليان' },
          { id: 'b', en: 'Tap water mixed with kitchen salt', ar: 'مياه حنفية عادية دائماً' },
          { id: 'c', en: 'Windshield soapy washer fluid', ar: 'سائل صابون المساحات' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Proper coolant raises boiling point above 120°C and prevents internal aluminum corrosion & scale.',
        explanationAr: 'سائل التبريد المخصص يرفع درجة الغليان ويمنع الصدأ وتآكل طرمبة المياه والردياتير.',
      },
      {
        id: 'emm-10',
        questionEn: 'Why do mirrors alone not guarantee a safe lane change in sedans, hatchbacks, or SUVs?',
        questionAr: 'لماذا لا تكفي المرايا الجانبية والداخلية وحدها لضمان خلو المسار عند تغيير الحارة؟',
        options: [
          { id: 'a', en: 'Every car body has side/rear blind spots requiring a quick shoulder glance', ar: 'لوجود زوايا عمياء بجانب السيارة تحتاج نظرة كتف خاطفة للتأكد قبل الانتقال' },
          { id: 'b', en: 'Mirrors reverse colors at night', ar: 'لأن المرايا تعكس الألوان ليلاً' },
          { id: 'c', en: 'Turn signals block the mirror view', ar: 'لأن الإشارة تحجب الرؤية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Combining properly angled mirrors with a brief shoulder glance eliminates side-swipe lane collisions.',
        explanationAr: 'الجمع بين ضبط المرايا ونظرة الكتف السريعة يلغي احتمالية الصدام الجانبي.',
      },
      {
        id: 'emm-11',
        signCode: 'speed_100',
        questionEn: 'Under Egyptian traffic regulations, what is the standard speed limit for private cars on the Cairo–Alexandria Desert Road (unless posted otherwise)?',
        questionAr: 'ما السرعة القانونية القياسية للسيارات الملاكي على الطرق الصحراوية المصرية (مثل طريق الإسكندرية الصحراوي ما لم توجد لافتة أخرى)؟',
        options: [
          { id: 'a', en: '100 km/h (up to 120 km/h only where explicitly posted on modern expressways)', ar: '١٠٠ كم/س (وتصل لـ ١٢٠ كم/س فقط في القطاعات المصرح بها باللافتات)' },
          { id: 'b', en: '160 km/h unrestricted', ar: '١٦٠ كم/س بدون حد أقصى' },
          { id: 'c', en: '50 km/h maximum everywhere', ar: '٥٠ كم/س على كل الطرق الصحراوية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Egyptian desert highways default to 100 km/h for passenger vehicles (90 km/h on Cairo Ring Road & agricultural roads), with 120 km/h only where posted.',
        explanationAr: 'السرعة القياسية للطرق الصحراوية ١٠٠ كم/س، والطرق الزراعية والدائري ٩٠ كم/س، ما لم تحدد اللافتات ١٢٠ كم/س.',
      },
      {
        id: 'emm-12',
        signCode: 'no_overtaking',
        questionEn: 'Which overtaking maneuver is STRICTLY forbidden on a two-way road?',
        questionAr: 'متى يُحظر التجاوز (التخطي) نهائياً على طريق ذي اتجاهين؟',
        options: [
          { id: 'a', en: 'Over bridges, blind crests, curves, solid center lines, or pedestrian crossings', ar: 'فوق الكباري والمنحنيات العمياء والخط الأرضي المتصل وعند معابر المشاة' },
          { id: 'b', en: 'From the left lane when dotted line and clear view exist', ar: 'من اليسار عند وجود خط متقطع ورؤية واضحة تماماً' },
          { id: 'c', en: 'After checking mirrors and signaling left', ar: 'بعد فحص المرايا وإعطاء إشارة يسار' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Passing where oncoming traffic cannot be seen or across solid painted lines risks fatal head-on collisions.',
        explanationAr: 'التجاوز على الكباري والمنحنيات والخطوط المتصلة يعرضك للتصادم المواجه ومخالفة مرورية جسيمة.',
      },
      {
        id: 'emm-13',
        signCode: 'no_parking',
        questionEn: 'What is the difference between a single red slash sign (No Parking) and a red X sign (No Stopping)?',
        questionAr: 'ما الفرق الجوهري بين علامة الخط الواحد المائل (ممنوع الانتظار) وعلامة X (ممنوع التوقف نهائياً)؟',
        options: [
          { id: 'a', en: 'No Parking allows brief drop-off/pick-up; No Stopping forbids even pausing for 5 seconds', ar: 'ممنوع الانتظار يسمح بالنزول والركوب اللحظي؛ أما ممنوع التوقف فيمنع الوقوف تماماً ولو لثوانٍ' },
          { id: 'b', en: 'Both signs permit overnight parking', ar: 'كلاهما يسمح بالركن الليلي' },
          { id: 'c', en: 'Red X allows taxis and microbuses only', ar: 'علامة X تسمح بوقوف التاكسي فقط' },
        ],
        correctOptionId: 'a',
        explanationEn: 'A single diagonal red slash forbids parking/waiting; a double cross (X) strictly bans stopping at all.',
        explanationAr: 'الخط الواحد يمنع الركن فقط، بينما التقاطع X يحظر أي توقف حتى لتحميل أو تنزيل ركاب.',
      },
      {
        id: 'emm-14',
        questionEn: 'Where should a child under 7 years old sit in a private vehicle under Moroor safety rules?',
        questionAr: 'أين يُمنع قانونياً وآمنياً جلوس الأطفال دون سن السابعة داخل السيارة؟',
        options: [
          { id: 'a', en: 'Never in the front seat; seat them buckled in the rear seat', ar: 'ممنوع جلوسهم في المقعد الأمامي؛ يجب جلوسهم في المقعد الخلفي مع ربط الحزام' },
          { id: 'b', en: 'On the driver’s lap holding the steering wheel', ar: 'في حجر السائق أثناء القيادة' },
          { id: 'c', en: 'Standing between the two front seats', ar: 'واقفاً بين الكرسيين الأماميين' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Front airbags and sudden braking injure young children in front seats; Law 66 bars under-7s from front seating.',
        explanationAr: 'الوسائد الهوائية والفرملة المفاجئة تشكل خطراً قاتلاً على الطفل في المقعد الأمامي ويحظرها القانون.',
      },
      {
        id: 'emm-15',
        questionEn: 'Which mandatory safety equipment must be inside your vehicle trunk to pass Moroor inspection?',
        questionAr: 'ما هي التجهيزات الإلزامية المطلوب توافرها داخل السيارة لاجتياز فحص المرور؟',
        options: [
          { id: 'a', en: 'Valid fire extinguisher, reflective warning triangle, and first-aid kit', ar: 'طفاية حريق صالحة، مثلث تحذير عاكس، وحقيبة إسعافات أولية' },
          { id: 'b', en: 'Spare windshield wipers and subwoofer only', ar: 'مساحات احتياطية وسماعات صوت فقط' },
          { id: 'c', en: 'Tinted rear windshield film', ar: 'تظليل زجاج خلفي داكن' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Egyptian Moroor technical inspections require an in-date fire extinguisher, reflective triangle, and first-aid kit.',
        explanationAr: 'يشترط فحص المرور وجود طفاية حريق سارية ومثلث عاكس وشنطة إسعافات بحالة جيدة.',
      },
      {
        id: 'emm-16',
        signCode: 'warning_crossroads',
        questionEn: 'How far from a street corner or pedestrian crossing must you park so you do not block visibility?',
        questionAr: 'ما هي أقل مسافة أمان تقريبية يجب تركها قبل تقاطع الشوارع أو خطوط المشاة عند الركن؟',
        options: [
          { id: 'a', en: 'At least 5 meters clear from corners, crosswalks, and fire hydrants', ar: 'ترك ٥ أمتار على الأقل قبل التقاطع أو معبر المشاة أو حنفيات الحريق' },
          { id: 'b', en: '0.5 meters right on the curved sidewalk edge', ar: 'نصف متر ملاصق لناصية الرصيف' },
          { id: 'c', en: 'Double-parked beside another parked vehicle', ar: 'صف ثانٍ بجوار سيارة راكنة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Parking too close to corners blinds turning drivers to pedestrians and intersecting traffic.',
        explanationAr: 'الركن على ناصية التقاطع يحجب الرؤية عن السيارات والمارة ويعرّض السيارة للمخالفة والونش.',
      },
      {
        id: 'emm-17',
        questionEn: 'When driving through thick early-morning fog (Shaboora) on the highway, which lights should be ON?',
        questionAr: 'عند القيادة في الشبورة المائية الكثيفة صباحاً على الطرق السريعة، ما الإضاءة الصحيحة؟',
        options: [
          { id: 'a', en: 'Low-beam headlights + front/rear fog lamps (never high beams)', ar: 'الأنوار المنخفضة ومصابيح الشبورة فقط (وممنوع النور العالي المبهر)' },
          { id: 'b', en: 'High beams on full power with no headlights', ar: 'النور العالي المبهر فقط' },
          { id: 'c', en: 'Turn off all exterior lights completely', ar: 'إطفاء جميع أنوار السيارة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'High beams bounce off fog droplets creating a blinding white wall; low beams illuminate the road surface cleanly.',
        explanationAr: 'النور العالي ينعكس في قطرات الشبورة ويُضعف الرؤية، بينما النور المنخفض ومصابيح الشبورة توضح الطريق.',
      },
      {
        id: 'emm-18',
        questionEn: 'What does a continuous SOLID white or yellow center line between lanes mean?',
        questionAr: 'ماذا يعني وجود خط أرضي متصل (غير متقطع) بين الحارات أو في منتصف الطريق؟',
        options: [
          { id: 'a', en: 'Do NOT cross or overtake across the solid line', ar: 'ممنوع تماماً تخطي الخط أو التجاوز عبره' },
          { id: 'b', en: 'Recommended passing zone for fast cars', ar: 'منطقة مسموح فيها التجاوز السريع' },
          { id: 'c', en: 'Free U-turn area', ar: 'منطقة دوران مفتوحة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Solid pavement markings prohibit lane changes and overtaking where sight distance is unsafe.',
        explanationAr: 'الخط المتصل بمثابة حاجز قانوني يمنع الانتقال أو التخطي عبره.',
      },
      {
        id: 'emm-19',
        questionEn: 'If your car breaks down in a live highway lane at night, where should you place the reflective warning triangle?',
        questionAr: 'إذا تعطلت سيارتك على طريق سريع ليلاً، أين تضع مثلث الطوارئ العاكس؟',
        options: [
          { id: 'a', en: 'Pull off the lane if possible, switch on hazards, and place the triangle ~30–50m behind the car', ar: 'اركن أقصى اليمين، شغّل الانتظار الرباعي، وضع المثلث العاكس على بعد ٣٠ إلى ٥٠ متراً خلف السيارة' },
          { id: 'b', en: 'Hold the triangle inside the front windshield', ar: 'تثبيت المثلث داخل الزجاج الأمامي فقط' },
          { id: 'c', en: 'Stand directly behind the rear bumper waving without lights', ar: 'الوقوف خلف الإكصدام الخلفي مباشرة في الظلام' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Placing the reflective triangle 30–50 meters back gives approaching drivers sufficient reaction & braking time.',
        explanationAr: 'وضع المثلث على مسافة ٣٠-٥٠ متراً خلف السيارة يمنح السائقين القادمين وقتاً كافياً لتفاديك.',
      },
      {
        id: 'emm-20',
        questionEn: 'What is the penalty under Egyptian Traffic Law for holding and using a handheld mobile phone while driving?',
        questionAr: 'ما حكم استخدام الهاتف المحمول باليد أثناء القيادة في قانون المرور المصري؟',
        options: [
          { id: 'a', en: 'Illegal traffic offense fined by radar/officers and major cause of distraction crashes', ar: 'مخالفة مرورية صريحة تُرصد بالرادار والضباط وتعد من أخطر أسباب الحوادث' },
          { id: 'b', en: 'Allowed on highways over 90 km/h', ar: 'مسموح على الطرق السريعة فوق ٩٠ كم/س' },
          { id: 'c', en: 'Permitted when texting in moving traffic', ar: 'مسموح لكتابة الرسائل أثناء السير' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Looking at a phone for just 3 seconds at 80 km/h means driving 66+ meters completely blind.',
        explanationAr: 'التركيز في الهاتف ٣ ثوانٍ على سرعة ٨٠ كم/س يعني قطع نحو ٦٦ متراً وأنت لا ترى الطريق.',
      },
    ],
  },
];

export interface MoroorSignGuideItem {
  signCode: string;
  category: 'warning' | 'prohibitory' | 'mandatory' | 'priority' | 'guide';
  titleEn: string;
  titleAr: string;
  meaningEn: string;
  meaningAr: string;
  moroorRuleEn: string;
  moroorRuleAr: string;
}

export const MOROOR_SIGN_GUIDE_LIST: MoroorSignGuideItem[] = [
  { signCode: 'stop', category: 'prohibitory', titleEn: 'STOP Sign (Octagon)', titleAr: 'علامة قف (مثمن أحمر)', meaningEn: 'Full wheel stop at the intersection line before checking both ways.', meaningAr: 'توقف تام للعجلات عند خط التقاطع ولا تتحرك إلا بعد التأكد من خلو الطريق.', moroorRuleEn: 'Always tested on Moroor shapes exam: 8 sides = mandatory full halt.', moroorRuleAr: 'أساسي في امتحان المرور: الشكل الثماني يعني توقف كامل ١٠٠٪ وليس تهدئة فقط.' },
  { signCode: 'yield', category: 'priority', titleEn: 'Give Way / Yield', titleAr: 'أفسح الطريق (مثلث مقلوب)', meaningEn: 'Give legal right-of-way to main road or circulating roundabout vehicles.', meaningAr: 'أعطِ الأولوية الكاملة للسيارات المارة في الطريق الرئيسي أو داخل الميدان.', moroorRuleEn: 'Wait behind the dashed yield line until a safe gap opens.', moroorRuleAr: 'علامة المثلث المقلوب تعني التنازل عن الأولوية قبل دخول الميدان أو المحور.' },
  { signCode: 'no_entry', category: 'prohibitory', titleEn: 'No Entry', titleAr: 'ممنوع الدخول (مغلق)', meaningEn: 'Do not enter this street; one-way traffic flows toward you.', meaningAr: 'يمنع دخول الشارع نهائياً لأن السير فيه باتجاه معاكس نحوك.', moroorRuleEn: 'Entering against this sign risks head-on collision and license withdrawal.', moroorRuleAr: 'مخالفتها تعرضك للسير عكس الاتجاه وسحب الرخصة فوراً.' },
  { signCode: 'no_both_ways', category: 'prohibitory', titleEn: 'No Vehicles Both Ways', titleAr: 'ممنوع المرور في الاتجاهين', meaningEn: 'Closed to all motorized vehicles in both directions.', meaningAr: 'طريق مغلق أمام سير السيارات في الاتجاهين.', moroorRuleEn: 'White interior circle with red ring only.', moroorRuleAr: 'دائرة بيضاء فارغة بإطار أحمر تعني حظر سير المركبات.' },
  { signCode: 'no_uturn', category: 'prohibitory', titleEn: 'No U-Turn', titleAr: 'ممنوع الدوران للخلف', meaningEn: '180-degree U-turns are banned at this divider break.', meaningAr: 'يحظر عمل دوران كامل للخلف في هذه المنطقة.', moroorRuleEn: 'Proceed forward to the next blue U-turn sign.', moroorRuleAr: 'تابع السير للأمام حتى فتحة الدوران المصرح بها.' },
  { signCode: 'no_left', category: 'prohibitory', titleEn: 'No Left Turn', titleAr: 'ممنوع الانعطاف يساراً', meaningEn: 'Left turns are prohibited at the upcoming junction.', meaningAr: 'ممنوع كسر السيارة لليسار عند التقاطع القادم.', moroorRuleEn: 'Often paired with right-turn detour or roundabout.', moroorRuleAr: 'تُستخدم غالباً عند شوارع الاتجاه الواحد أو لمنع تكدس التقاطعات.' },
  { signCode: 'no_right', category: 'prohibitory', titleEn: 'No Right Turn', titleAr: 'ممنوع الانعطاف يميناً', meaningEn: 'Right turns are prohibited at this intersection.', meaningAr: 'يمنع الانعطاف ناحية اليمين في هذا التقاطع.', moroorRuleEn: 'Stay straight until the next authorized side turn.', moroorRuleAr: 'استمر للأمام ثم استخدم الشارع التالي المسموح.' },
  { signCode: 'no_overtaking', category: 'prohibitory', titleEn: 'No Overtaking', titleAr: 'ممنوع التجاوز (التخطي)', meaningEn: 'Passing another car ahead is prohibited (bridges, curves, poor visibility).', meaningAr: 'ممنوع تخطي السيارة التي أمامك بسبب كوبري أو منحنى أو عدم وضوح الرؤية.', moroorRuleEn: 'Keep in single file until the hazard clears.', moroorRuleAr: 'التزم بحارتك ولا تخرج للتجاوز حفاظاً على السلامة.' },
  { signCode: 'no_horn', category: 'prohibitory', titleEn: 'No Horn / Sound Warning', titleAr: 'ممنوع استخدام آلة التنبيه (الكلاكس)', meaningEn: 'Horn use is forbidden in this area (hospitals, schools, courts, quiet zones).', meaningAr: 'يحظر استخدام آلة التنبيه لحماية راحة المرضى والطلاب والمناطق السكنية.', moroorRuleEn: 'Strict ban near hospitals and schools day and night.', moroorRuleAr: 'مخالفة مرورية فورية في محيط المستشفيات والمدارس.' },
  { signCode: 'no_parking', category: 'prohibitory', titleEn: 'No Parking (Single Slash)', titleAr: 'ممنوع الانتظار (خط واحد)', meaningEn: 'Quick drop-off/pick-up OK, but leaving the vehicle parked is prohibited.', meaningAr: 'يسمح بالوقوف اللحظي لتنزيل راكب فقط، ويمنع ركن السيارة وتركها.', moroorRuleEn: 'Single diagonal slash forbids waiting/parking.', moroorRuleAr: 'الشرطة الواحدة تعني ممنوع الركن، وليس ممنوع التوقف اللحظي.' },
  { signCode: 'no_stopping', category: 'prohibitory', titleEn: 'No Stopping & No Waiting (X)', titleAr: 'ممنوع التوقف نهائياً (علامة المنع التام)', meaningEn: 'Zero stopping allowed—not even for 5 seconds to drop a passenger.', meaningAr: 'يمنع التوقف التام حتى لثوانٍ لتنزيل أو تحميل ركاب.', moroorRuleEn: 'Heavy fines and towing apply along red-X clearways.', moroorRuleAr: 'مخالفتها فورية بالونش أو الرادار لتعطيلها السيولة المرورية.' },
  { signCode: 'speed_60', category: 'prohibitory', titleEn: 'Max Speed 60 km/h', titleAr: 'الحد الأقصى للسرعة ٦٠', meaningEn: 'Do not exceed 60 km/h in this zone.', meaningAr: 'السرعة القصوى المسموحة هي ٦٠ كم/س.', moroorRuleEn: 'Standard Egyptian city speed limit unless posted otherwise.', moroorRuleAr: 'السرعة القياسية داخل المدن في مصر وتخضع للرادار.' },
  { signCode: 'speed_100', category: 'prohibitory', titleEn: 'Max Speed 100 km/h', titleAr: 'الحد الأقصى للسرعة ١٠٠', meaningEn: 'Do not exceed 100 km/h along this desert or highway sector.', meaningAr: 'السرعة القصوى المسموحة على هذا المحور أو الطريق الصحراوي هي ١٠٠ كم/س.', moroorRuleEn: 'Standard Egyptian desert highway limit for private cars.', moroorRuleAr: 'السرعة القصوى القياسية للملاكي على الطرق الصحراوية ما لم تحدد لافتة أخرى.' },
  { signCode: 'end_prohibition', category: 'prohibitory', titleEn: 'End of Previous Restrictions', titleAr: 'نهاية جميع الممنوعات السابقة', meaningEn: 'Ends prior speed limits, no-overtaking zones, or temporary prohibitions.', meaningAr: 'تنهي مفعول تحديد السرعة أو منع التخطي السابق وتعيد الطريق للحدود العامة.', moroorRuleEn: 'Applies immediately from this post onward.', moroorRuleAr: 'علامة بيضاء بخطوط سوداء مائلة تعني انتهاء التقييد المؤقت.' },
  { signCode: 'warning_curve', category: 'warning', titleEn: 'Sharp Curve Ahead', titleAr: 'تحذير: منحنى خطر', meaningEn: 'Road curves sharply ahead; slow down before turning.', meaningAr: 'منحنى حاد أمامك؛ خفض السرعة قبل الدخول فيه.', moroorRuleEn: 'Brake BEFORE the bend, accelerate gently exiting.', moroorRuleAr: 'اضغط الفرامل قبل دخول المنحنى لتتجنب زحف السيارة.' },
  { signCode: 'warning_narrows', category: 'warning', titleEn: 'Road Narrows Ahead', titleAr: 'تحذير: ضيق الطريق', meaningEn: 'Road width narrows ahead; cancel overtaking and merge calmly.', meaningAr: 'الطريق يضيق أمامك من الجانبين؛ امتنع عن التخطي وتدرج بأمان.', moroorRuleEn: 'Yield safely when passing bottlenecks.', moroorRuleAr: 'تنبّه قبل الكباري الضيقة أو مناطق التضييق المؤقتة.' },
  { signCode: 'warning_crossroads', category: 'warning', titleEn: 'Two-Way Traffic Ahead', titleAr: 'تحذير: طريق باتجاهين أمامك', meaningEn: 'One-way section ends; oncoming traffic now uses the opposite lane.', meaningAr: 'نهاية المسار الفردي وبداية حركة مرور قادمة في الاتجاه المعاكس.', moroorRuleEn: 'Keep strictly right and cancel unsafe passing.', moroorRuleAr: 'التزم بالحارة اليمنى واحذر السيارات القادمة في الاتجاه المقابل.' },
  { signCode: 'warning_lights', category: 'warning', titleEn: 'Traffic Lights Ahead', titleAr: 'تحذير: إشارات ضوئية قادمة', meaningEn: 'Signalized intersection ahead; prepare to brake smoothly on amber/red.', meaningAr: 'تقاطع محكوم بإشارة ضوئية أمامك؛ استعد للتهدئة والوقوف عند الإشارة الحمراء.', moroorRuleEn: 'Do not accelerate into a changing yellow light.', moroorRuleAr: 'خفف السرعة قبل التقاطع للاستعداد لتوقف آمن.' },
  { signCode: 'warning_bump', category: 'warning', titleEn: 'Speed Hump / Bump', titleAr: 'تحذير: مطب صناعي', meaningEn: 'Speed hump ahead; slow to 15–20 km/h and release brake right at contact.', meaningAr: 'مطب صناعي؛ هدئ لـ ٢٠ كم/س وارفع قدمك عن الفرامل لحظة صعود الإطار.', moroorRuleEn: 'Protects suspension shocks and front bumper lip.', moroorRuleAr: 'رفع الفرامل فوق المطب يخفف الحمل عن العفشة والمقصات.' },
  { signCode: 'warning_school', category: 'warning', titleEn: 'School / Children Crossing', titleAr: 'تحذير: منطقة مدارس وأطفال', meaningEn: 'School crossing zone; reduce speed drastically and watch curbs.', meaningAr: 'منطقة مدارس وعبور أطفال؛ سرعة بطيئة جداً واستعداد تام للتوقف.', moroorRuleEn: 'Strict speed enforcement and pedestrian priority.', moroorRuleAr: 'الأولوية المطلقة لعبور الطلاب والمشاة.' },
  { signCode: 'warning_pedestrian', category: 'warning', titleEn: 'Pedestrian Crossing Ahead', titleAr: 'تحذير: ممر عبور مشاة', meaningEn: 'Marked crosswalk ahead; yield immediately to pedestrians stepping onto road.', meaningAr: 'منطقة عبور مشاة أمامك؛ يجب التهدئة وإعطاء الأولوية لمن يعبر الطريق.', moroorRuleEn: 'Never overtake a car stopped at a pedestrian crossing.', moroorRuleAr: 'ممنوع تجاوز سيارة متوقفة أمام ممر المشاة.' },
  { signCode: 'warning_rail_crossing', category: 'warning', titleEn: 'Railway Level Crossing (Mazlaqan)', titleAr: 'تحذير: مزلقان سكة حديد', meaningEn: 'Train crossing ahead; obey bells/barriers and stop behind white line.', meaningAr: 'تقاطع مع سكة حديد؛ توقف خلف الخط تماماً عند سماع الجرس أو غلق الحاجز.', moroorRuleEn: 'Never race a closing barrier or cross when red lamps flash.', moroorRuleAr: 'مخالفة عبور المزلقان المغلق خطر قاتل وتسحب الرخصة فوراً.' },
  { signCode: 'warning_roadworks', category: 'warning', titleEn: 'Roadworks Ahead', titleAr: 'تحذير: أعمال صيانة وحفر', meaningEn: 'Workers, gravel, or lane shifts ahead.', meaningAr: 'أعمال طرق وصيانة وحفر أمامك؛ التزم بالحارة المفتوحة.', moroorRuleEn: 'Increase following gap around cones.', moroorRuleAr: 'اتبع الأقماع البرتقالية وحافظ على مسافة أمان أكبر.' },
  { signCode: 'warning_slippery', category: 'warning', titleEn: 'Slippery Road Hazard', titleAr: 'تحذير: طريق زلق', meaningEn: 'Wet, oily, or sandy surface ahead; brake early and steer smoothly.', meaningAr: 'سطح طريق قابل للانزلاق؛ تجنب الفرملة العنيفة أو كسر الدريكسيون.', moroorRuleEn: 'Double your 3-second following gap to 6 seconds.', moroorRuleAr: 'ضاعف مسافة الأمان إلى ٦ ثوانٍ على الطرق المبتلة.' },
  { signCode: 'mandatory_straight', category: 'mandatory', titleEn: 'Mandatory Straight Only', titleAr: 'إلزامي: السير للأمام فقط', meaningEn: 'Proceed straight only; turns are not allowed.', meaningAr: 'اتجاه إجباري للأمام فقط، وممنوع الانعطاف يميناً أو يساراً.', moroorRuleEn: 'Blue circle = mandatory legal command.', moroorRuleAr: 'كل علامة دائرية زرقاء هي أمر إلزامي واجب التنفيذ.' },
  { signCode: 'mandatory_right', category: 'mandatory', titleEn: 'Mandatory Right / Keep Right', titleAr: 'إلزامي: الاتجاه لليمين', meaningEn: 'All vehicles must turn right ahead.', meaningAr: 'إلزامي التوجه يميناً عند التقاطع أو التزام اليمين.', moroorRuleEn: 'Use right indicator early before turning.', moroorRuleAr: 'افتح إشارة اليمين مبكراً والتزم بالحارة اليمنى.' },
  { signCode: 'mandatory_left', category: 'mandatory', titleEn: 'Mandatory Left / Keep Left', titleAr: 'إلزامي: الاتجاه لليسار', meaningEn: 'All vehicles must turn left or pass left of divider.', meaningAr: 'إلزامي الاتجاه ناحية اليسار عند التقاطع أو الالتزام بالجانب الأيسر.', moroorRuleEn: 'Signal left early and keep lane alignment.', moroorRuleAr: 'أعطِ إشارة يسار مبكراً والتزم بالمسار المحدد.' },
  { signCode: 'roundabout', category: 'priority', titleEn: 'Roundabout (Midan)', titleAr: 'ميدان / دوار إجباري', meaningEn: 'Drive counter-clockwise around the center island; circulating traffic has priority.', meaningAr: 'الدوران عكس عقارب الساعة والأولوية لمن يدور بالفعل داخل الميدان.', moroorRuleEn: 'Signal right just prior to your chosen exit.', moroorRuleAr: 'راقب القادمين من اليسار داخل الميدان قبل الدخول.' },
  { signCode: 'one_way', category: 'guide', titleEn: 'One-Way Traffic Direction', titleAr: 'طريق اتجاه واحد', meaningEn: 'All lanes flow in the arrow direction only.', meaningAr: 'حركة السير في الشارع كله في نفس اتجاه السهم فقط.', moroorRuleEn: 'Expect cars using all lanes moving in one direction.', moroorRuleAr: 'دلائل مربعة زرقاء ترشدك لتنظيم السير داخل المدن.' },
  { signCode: 'parking_p', category: 'guide', titleEn: 'Parking Authorized (P)', titleAr: 'موقف انتظار سيارات مصرح به', meaningEn: 'Authorized parking bays ahead.', meaningAr: 'منطقة مخصصة ومصرح فيها بركن السيارات.', moroorRuleEn: 'Park cleanly inside bay lines.', moroorRuleAr: 'اركن بين الخطوط دون إغلاق مسار الخروج.' },
  { signCode: 'hospital_h', category: 'guide', titleEn: 'Hospital / Emergency Aid (H)', titleAr: 'مستشفى وإسعاف (حظر الكلاكس)', meaningEn: 'Hospital zone nearby; watch for ambulances and avoid using horn.', meaningAr: 'إرشاد لوجود مستشفى قريبة؛ أفسح لسيارات الإسعاف وامتنع عن آلة التنبيه.', moroorRuleEn: 'Yield immediately to any approaching ambulance.', moroorRuleAr: 'التزم بالهدوء التام وأفسح الطريق فوراً لسيارات الطوارئ.' },
];

export interface MoroorGuidelineItem {
  id: string;
  tagEn: string;
  tagAr: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  highlightEn: string;
  highlightAr: string;
}

export const MOROOR_OFFICIAL_GUIDELINES: MoroorGuidelineItem[] = [
  {
    id: 'guide-speeds',
    tagEn: 'Speed Limits',
    tagAr: 'حدود السرعة',
    titleEn: 'Official Egyptian Speed Limits (Law No. 66)',
    titleAr: 'السرعات القانونية في مصر (قانون المرور ٦٦)',
    summaryEn:
      'Private cars: 60 km/h inside cities, 90 km/h on Ring Road & agricultural roads, 100 km/h on desert highways (120 km/h only where explicitly posted).',
    summaryAr:
      'للملاكي: ٦٠ كم/س داخل المدن، ٩٠ كم/س على الدائري والطرق الزراعية، و١٠٠ كم/س على الصحراوي (وتصل ١٢٠ كم/س فقط عند وجود لافتة).',
    highlightEn: 'Speed cameras monitor intersections, bridges & desert axes 24/7.',
    highlightAr: 'الرادارات الحديثة ترصد السرعة والحزام واستخدام الهاتف على المحاور والمدن.',
  },
  {
    id: 'guide-priority',
    tagEn: 'Right-of-Way',
    tagAr: 'أولوية المرور',
    titleEn: 'Intersections, Roundabouts & Emergency Vehicles',
    titleAr: 'أولوية التقاطعات والميادين وسيارات الطوارئ',
    summaryEn:
      'Always yield to vehicles already circulating inside a roundabout, to traffic approaching from your right at unmarked equal junctions, and to pedestrians on crosswalks.',
    summaryAr:
      'الأولوية للسيارات التي تدور داخل الميدان، والقادم من اليمين في التقاطعات المتساوية، وللمشاة على ممرات العبور.',
    highlightEn: 'Ambulance, fire & police sirens have absolute priority—pull right calmly.',
    highlightAr: 'الإسعاف والمطافئ والشرطة لها الأولوية المطلقة؛ انحز يميناً ولا تسر ملاصقاً خلفها.',
  },
  {
    id: 'guide-documents',
    tagEn: 'Vehicle Kit',
    tagAr: 'التراخيص والتجهيز',
    titleEn: 'Mandatory Documents & Moroor Inspection Kit',
    titleAr: 'الأوراق والتجهيزات الإلزامية في كل سيارة',
    summaryEn:
      'Carry your valid driver’s license, vehicle registration card, valid safety triangle, in-date fire extinguisher, and first-aid kit at all times.',
    summaryAr:
      'احتفظ دائماً برخصة القيادة ورخصة التسيير السارية مع مثلث تحذير عاكس وطفاية حريق صالحة وحقيبة إسعافات.',
    highlightEn: 'Missing triangle or expired fire extinguisher fails Moroor inspection.',
    highlightAr: 'نقص المثلث العاكس أو انتهاء صلاحية طفاية الحريق يعرضك لمخالفة وعدم التجديد.',
  },
  {
    id: 'guide-fog-lights',
    tagEn: 'Visibility & Weather',
    tagAr: 'الشبورة والإضاءة',
    titleEn: 'Fog (Shaboora), Rain & Night Headlight Discipline',
    titleAr: 'القيادة الآمنة في الشبورة والمطر والليل',
    summaryEn:
      'Double following distance from 3 to 6 seconds in rain or fog. Use low beams and fog lamps only—high beams reflect off fog droplets and blind both you and oncoming cars.',
    summaryAr:
      'ضاعف مسافة الأمان لـ ٦ ثوانٍ في المطر والشبورة، واستخدم النور المنخفض ومصابيح الشبورة فقط وتجنب النور العالي المبهر.',
    highlightEn: 'Dip high beams immediately when approaching oncoming traffic or following closely.',
    highlightAr: 'اخفض النور العالي فوراً عند مواجهة سيارة قادمة أو السير خلف سيارة أخرى.',
  },
  {
    id: 'guide-overtaking',
    tagEn: 'Lane Discipline',
    tagAr: 'التجاوز والالتزام بالحارة',
    titleEn: 'Safe Overtaking & Solid Pavement Lines',
    titleAr: 'قواعد التخطي والخطوط الأرضية',
    summaryEn:
      'Never overtake across solid center lines, on bridges, blind crests, curves, or railway crossings. Always follow Mirror -> Signal -> Shoulder Check -> Smooth Merge.',
    summaryAr:
      'ممنوع التخطي فوق الكباري أو المنحنيات أو الخط المتصل أو المزلقانات، مع الالتزام دائماً بفحص المرايا والإشارة ونظرة الكتف.',
    highlightEn: 'Keep right lane for steady cruising and left lane strictly for passing.',
    highlightAr: 'التزم باليمين للسير المعتاد واترك الحارة اليسرى للتجاوز فقط.',
  },
  {
    id: 'guide-safety',
    tagEn: 'Cabin Safety',
    tagAr: 'حزام الأمان والهاتف',
    titleEn: 'Seatbelts, Under-7 Child Rule & No Handheld Phone',
    titleAr: 'ربط الحزام، سلامة الأطفال وحظر الهاتف',
    summaryEn:
      'Fasten front seatbelts before ignition, keep children under 7 years old safely seated in the rear row, and never hold a phone in your hand while driving.',
    summaryAr:
      'ربط حزام الأمان إجباري قبل التحرك، ويمنع قانونياً جلوس الأطفال أقل من ٧ سنوات بالمقعد الأمامي أو إمساك الهاتف أثناء القيادة.',
    highlightEn: '3 seconds looking at a phone at 80 km/h equals 66 meters driven blind.',
    highlightAr: 'النظر للهاتف ٣ ثوانٍ على سرعة ٨٠ كم/س يعني القيادة ٦٦ متراً بدون رؤية الطريق.',
  },
];



