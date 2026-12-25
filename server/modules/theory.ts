import { access, type Api } from '../http/router.ts';
const MOROOR_SIGNS_CATALOG = [
  { signCode: 'stop', category: 'prohibitory', titleEn: 'STOP Sign (Octagon)', titleAr: 'علامة قف (مثمن أحمر)', meaningEn: 'Full stop at the line; proceed only when intersecting road is completely clear.', meaningAr: 'توقف تام للعجلات عند الخط، ولا تتحرك إلا بعد خلو التقاطع تماماً.', moroorRuleEn: 'Unique 8-sided shape recognizable even if covered in mud or viewed from behind.', moroorRuleAr: 'شكلها الثماني الفريد يميزها عن كل العلامات في امتحان المرور، وتعني التوقف الكامل ١٠٠٪.' },
  { signCode: 'yield', category: 'priority', titleEn: 'Give Way / Yield', titleAr: 'أفسح الطريق (مثلث مقلوب)', meaningEn: 'Slow down and yield right-of-way to all traffic on the main road ahead.', meaningAr: 'هدّئ السرعة وأعطِ الأولوية للسيارات المارة في الطريق الرئيسي أو داخل الميدان.', moroorRuleEn: 'Inverted red-border triangle placed at roundabouts and highway merges.', moroorRuleAr: 'المثلث المقلوب دائماً يعني إعطاء الأولوية للغير (خصوصاً عند مداخل الميادين).' },
  { signCode: 'no_entry', category: 'prohibitory', titleEn: 'No Entry (Do Not Enter)', titleAr: 'ممنوع الدخول (مغلق)', meaningEn: 'Entry prohibited to all vehicles in this direction (one-way street exit).', meaningAr: 'يمنع دخول جميع المركبات من هذا الاتجاه لأن الشارع اتجاه واحد معاكس.', moroorRuleEn: 'Red circle with horizontal white bar.', moroorRuleAr: 'دائرة حمراء يتوسطها خط أبيض عرضي، ومخالفتها قد تؤدي لسحب الرخصة.' },
  { signCode: 'no_both_ways', category: 'prohibitory', titleEn: 'No Vehicles in Either Direction', titleAr: 'ممنوع المرور في الاتجاهين', meaningEn: 'Road closed to motorized traffic from both directions.', meaningAr: 'طريق مغلق أمام سير السيارات في الاتجاهين (مخصص للمشاة أو مغلق بالكامل).', moroorRuleEn: 'White circle bordered completely in red.', moroorRuleAr: 'دائرة بيضاء بإطار أحمر فارغة من الداخل تعني حظر المرور كلياً.' },
  { signCode: 'no_uturn', category: 'prohibitory', titleEn: 'No U-Turn', titleAr: 'ممنوع الدوران للخلف (U-Turn)', meaningEn: 'Making a 180-degree U-turn here is prohibited by traffic law.', meaningAr: 'يحظر تماماً عمل دوران للخلف في هذه النقطة لمنع إعاقة المسار المقابل.', moroorRuleEn: 'Continue to the next legal U-turn bay.', moroorRuleAr: 'تقدم حتى أقرب فتحة دوران مسموحة ومؤمنة بعلامة زرقاء.' },
  { signCode: 'no_left', category: 'prohibitory', titleEn: 'No Left Turn', titleAr: 'ممنوع الانعطاف يساراً', meaningEn: 'Left turns are banned at the upcoming intersection.', meaningAr: 'يمنع الاتجاه لليسار في التقاطع القادم.', moroorRuleEn: 'Check ahead for a roundabout or right-loop detour.', moroorRuleAr: 'دائرة حمراء بسهم يسار مشطوب تمنع الدوران يساراً عند الإشارة.' },
  { signCode: 'no_right', category: 'prohibitory', titleEn: 'No Right Turn', titleAr: 'ممنوع الانعطاف يميناً', meaningEn: 'Right turns are prohibited ahead (usually a one-way side street).', meaningAr: 'يمنع الاتجاه يميناً في التقاطع القادم.', moroorRuleEn: 'Keep straight and use the next authorized side turn.', moroorRuleAr: 'استمر في السير للأمام وابحث عن التحويلة التالية المسموحة.' },
  { signCode: 'no_overtaking', category: 'prohibitory', titleEn: 'No Overtaking', titleAr: 'ممنوع التجاوز (التخطي)', meaningEn: 'Passing the car ahead is forbidden due to blind crest, curve, or bridge.', meaningAr: 'يمنع تخطي السيارة التي أمامك لضعف الرؤية أو ضيق المسار.', moroorRuleEn: 'Red car on left beside black car on right inside red circle.', moroorRuleAr: 'تنتهي فقط عند علامة انتهاء المنع أو بعد زوال التقاطع الخطر.' },
  { signCode: 'no_horn', category: 'prohibitory', titleEn: 'No Horn / Sound Warning', titleAr: 'ممنوع استخدام آلة التنبيه (الكلاكس)', meaningEn: 'Horn use is forbidden in this area (hospitals, schools, courts, quiet zones).', meaningAr: 'يحظر استخدام آلة التنبيه لحماية راحة المرضى والطلاب والمناطق السكنية.', moroorRuleEn: 'Strict ban near hospitals and schools day and night.', moroorRuleAr: 'مخالفة مرورية فورية في محيط المستشفيات والمدارس.' },
  { signCode: 'no_parking', category: 'prohibitory', titleEn: 'No Parking (Waiting Prohibited)', titleAr: 'ممنوع الانتظار (الركن)', meaningEn: 'Brief passenger drop-off is allowed, but leaving the vehicle parked is prohibited.', meaningAr: 'يسمح بالتوقف اللحظي للركوب أو النزول فقط، ويمنع ركن السيارة وتركها.', moroorRuleEn: 'Blue circle with single red diagonal slash.', moroorRuleAr: 'خط واحد مائل يعني ممنوع الانتظار، وخطان متقاطعان (X) يعنيان ممنوع التوقف نهائياً.' },
  { signCode: 'no_stopping', category: 'prohibitory', titleEn: 'No Stopping or Standing (X)', titleAr: 'ممنوع التوقف والانتظار نهائياً', meaningEn: 'Strict clearway: you cannot stop even for a second to drop off passengers.', meaningAr: 'يمنع حتى التوقف اللحظي لتنزيل أو تحميل ركاب حفاظاً على السيولة المرورية.', moroorRuleEn: 'Blue circle with red X cross.', moroorRuleAr: 'علامة X تعني ممنوع الوقوف تماماً تحت أي ظرف (غير حالات الطوارئ القاهرة).' },
  { signCode: 'speed_60', category: 'prohibitory', titleEn: 'Maximum Speed Limit (60 km/h)', titleAr: 'الحد الأقصى للسرعة (٦٠ كم/س)', meaningEn: 'Do not exceed 60 km/h in this urban arterial zone.', meaningAr: 'أقصى سرعة مسموحة هي ٦٠ كم/س، وتجاوزها يسجل مخالفة رادار.', moroorRuleEn: 'Standard Egyptian city speed limit unless posted otherwise.', moroorRuleAr: 'السرعة القياسية داخل المدن في مصر وتخضع للرادار.' },
  { signCode: 'speed_100', category: 'prohibitory', titleEn: 'Max Speed 100 km/h', titleAr: 'الحد الأقصى للسرعة (١٠٠ كم/س)', meaningEn: 'Do not exceed 100 km/h along this desert or highway sector.', meaningAr: 'السرعة القصوى المسموحة على هذا المحور أو الطريق الصحراوي هي ١٠٠ كم/س.', moroorRuleEn: 'Standard Egyptian desert highway limit for private cars.', moroorRuleAr: 'السرعة القصوى القياسية للملاكي على الطرق الصحراوية ما لم تحدد لافتة أخرى.' },
  { signCode: 'end_prohibition', category: 'prohibitory', titleEn: 'End of Previous Restrictions', titleAr: 'نهاية جميع الممنوعات السابقة', meaningEn: 'Ends prior speed limits, no-overtaking zones, or temporary prohibitions.', meaningAr: 'تنهي مفعول تحديد السرعة أو منع التخطي السابق وتعيد الطريق للحدود العامة.', moroorRuleEn: 'Applies immediately from this post onward.', moroorRuleAr: 'علامة بيضاء بخطوط سوداء مائلة تعني انتهاء التقييد المؤقت.' },
  { signCode: 'warning_curve', category: 'warning', titleEn: 'Dangerous Curve Ahead', titleAr: 'تحذير: منحنى خطر يميناً', meaningEn: 'Reduce speed before entering the curve and hold your lane strictly.', meaningAr: 'خفف السرعة قبل دخول المنحنى والتزم بحارتك دون تجاوز.', moroorRuleEn: 'Brake BEFORE turning the steering wheel, never mid-corner.', moroorRuleAr: 'الفرملة والتهدئة تكون دائماً قبل دخول المنحنى وليس في منتصفه.' },
  { signCode: 'warning_narrows', category: 'warning', titleEn: 'Road Narrows Ahead', titleAr: 'تحذير: ضيق الطريق من الجانبين', meaningEn: 'Lanes pinch inward ahead; prepare to merge carefully and cancel passing.', meaningAr: 'الطريق يضيق من الجانبين أو أحد الجانبين، امنع التجاوز واستعد للتدرج.', moroorRuleEn: 'Yield safely if a car is already aligned slightly ahead.', moroorRuleAr: 'تحذر السائق قبل الكباري الضيقة أو الأعمال لتفادي الاحتكاك الجانبي.' },
  { signCode: 'warning_crossroads', category: 'warning', titleEn: 'Two-Way Traffic Ahead', titleAr: 'تحذير: طريق باتجاهين أمامك', meaningEn: 'One-way section ends; oncoming traffic now uses the opposite lane.', meaningAr: 'نهاية المسار الفردي وبداية حركة مرور قادمة في الاتجاه المعاكس.', moroorRuleEn: 'Keep strictly right and cancel unsafe passing.', moroorRuleAr: 'التزم بالحارة اليمنى واحذر السيارات القادمة في الاتجاه المقابل.' },
  { signCode: 'warning_lights', category: 'warning', titleEn: 'Traffic Lights Ahead', titleAr: 'تحذير: إشارات ضوئية قادمة', meaningEn: 'Signalized intersection ahead; prepare to brake smoothly on amber/red.', meaningAr: 'تقاطع محكوم بإشارة ضوئية أمامك؛ استعد للتهدئة والوقوف عند الإشارة الحمراء.', moroorRuleEn: 'Do not accelerate into a changing yellow light.', moroorRuleAr: 'خفف السرعة قبل التقاطع للاستعداد لتوقف آمن.' },
  { signCode: 'warning_bump', category: 'warning', titleEn: 'Speed Hump / Uneven Road', titleAr: 'تحذير: مطب صناعي / طريق غير مستوٍ', meaningEn: 'Slow smoothly down to ~15–20 km/h so suspension and tires stay safe.', meaningAr: 'هدئ السرعة مسبقاً لتجنب تلف المساعدين والمقصات وارتطام أسفل السيارة.', moroorRuleEn: 'Release the brake pedal right as tires roll over the crest of the bump.', moroorRuleAr: 'اكبح السرعة قبل المطب، ثم ارفع قدمك عن الفرامل لحظة عبور العجل فوق المطب.' },
  { signCode: 'warning_school', category: 'warning', titleEn: 'Children / School Crossing', titleAr: 'تحذير: منطقة مدارس وعبور أطفال', meaningEn: 'School zone ahead; drive extra slowly and stay ready to stop instantly.', meaningAr: 'منطقة مدارس وأطفال؛ التزم بأقصى درجات الحذر وخفض السرعة للاستعداد للتوقف المفاجئ.', moroorRuleEn: 'Children can step onto the roadway unpredictably.', moroorRuleAr: 'أولوية العبور المطلقة للأطفال والمشاة داخل مناطق المدارس.' },
  { signCode: 'warning_pedestrian', category: 'warning', titleEn: 'Pedestrian Crossing Ahead', titleAr: 'تحذير: ممر عبور مشاة', meaningEn: 'Marked crosswalk ahead; yield immediately to pedestrians stepping onto road.', meaningAr: 'منطقة عبور مشاة أمامك؛ يجب التهدئة وإعطاء الأولوية لمن يعبر الطريق.', moroorRuleEn: 'Never overtake a car stopped at a pedestrian crossing.', moroorRuleAr: 'ممنوع تجاوز سيارة متوقفة أمام ممر المشاة.' },
  { signCode: 'warning_rail_crossing', category: 'warning', titleEn: 'Railway Level Crossing (Mazlaqan)', titleAr: 'تحذير: مزلقان سكة حديد', meaningEn: 'Train crossing ahead; obey bells/barriers and stop behind white line.', meaningAr: 'تقاطع مع سكة حديد؛ توقف خلف الخط تماماً عند سماع الجرس أو غلق الحاجز.', moroorRuleEn: 'Never race a closing barrier or cross when red lamps flash.', moroorRuleAr: 'مخالفة عبور المزلقان المغلق خطر قاتل وتسحب الرخصة فوراً.' },
  { signCode: 'warning_roadworks', category: 'warning', titleEn: 'Roadworks & Maintenance Ahead', titleAr: 'تحذير: أعمال صيانة وحفر بالطريق', meaningEn: 'Active construction lane shifts or workers ahead—slow down and follow cones.', meaningAr: 'أعمال طرق وعمال صيانة؛ التزم بالسرعة البطيئة واتبع الأقماع التحذيرية.', moroorRuleEn: 'Watch for sudden uneven asphalt transitions and workers.', moroorRuleAr: 'انتبه لانتقالات الحارات المؤقتة والحصى غير المثبت على الطريق.' },
  { signCode: 'warning_slippery', category: 'warning', titleEn: 'Slippery Road Hazard', titleAr: 'تحذير: طريق زلق', meaningEn: 'Reduced tire grip ahead (rain, oil, sand). Double safety gap and avoid sharp braking.', meaningAr: 'الطريق قابل للانزلاق (أمطار أو رمال أو زيوت)؛ ضاعف مسافة الأمان وتجنب الفرامل المفاجئة.', moroorRuleEn: 'Gentle steering & early soft braking prevent hydroplaning skids.', moroorRuleAr: 'لا تكسر الدريكسيون بقوة ولا تضغط فرامل بعنف على الأسطح الزلقة.' },
  { signCode: 'mandatory_straight', category: 'mandatory', titleEn: 'Proceed Straight Only', titleAr: 'إلزامي: السير للأمام فقط', meaningEn: 'Turning left or right is prohibited; you must travel straight ahead.', meaningAr: 'إلزامي الاستمرار للأمام فقط، ويمنع الانعطاف يميناً أو يساراً.', moroorRuleEn: 'Solid blue circles always mandate the arrow direction shown.', moroorRuleAr: 'الدائرة الزرقاء تفيد الإلزام وليس مجرد الإرشاد.' },
  { signCode: 'mandatory_right', category: 'mandatory', titleEn: 'Mandatory Turn Right', titleAr: 'إلزامي: الاتجاه لليمين', meaningEn: 'All vehicles must turn right ahead (or keep right side of divider).', meaningAr: 'إلزامي الاتجاه ناحية اليمين أو التزام الحارة اليمنى.', moroorRuleEn: 'Blue arrow pointing right indicates mandatory direction.', moroorRuleAr: 'السهم داخل الدائرة الزرقاء يعني إلزامي السير في هذا الاتجاه.' },
  { signCode: 'mandatory_left', category: 'mandatory', titleEn: 'Mandatory Turn Left', titleAr: 'إلزامي: الاتجاه لليسار', meaningEn: 'All vehicles must turn left ahead or keep left of divider.', meaningAr: 'إلزامي الاتجاه ناحية اليسار عند التقاطع أو الالتزام بالجانب الأيسر.', moroorRuleEn: 'Signal left early and keep lane alignment.', moroorRuleAr: 'أعطِ إشارة يسار مبكراً والتزم بالمسار المحدد.' },
  { signCode: 'roundabout', category: 'priority', titleEn: 'Roundabout Ahead & Priority', titleAr: 'دوار / ميدان (أولوية للدوران)', meaningEn: 'Mandatory counter-clockwise flow around the island; yield to circulating cars.', meaningAr: 'دوران إلزامي عكس عقارب الساعة مع إعطاء الأولوية لمن بداخل الميدان.', moroorRuleEn: 'Signal right just before taking your exit off the circle.', moroorRuleAr: 'استخدم الإشارة اليمنى قبل خروجك من الميدان لتنبيه السيارات خلفك.' },
  { signCode: 'one_way', category: 'guide', titleEn: 'One-Way Street', titleAr: 'شارع باتجاه واحد', meaningEn: 'All traffic moves strictly in the direction of the white arrow inside blue square.', meaningAr: 'حركة السير في هذا الشارع في اتجاه واحد فقط كما يشير السهم.', moroorRuleEn: 'Square/rectangular blue signs provide helpful routing guidance.', moroorRuleAr: 'اللافتات المربعة أو المستطيلة الزرقاء علامات إرشادية تساعدك على التوجيه.' },
  { signCode: 'parking_p', category: 'guide', titleEn: 'Authorized Parking Area (P)', titleAr: 'موقف سيارات مسموح (P)', meaningEn: 'Designated safe parking bays authorized ahead.', meaningAr: 'مكان مخصص ومسموح فيه بركن وانتظار السيارات بشكل قانوني.', moroorRuleEn: 'Park cleanly between the painted lines without blocking exits.', moroorRuleAr: 'التزم بالركن داخل الخطوط المحددة دون إعاقة حركة الخروج.' },
  { signCode: 'hospital_h', category: 'guide', titleEn: 'Hospital / Emergency Aid (H)', titleAr: 'مستشفى وإسعاف (حظر الكلاكس)', meaningEn: 'Hospital zone nearby; watch for ambulances and avoid using horn.', meaningAr: 'إرشاد لوجود مستشفى قريبة؛ أفسح لسيارات الإسعاف وامتنع عن آلة التنبيه.', moroorRuleEn: 'Yield immediately to any approaching ambulance.', moroorRuleAr: 'التزم بالهدوء التام وأفسح الطريق فوراً لسيارات الطوارئ.' },
];

const MOROOR_THEORY_QUESTION_BANK = [
  // Traffic Signs (signs)
  {
    id: 'moroor-s1',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Priority & Shape Recognition',
    headingAr: 'علامات الأولوية والأشكال',
    signCode: 'stop',
    questionEn: 'When you see this octagon traffic sign at an intersection, what is legally required?',
    questionAr: 'عند رؤية هذه اللافتة الحمراء المثمنة الأضلاع عند التقاطع، ما المطلوب قانوناً؟',
    options: [
      { id: 'a', en: 'Come to a complete wheel stop before the stop line and yield', ar: 'التوقف التام والكامل للعجلات قبل خط التوقف وإعطاء الأولوية' },
      { id: 'b', en: 'Slow to 20 km/h and roll through if no horn sounds', ar: 'تهدئة السرعة لـ ٢٠ كم/س والمرور دون توقف' },
      { id: 'c', en: 'Stop only when traffic lights are green', ar: 'التوقف فقط عند الإشارة الخضراء' },
      { id: 'd', en: 'Speed up to clear the intersection rapidly', ar: 'الإسراع لإخلاء التقاطع سريعاً' },
    ],
    correctOptionId: 'a',
    explanationEn: 'The red octagon is reserved exclusively for STOP—all wheels must halt completely before checking both ways.',
    explanationAr: 'الشكل المثمن مخصص لعلامة قف؛ يلزم التوقف التام وفحص الطريق في الاتجاهين.',
  },
  {
    id: 'moroor-s2',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Right of Way · Yield',
    headingAr: 'أفسح الطريق والأولوية',
    signCode: 'yield',
    questionEn: 'What does an inverted red-bordered triangle sign command when merging onto a main axis or roundabout?',
    questionAr: 'ماذا يفرض عليك المثلث المقلوب ذو الإطار الأحمر عند الدخول إلى محور رئيسي أو ميدان؟',
    options: [
      { id: 'a', en: 'Yield right-of-way to vehicles already circulating or on the main road', ar: 'إعطاء الأولوية الكاملة للسيارات المارة بالطريق الرئيسي أو الدائرة بالميدان' },
      { id: 'b', en: 'Claim absolute right-of-way over main road cars', ar: 'لك الأولوية المطلقة أمام الطريق الرئيسي' },
      { id: 'c', en: 'Prohibited entry for passenger cars', ar: 'ممنوع دخول السيارات الملاكي' },
      { id: 'd', en: 'Minimum speed 80 km/h', ar: 'الحد الأدنى للسرعة ٨٠ كم/س' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Give Way / Yield requires slowing down and stopping if needed until main traffic passes safely.',
    explanationAr: 'علامة أفسح الطريق تلزمك بالتهدئة والانتظار حتى مرور السيارات صاحبة الأولوية.',
  },
  {
    id: 'moroor-s3',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Roundabout Circulation',
    headingAr: 'الدوار والميدان',
    signCode: 'roundabout',
    questionEn: 'Who holds legal priority at this blue circular roundabout sign in Egypt?',
    questionAr: 'لمن تكون الأولوية القانونية عند هذه اللوحة الدائرية الزرقاء (ميدان)؟',
    options: [
      { id: 'a', en: 'Vehicles already circulating inside the roundabout circle', ar: 'للسيارات الموجودة وتدور بالفعل داخل الميدان' },
      { id: 'b', en: 'Vehicles accelerating rapidly from side streets', ar: 'للسيارات القادمة مسرعة من الشوارع الجانبية' },
      { id: 'c', en: 'Whichever vehicle flashes high beams first', ar: 'لمن يضيء النور العالي أولاً' },
      { id: 'd', en: 'Always heavy trucks regardless of position', ar: 'للشاحنات الكبيرة دائماً' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Wait behind the yield line until circulating traffic inside the roundabout clears, and signal right before exiting.',
    explanationAr: 'تنتظر السيارات الداخلة حتى يخلو المسار للسيارات الدائرة داخل الميدان، مع إعطاء إشارة يمين قبل الخروج.',
  },
  {
    id: 'moroor-s4',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Parking vs Stopping',
    headingAr: 'ممنوع الانتظار مقابل التوقف',
    signCode: 'no_stopping',
    questionEn: 'What does a blue circular sign crossed by a red "X" strictly prohibit?',
    questionAr: 'ماذا تمنع هذه اللوحة الزرقاء المشطوبة بعلامة (X) حمراء؟',
    options: [
      { id: 'a', en: 'No stopping and no waiting at all—not even briefly to drop off a passenger', ar: 'ممنوع التوقف والانتظار نهائياً حتى لثوانٍ لتنزيل أو تحميل ركاب' },
      { id: 'b', en: 'Parking allowed for up to 15 minutes with hazard lights', ar: 'يسمح بالانتظار ١٥ دقيقة مع تشغيل الانتظار' },
      { id: 'c', en: 'End of speed restrictions', ar: 'نهاية تحديد السرعة' },
      { id: 'd', en: 'Mandatory parking on the left curb', ar: 'الركن الإجباري جهة اليسار' },
    ],
    correctOptionId: 'a',
    explanationEn: 'A red X forbids both parking AND brief stopping; a single red slash forbids parking only.',
    explanationAr: 'علامة X تحظر التوقف تماماً ولو للحظة، بينما الخط الواحد يمنع الركن مع السماح بالتنزيل السريع.',
  },
  {
    id: 'moroor-s5',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Railway Crossings',
    headingAr: 'مزلقانات السكة الحديد',
    signCode: 'warning_rail_crossing',
    questionEn: 'When approaching a railway crossing (Mazlaqan) indicated by this warning sign, what must you do if red lights flash?',
    questionAr: 'عند الاقتراب من مزلقان سكة حديد تحذر منه هذه اللوحة وبدأت الإشارة الحمراء أو الجرس، ما الواجب؟',
    options: [
      { id: 'a', en: 'Come to a full stop behind the stop line and wait until barriers open completely', ar: 'التوقف التام خلف خط الانتظار والانتظار حتى يفتح الحاجز بالكامل ويتوقف الإنذار' },
      { id: 'b', en: 'Cross quickly if you do not see the train headlights yet', ar: 'العبور سريعاً ما دام القطار غير ظاهر' },
      { id: 'c', en: 'Overtake stopped cars using the oncoming lane', ar: 'تخطي السيارات المتوقفة من الاتجاه المعاكس' },
      { id: 'd', en: 'Sound horn repeatedly and weave past the gate', ar: 'إطلاق الكلاكس وتجاوز الحاجز' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Crossing an active railway warning is extremely dangerous and carries severe Moroor license penalties.',
    explanationAr: 'تجاهل تحذير المزلقان يعرض الأرواح لخطر قاتل ويستوجب سحب الرخصة قانوناً.',
  },
  {
    id: 'moroor-s6',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Road Works & Hazards',
    headingAr: 'أعمال الطرق والحفر',
    signCode: 'warning_roadworks',
    questionEn: 'What hazard does this red-bordered triangle warn drivers about ahead?',
    questionAr: 'بماذا يحذر هذا المثلث ذو الإطار الأحمر السائقين أمامهم؟',
    options: [
      { id: 'a', en: 'Roadworks / construction zone with shifted lanes or workers ahead', ar: 'أعمال طرق وصيانة وحفر قد تتضمن تحويلات مرورية وعمالاً بالطريق' },
      { id: 'b', en: 'Toll gate free passage lane', ar: 'بوابة رسوم مجانية' },
      { id: 'c', en: 'Private mall parking exit', ar: 'مخرج جراج تجاري' },
      { id: 'd', en: 'Minimum speed 100 km/h enforced', ar: 'الحد الأدنى للسرعة ١٠٠ كم/س' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Triangle signs warn of upcoming hazards; slow down smoothly and obey cones and lane shifts.',
    explanationAr: 'المثلث الأحمر علامة تحذير مبكر تستدعي التهدئة والالتزام بالأقماع والتحويلة المؤقتة.',
  },
  {
    id: 'moroor-s7',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Slippery Surface',
    headingAr: 'طريق زلق',
    signCode: 'warning_slippery',
    questionEn: 'After seeing this warning sign on wet asphalt, what should you adjust immediately?',
    questionAr: 'عند ظهور هذه العلامة التحذيرية على طريق مبتل أو به رمال، كيف تعدل قيادتك فوراً؟',
    options: [
      { id: 'a', en: 'Double following distance and avoid abrupt braking or sharp steering', ar: 'مضاعفة مسافة الأمان وتجنب الفرملة المفاجئة أو لف الدريكسيون بعنف' },
      { id: 'b', en: 'Pull handbrake while cruising to dry rear pads', ar: 'شد فرامل اليد أثناء السير' },
      { id: 'c', en: 'Accelerate hard to clear the wet patch faster', ar: 'الضغط بقوة على البنزين لتخطي المنطقة سريعاً' },
      { id: 'd', en: 'Switch off low-beam headlights', ar: 'إطفاء الأنوار المنخفضة' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Reduced tire traction increases braking distance; smooth gentle inputs keep tires gripping.',
    explanationAr: 'انخفاض تماسك الإطارات يضاعف مسافة التوقف، لذا نحتاج هدوءاً في التوجيه والفرملة.',
  },
  {
    id: 'moroor-s8',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'End of Restrictions',
    headingAr: 'نهاية الممنوعات',
    signCode: 'end_prohibition',
    questionEn: 'What does this white circular sign with diagonal black stripes mean?',
    questionAr: 'إلى ماذا تشير هذه الدائرة البيضاء المخططة بخطوط سوداء مائلة؟',
    options: [
      { id: 'a', en: 'End of all earlier temporary speed or no-overtaking restrictions', ar: 'نهاية كافة المحظورات أو حدود السرعة المؤقتة السابقة' },
      { id: 'b', en: 'Pedestrian-only zone ahead', ar: 'منطقة للمشاة فقط' },
      { id: 'c', en: 'No entry in both directions', ar: 'ممنوع المرور في الاتجاهين' },
      { id: 'd', en: 'Mandatory U-turn immediately', ar: 'دوران إجباري للخلف' },
    ],
    correctOptionId: 'a',
    explanationEn: 'It cancels prior local speed/overtaking limits and restores standard national highway rules.',
    explanationAr: 'تنهي مفعول التحديد السابق للسرعة أو منع التجاوز ويعود الطريق لحدوده العامة.',
  },
  {
    id: 'moroor-s9',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Quiet Zones & Hospitals',
    headingAr: 'مناطق الهدوء والمستشفيات',
    signCode: 'no_horn',
    questionEn: 'Where must you strictly obey this No-Horn sign even if traffic slows ahead?',
    questionAr: 'أين يشتد حظر استخدام آلة التنبيه (الكلاكس) عند وجود هذه العلامة؟',
    options: [
      { id: 'a', en: 'Near hospitals, schools, courts, and residential areas day and night', ar: 'بجوار المستشفيات والمدارس والمحاكم والمناطق السكنية ليلاً ونهاراً' },
      { id: 'b', en: 'Only after midnight on desert roads', ar: 'بعد منتصف الليل على الصحراوي فقط' },
      { id: 'c', en: 'Only when driving electric cars', ar: 'للسيارات الكهربائية فقط' },
      { id: 'd', en: 'During sudden emergency danger avoidance', ar: 'عند تفادي خطر حادث وشيك فقط' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Horns are strictly banned around hospitals and schools except to prevent an imminent unavoidable crash.',
    explanationAr: 'يُمنع الكلاكس نهائياً أمام المستشفيات والمدارس حفاظاً على الهدوء، باستثناء تفادي خطر وشيك.',
  },
  {
    id: 'moroor-s10',
    source: 'moroor_verified_law66',
    category: 'signs',
    heading: 'Pedestrian Priority',
    headingAr: 'عبور المشاة',
    signCode: 'warning_pedestrian',
    questionEn: 'If a car ahead stops at this pedestrian crossing warning sign, what must you do?',
    questionAr: 'إذا توقفت سيارة أمامك عند علامة ممر عبور المشاة، ماذا يحظر عليك فعله؟',
    options: [
      { id: 'a', en: 'Stop smoothly beside/behind it and NEVER overtake across the crosswalk', ar: 'التوقف خلفها وإفساح الطريق للمشاة، وممنوع تماماً تجاوزها عند الممر' },
      { id: 'b', en: 'Swerve into the neighboring lane to pass quickly', ar: 'الانحراف للحارة المجاورة لتجاوزها بسرعة' },
      { id: 'c', en: 'Honk until pedestrians run across', ar: 'إطلاق الكلاكس لإجبار المشاة على الجري' },
      { id: 'd', en: 'Flash high beams and keep moving', ar: 'تشغيل النور العالي والاستمرار في السير' },
    ],
    correctOptionId: 'a',
    explanationEn: 'A stopped car may shield pedestrians currently walking across the adjacent lane.',
    explanationAr: 'تجاوز سيارة متوقفة أمام ممر المشاة قد يخفي عنك عابراً في اللحظة نفسها ويسبب حادثاً.',
  },

  // Road Rules (rules)
  {
    id: 'moroor-r1',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Speed Limits · Law No. 66',
    headingAr: 'حدود السرعة · قانون ٦٦',
    signCode: 'speed_60',
    questionEn: 'Under Egyptian Traffic Law No. 66, what are the standard speed limits for private passenger cars inside cities vs on the Cairo Ring Road?',
    questionAr: 'طبقاً لقانون المرور المصري، ما السرعة القانونية القياسية للملاكي داخل المدن مقارنة بالطريق الدائري؟',
    options: [
      { id: 'a', en: '60 km/h inside cities and 90 km/h on the Ring Road (unless posted otherwise)', ar: '٦٠ كم/س داخل المدن و٩٠ كم/س على الطريق الدائري (ما لم توضع لافتة مختلفة)' },
      { id: 'b', en: '90 km/h inside neighborhoods and 140 km/h on the Ring Road', ar: '٩٠ كم/س داخل الأحياء و١٤٠ كم/س على الدائري' },
      { id: 'c', en: '40 km/h everywhere across Egypt', ar: '٤٠ كم/س في جميع الطرق' },
      { id: 'd', en: '120 km/h inside residential streets', ar: '١٢٠ كم/س داخل الشوارع السكنية' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Egyptian Law 66 sets 60 km/h inside urban zones, 90 km/h on Ring Road & agricultural highways, and 100 km/h (up to 120 km/h where posted) on desert axes.',
    explanationAr: 'قانون المرور يحدد ٦٠ كم/س داخل المدن و٩٠ كم/س للدائري والزراعي و١٠٠ كم/س للصحراوي ما لم تشِر لافتة لـ ١٢٠ كم/س.',
  },
  {
    id: 'moroor-r2',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Fog & Night Lighting',
    headingAr: 'الشبورة والإضاءة الليلية',
    questionEn: 'When driving in dense morning fog (Shaboora) on Egyptian highways, which lights are safest and legal?',
    questionAr: 'عند القيادة في الشبورة المائية الكثيفة صباحاً على الطرق السريعة، أي إضاءة هي الآمنة والقانونية؟',
    options: [
      { id: 'a', en: 'Low-beam headlights and fog lamps only (never high beams)', ar: 'النور المنخفض ومصابيح الشبورة فقط، مع تجنب النور العالي المبهر' },
      { id: 'b', en: 'Full high-beam headlights to pierce further into fog', ar: 'النور العالي بأقصى قوة لاختراق الشبورة' },
      { id: 'c', en: 'All exterior lights OFF to avoid reflection', ar: 'إطفاء كل الأنوار الخارجية' },
      { id: 'd', en: 'Interior cabin dome light ON only', ar: 'إضاءة نور الصالون الداخلي فقط' },
    ],
    correctOptionId: 'a',
    explanationEn: 'High beams reflect straight off water droplets in fog and create a blinding white glare; use low beams + fog lights.',
    explanationAr: 'النور العالي ينعكس في قطرات الضباب ويحجب الرؤية، بينما النور المنخفض ومصابيح الشبورة تضيء الأسفلت.',
  },
  {
    id: 'moroor-r3',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Uncontrolled Intersections',
    headingAr: 'التقاطعات غير المنظمة',
    signCode: 'warning_crossroads',
    questionEn: 'At an unmarked intersection of two equal streets in Egypt, which vehicle holds legal right-of-way?',
    questionAr: 'في تقاطع شارعين متساويين بدون إشارات ضوئية أو لوحات أولوية في مصر، لمن تكون الأولوية؟',
    options: [
      { id: 'a', en: 'The vehicle approaching from your RIGHT', ar: 'للسيارة القادمة من جهة اليمين' },
      { id: 'b', en: 'The vehicle approaching from your LEFT', ar: 'للسيارة القادمة من جهة اليسار' },
      { id: 'c', en: 'The fastest or largest vehicle', ar: 'للسيارة الأسرع أو الأكبر حجماً' },
      { id: 'd', en: 'Whichever driver flashes headlights first', ar: 'لمن يضغط النور العالي أولاً' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Under right-hand traffic rules in Egypt, when signs and signals are absent on equal roads, give way to traffic from the right.',
    explanationAr: 'في نظام السير الأيمن، عند تساوي الشوارع وغياب الإشارات تكون الأولوية للقادم من اليمين.',
  },
  {
    id: 'moroor-r4',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Emergency Vehicles',
    headingAr: 'سيارات الطوارئ',
    signCode: 'hospital_h',
    questionEn: 'An ambulance approaches behind you with flashing beacons and active sirens. What must you do?',
    questionAr: 'اقتربت سيارة إسعاف خلفك بأضواء الطوارئ والسرينة. ما التصرف القانوني الملزم؟',
    options: [
      { id: 'a', en: 'Signal right, slow calmly, and clear the lane without following behind it', ar: 'افتح إشارة يمين، انحز بهدوء لإفساح المسار، ولا تسر خلفها لتخطي الزحام' },
      { id: 'b', en: 'Follow 2 meters behind the ambulance to pass red lights', ar: 'السير ملاصقاً خلف الإسعاف لتخطي الإشارات' },
      { id: 'c', en: 'Stay in the fast lane until your exit', ar: 'البقاء في الحارة السريعة حتى مخرجك' },
      { id: 'd', en: 'Stop abruptly in the middle of an intersection', ar: 'التوقف المفاجئ في منتصف التقاطع' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Emergency sirens demand prompt right-lane clearance; tailgating emergency vehicles is illegal and dangerous.',
    explanationAr: 'يجب إخلاء المسار فوراً لليمين، ويحظر قانوناً استغلال مسار الإسعاف بالسير خلفها.',
  },
  {
    id: 'moroor-r5',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Safe Following Gap',
    headingAr: 'مسافة الأمان',
    questionEn: 'On dry highway speeds, how do you verify a safe following gap behind the vehicle ahead?',
    questionAr: 'على الطرق السريعة الجافة، كيف تتأكد عملياً من ترك مسافة أمان كافية خلف السيارة أمامك؟',
    options: [
      { id: 'a', en: 'Count at least 3 full seconds after the car ahead passes a fixed lamppost (6 seconds in rain/fog)', ar: 'عدّ ٣ ثوانٍ كاملة بعد مرور السيارة أمامك بعمود إنارة ثابت (و٦ ثوانٍ في المطر أو الشبورة)' },
      { id: 'b', en: 'Leave only 1 meter so other cars cannot cut in', ar: 'ترك متر واحد فقط لمنع دخول أي سيارة' },
      { id: 'c', en: 'Match their bumper tightly at 100 km/h', ar: 'الالتصاق بالإكصدام الخلفي على سرعة ١٠٠ كم/س' },
      { id: 'd', en: 'Count 0.5 seconds at night', ar: 'نصف ثانية ليلاً فقط' },
    ],
    correctOptionId: 'a',
    explanationEn: 'The 3-second rule ensures enough human reaction time (~1.5s) plus stopping distance at any speed.',
    explanationAr: 'قاعدة الـ ٣ ثوانٍ تضمن مسافة تتناسب تلقائياً مع سرعتك لزمن رد الفعل والفرملة الآمنة.',
  },
  {
    id: 'moroor-r6',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Child & Cabin Safety',
    headingAr: 'حزام الأمان والأطفال',
    questionEn: 'Under Egyptian traffic regulations, where must children under 7 years old ride inside a passenger car?',
    questionAr: 'وفق قواعد المرور المصرية، أين يجب أن يجلس الأطفال دون سن السابعة داخل السيارة؟',
    options: [
      { id: 'a', en: 'In the rear seat buckled safely (never in the front passenger seat)', ar: 'في المقعد الخلفي مع تثبيتهم بأمان، ويُمنع جلوسهم في المقعد الأمامي' },
      { id: 'b', en: 'In the front seat without a belt', ar: 'في المقعد الأمامي بدون حزام' },
      { id: 'c', en: 'On the driver’s lap for better visibility', ar: 'في حجر السائق للرؤية' },
      { id: 'd', en: 'Standing between the front seats', ar: 'واقفاً بين المقعدين الأماميين' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Airbags deploy with explosive force designed for adults and severely injure children seated up front.',
    explanationAr: 'انفجار الوسادة الهوائية مصمم للبالغين وقد يصيب الطفل في المقعد الأمامي بإصابات خطيرة.',
  },
  {
    id: 'moroor-r7',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Overtaking Restrictions',
    headingAr: 'حظر التجاوز',
    signCode: 'no_overtaking',
    questionEn: 'Which road marking prohibits crossing into the next lane to overtake slower traffic?',
    questionAr: 'أي علامة أرضية تمنعك قانوناً من الخروج لتجاوز سيارة أبطأ؟',
    options: [
      { id: 'a', en: 'A continuous SOLID white or yellow center line', ar: 'الخط الأرضي المتصل (المستمر غير المتقطع) في المنتصف أو بين الحارات' },
      { id: 'b', en: 'Widely spaced broken dashed lines with clear forward sight', ar: 'الخطوط المتقطعة مع وضوح الرؤية أمامك' },
      { id: 'c', en: 'White lane reflector studs on a two-lane expressway', ar: 'عيون القطط على طريق ذي حارتين في نفس الاتجاه' },
      { id: 'd', en: 'Blue highway exit overhead board', ar: 'لوحة المخرج الزرقاء العلوية' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Solid pavement markings legally bar lane changes and passing where oncoming or curve hazards exist.',
    explanationAr: 'الخط المتصل بمثابة جدار قانوني يمنع العبور أو التخطي عبره تماماً.',
  },
  {
    id: 'moroor-r8',
    source: 'moroor_verified_law66',
    category: 'rules',
    heading: 'Parking Distances',
    headingAr: 'ممنوعات الركن القانونية',
    signCode: 'no_parking',
    questionEn: 'How far clear must you park from a street corner, intersection, or pedestrian crossing?',
    questionAr: 'ما أقل مسافة قانونية تقريبية يجب تركها عند الركن قبل ناصية التقاطع أو ممر المشاة؟',
    options: [
      { id: 'a', en: 'At least 5 meters so turning drivers and pedestrians have unobstructed visibility', ar: 'ترك ٥ أمتار على الأقل قبل التقاطع أو معبر المشاة لضمان وضوح الرؤية' },
      { id: 'b', en: 'Right on the corner edge touching the crosswalk', ar: 'مباشرة فوق خط المشاة وعلى الناصية' },
      { id: 'c', en: 'Double-parked beside any white sedan', ar: 'صف ثانٍ بجوار أي سيارة أخرى' },
      { id: 'd', en: 'Directly blocking a hospital emergency gate', ar: 'أمام بوابة طوارئ مستشفى' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Parking within 5 meters of corners hides pedestrians and oncoming cars, risking collision and towing.',
    explanationAr: 'الركن الملاصق للنواصي وممرات المشاة يحجب الرؤية ويعرّض السيارة للونش والمخالفة.',
  },

  // Car Safety & Faults (faults)
  {
    id: 'moroor-f1',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Battery vs Alternator',
    headingAr: 'البطارية مقابل الدينامو',
    questionEn: 'You turn the key and hear rapid clicking without the engine cranking over. What is the most likely fault?',
    questionAr: 'عند تدوير المفتاح تسمع صوت تكتكة سريعة دون دوران المارش، فما العطل الأرجح؟',
    options: [
      { id: 'a', en: 'Weak / discharged 12V battery or corroded loose battery terminal', ar: 'ضعف أو فراغ شحن البطارية ١٢ فولت أو تكلس وارتخاء كابلات الأقطاب' },
      { id: 'b', en: 'Low windshield washer water', ar: 'نقص مياه المساحات' },
      { id: 'c', en: 'Rear tire pressure is 31 PSI instead of 32 PSI', ar: 'انخفاض هواء الإطار الخلفي بدرجة واحدة' },
      { id: 'd', en: 'Dirty cabin AC air filter', ar: 'اتساخ فلتر هواء التكييف' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Rapid starter solenoid clicking indicates insufficient 12V cranking amperage from the battery.',
    explanationAr: 'التكتكة السريعة تعني أن البطارية لا تمد المارش بالتيار الكافي لتدوير المحرك.',
  },
  {
    id: 'moroor-f2',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Engine Overheating',
    headingAr: 'سخونة المحرك',
    questionEn: 'If your coolant gauge climbs into the RED overheat zone in traffic, what must you NEVER do?',
    questionAr: 'إذا ارتفع مؤشر الحرارة للمنطقة الحمراء في الزحام، ما التصرف القاتل الذي يجب منعه تماماً؟',
    options: [
      { id: 'a', en: 'Never unscrew the pressurized hot radiator cap while steam/boiling persists', ar: 'ممنوع فتح غطاء الردياتير أو قربة المياه والمحرك ساخن أو يتصاعد منه بخار' },
      { id: 'b', en: 'Never pull over safely onto the road shoulder', ar: 'ممنوع الوقوف بأمان على جانب الطريق' },
      { id: 'c', en: 'Never turn off the car AC compressor', ar: 'ممنوع إغلاق التكييف' },
      { id: 'd', en: 'Never switch on hazard warning flashers', ar: 'ممنوع تشغيل أضواء الانتظار' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Pressurized boiling coolant erupts as scalding steam if opened hot; shut off AC & engine and cool 30 minutes first.',
    explanationAr: 'اندفاع البخار والمياه المغلية تحت الضغط يسبب حروقاً بالغة؛ انتظر ٣٠ دقيقة حتى يبرد الموتور.',
  },
  {
    id: 'moroor-f3',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Red Oil Pressure Lamp',
    headingAr: 'لمبة ضغط الزيت الحمراء',
    questionEn: 'What does an illuminated RED oil-can warning symbol while driving demand immediately?',
    questionAr: 'ماذا يستلزم ظهور لمبة إبريق الزيت باللون الأحمر أثناء القيادة فوراً؟',
    options: [
      { id: 'a', en: 'Pull over within seconds, shut off engine immediately, and inspect dipstick after 5 minutes', ar: 'الوقوف فوراً خلال ثوانٍ وإطفاء المحرك تماماً وفحص مقاس الزيت بعد ٥ دقائق' },
      { id: 'b', en: 'Drive 40 km to your regular mechanic shop', ar: 'الاستمرار ٤٠ كم حتى الورشة المعتادة' },
      { id: 'c', en: 'Increase engine RPM to raise pressure', ar: 'تزويد البنزين لرفع الضغط' },
      { id: 'd', en: 'Ignore it if engine temperature is 90°C', ar: 'تجاهلها ما دامت الحرارة طبيعية' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Zero oil pressure destroys crankshaft bearings and pistons within seconds if the motor remains running.',
    explanationAr: 'انعدام ضغط الزيت يسبب احتكاكاً وتلفاً كاملاً للموتور خلال ثوانٍ معدودة.',
  },
  {
    id: 'moroor-f4',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'ABS Emergency Braking',
    headingAr: 'فرامل مانع الانغلاق ABS',
    questionEn: 'When your brake pedal pulses rapidly under your foot during a sudden wet stop, what is happening and how do you react?',
    questionAr: 'عند الشعور بنبض واهتزاز سريع تحت قدمك أثناء فرملة طارئة على أسفلت رطب، ماذا يعني ذلك وكيف تتصرف؟',
    options: [
      { id: 'a', en: 'ABS is working normally—keep pressing firmly and steer around obstacles without pumping', ar: 'نظام مانع الانغلاق يعمل بنجاح؛ استمر في الضغط بثبات ووجّه السيارة دون رفع قدمك' },
      { id: 'b', en: 'Brakes failed—release pedal and yank handbrake', ar: 'الفرامل تعطلت؛ ارفع قدمك واسحب فرامل اليد' },
      { id: 'c', en: 'Shift into Park while still rolling', ar: 'انقل الفتيس لوضع التوقف P أثناء السير' },
      { id: 'd', en: 'Pump the brake pedal rapidly like a 1970s car', ar: 'اضغط وارفع قدمك بشكل متقطع سريع' },
    ],
    correctOptionId: 'a',
    explanationEn: 'ABS modulates caliper pressure automatically up to 15x/sec so wheels keep steering instead of skidding.',
    explanationAr: 'هذا النبض الطبيعي يمنع انغلاق العجلات لتحافظ على التحكم في الدريكسيون أثناء الفرملة.',
  },
  {
    id: 'moroor-f5',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Highway Tire Blowout',
    headingAr: 'انفجار الإطار',
    questionEn: 'If a front tire bursts suddenly at 90 km/h on the highway, which immediate reaction keeps the car stable?',
    questionAr: 'إذا انفجر إطار أمامي فجأة على سرعة ٩٠ كم/س، ما التصرف الأصح للسيطرة على السيارة؟',
    options: [
      { id: 'a', en: 'Grip wheel straight with both hands, ease off gas smoothly (no hard braking), engage hazards & coast right', ar: 'إمساك الدريكسيون بثبات بكلتا اليدين ورفع القدم عن البنزين دون فرملة عنيفة وتشغيل الانتظار للوقوف يميناً' },
      { id: 'b', en: 'Slam brakes as hard as possible immediately', ar: 'الضغط بعنف على الفرامل فوراً بأقصى قوة' },
      { id: 'c', en: 'Pull the mechanical handbrake at 90 km/h', ar: 'رفع فرامل اليد على سرعة ٩٠ كم/س' },
      { id: 'd', en: 'Jerk the steering wheel sharply left', ar: 'لف الدريكسيون بقوة نحو اليسار' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Hard braking on a blown tire causes violent swerves; holding straight and coasting safely slows the car.',
    explanationAr: 'الفرملة المفاجئة تسبب انحرافاً حاداً، أما التماسك وتخفيف السرعة تدريجياً فيحافظ على اتزان السيارة.',
  },
  {
    id: 'moroor-f6',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Alternator Charging Light',
    headingAr: 'لمبة شحن الدينامو',
    questionEn: 'The red battery icon lights up and stays ON while you are cruising down the highway. What is failing?',
    questionAr: 'أضاءت لمبة البطارية الحمراء وبقيت مضاءة أثناء سيرك على الطريق، ما الذي توقف عن العمل؟',
    options: [
      { id: 'a', en: 'The alternator charging system (or broken serpentine belt) stopped recharging the battery', ar: 'توقف الدينامو عن الشحن أو انقطع سير المجموعة والسيارة تسحب الآن من مخزون البطارية فقط' },
      { id: 'b', en: 'Radiator cooling liquid is overfilled', ar: 'زيادة مياه الردياتير' },
      { id: 'c', en: 'Fuel cap is slightly loose', ar: 'غطاء التانك غير محكم' },
      { id: 'd', en: 'Wiper blades are worn out', ar: 'تآكل مساحات الزجاج' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Turn off non-essential electronics (AC, radio, heated seats) and reach service promptly before battery drains.',
    explanationAr: 'أغلق الأحمال غير الضرورية كالتكييف والكاسيت وتوجه لأقرب مركز صيانة قبل نفاذ شحن البطارية.',
  },
  {
    id: 'moroor-f7',
    source: 'moroor_verified_law66',
    category: 'faults',
    heading: 'Mandatory Moroor Kit',
    headingAr: 'تجهيزات الأمان بالشنطة',
    questionEn: 'Which three safety items must always be carried inside your vehicle to pass Moroor inspection and handle breakdowns?',
    questionAr: 'ما العناصر الثلاثة الإلزامية داخل كل سيارة لاجتياز الفحص والتعامل مع الطوارئ؟',
    options: [
      { id: 'a', en: 'In-date fire extinguisher, reflective warning triangle (placed 30–50m back), and first-aid kit', ar: 'طفاية حريق صالحة، مثلث تحذير عاكس (يوضع ٣٠-٥٠م خلف السيارة)، وشنطة إسعافات أولية' },
      { id: 'b', en: 'Extra car mats, subwoofer, and air freshener', ar: 'دواسات إضافية وسماعات ومعطر جو' },
      { id: 'c', en: 'Window tint spray and decorative plate frame', ar: 'سبراي تظليل وإطار لوحات' },
      { id: 'd', en: 'Only a phone charger cable', ar: 'شاحن هاتف فقط' },
    ],
    correctOptionId: 'a',
    explanationEn: 'Egyptian Moroor rules mandate a valid fire extinguisher, warning triangle, and first-aid kit inside every car.',
    explanationAr: 'قانون المرور يشترط وجود الطفاية السارية والمثلث العاكس وشنطة الإسعافات بصفة دائمة.',
  },
];

async function loadCachedExternalTheoryQuestions() {
  return { source: 'egyptian_moroor_verified', items: MOROOR_THEORY_QUESTION_BANK };
}


export function registerTheoryRoutes(api: Api) {
api.get('/api/theory/signs', access.public, (_req, res) => {
  res.json({ success: true, count: MOROOR_SIGNS_CATALOG.length, signs: MOROOR_SIGNS_CATALOG });
});

api.get('/api/theory/sign-recognition/quiz', access.public, (req, res) => {
  const limit = Math.min(12, Math.max(3, Number(req.query.limit) || 6));
  const categoryFilter = String(req.query.category || 'all').toLowerCase();
  const pool =
    categoryFilter === 'all'
      ? MOROOR_SIGNS_CATALOG
      : MOROOR_SIGNS_CATALOG.filter((s) => s.category === categoryFilter);
  const activePool = pool.length >= 4 ? pool : MOROOR_SIGNS_CATALOG;
  const picked = [...activePool].sort(() => Math.random() - 0.5).slice(0, limit);

  const challenges = picked.map((target, idx) => {
    const distractors = [...MOROOR_SIGNS_CATALOG]
      .filter((s) => s.signCode !== target.signCode)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    const options = [target, ...distractors]
      .sort(() => Math.random() - 0.5)
      .map((opt) => ({
        id: opt.signCode,
        titleEn: opt.titleEn,
        titleAr: opt.titleAr,
        meaningEn: opt.meaningEn,
        meaningAr: opt.meaningAr,
      }));
    return {
      id: `recog-${target.signCode}-${idx}`,
      signCode: target.signCode,
      category: target.category,
      questionEn: 'Identify this traffic sign and its official road rule:',
      questionAr: 'تعرّف على هذه الإشارة المرورية ومدلولها الصحيح:',
      correctOptionId: target.signCode,
      moroorRuleEn: target.moroorRuleEn,
      moroorRuleAr: target.moroorRuleAr,
      options,
    };
  });

  res.json({
    success: true,
    apiVersion: 'sign-recognition-v1',
    totalSignsInCatalog: MOROOR_SIGNS_CATALOG.length,
    challenges,
  });
});

api.post('/api/theory/sign-recognition/check', access.public, (req, res) => {
  const { signCode, selectedOptionCode, queryText } = req.body as {
    signCode?: string;
    selectedOptionCode?: string;
    queryText?: string;
  };

  let matched = signCode
    ? MOROOR_SIGNS_CATALOG.find((s) => s.signCode === signCode)
    : undefined;

  if (!matched && queryText) {
    const q = queryText.trim().toLowerCase();
    matched = MOROOR_SIGNS_CATALOG.find(
      (s) =>
        s.signCode.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.titleAr.toLowerCase().includes(q) ||
        s.meaningEn.toLowerCase().includes(q) ||
        s.meaningAr.toLowerCase().includes(q)
    );
  }

  if (!matched) {
    return res.status(404).json({
      success: false,
      recognized: false,
      error: 'Traffic sign could not be matched in the Moroor sign registry.',
      errorAr: 'لم يتم التعرف على الإشارة ضمن سجل الإشارات المرورية.',
    });
  }

  const isCorrect = selectedOptionCode ? selectedOptionCode === matched.signCode : true;
  res.json({
    success: true,
    recognized: true,
    isCorrect,
    confidence: selectedOptionCode ? (isCorrect ? 1.0 : 0.0) : 0.98,
    sign: matched,
    explanationEn: matched.moroorRuleEn,
    explanationAr: matched.moroorRuleAr,
  });
});

api.get('/api/theory/questions', access.public, async (req, res) => {
  const category = String(req.query.category || 'all').toLowerCase();
  const limit = Math.min(20, Math.max(4, Number(req.query.limit) || 10));
  const { source, items } = await loadCachedExternalTheoryQuestions();

  let pool = items;
  if (category === 'signs') {
    const withSigns = items.filter((q) => q.category === 'signs' && 'signCode' in q && Boolean(q.signCode));
    pool = withSigns.length > 0 ? withSigns : items.filter((q) => q.category === 'signs');
  } else if (category === 'faults') {
    pool = items.filter((q) => q.category === 'faults');
  } else if (category === 'rules') {
    pool = items.filter((q) => q.category === 'rules');
  }

  if (pool.length === 0) pool = items;

  const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, limit);
  res.json({
    success: true,
    source,
    totalCatalogSize: items.length,
    category,
    questions: shuffled,
  });
});

// Register Multi-Tenant Training Center & Partner Routes
}
