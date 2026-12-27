/** Well-known meeting places in Cairo, sent with one press. */
export const CHAT_PLACES = [
  { nameAr: 'فندق دوسيت ثري دي - بوابة ٢', nameEn: 'Dusit Thani Hotel - Gate 2', lat: 30.0195, lng: 31.4285 },
  { nameAr: 'سيتي ستارز - بوابة ٤ (عمر بن الخطاب)', nameEn: 'City Stars - Gate 4', lat: 30.0732, lng: 31.3458 },
  { nameAr: 'محطة مترو الأهرام - الكوربة', nameEn: 'Al-Ahram Metro Station - Korba', lat: 30.0911, lng: 31.3262 },
  { nameAr: 'مول العرب - بوابة ٣ (محور ٢٦ يوليو)', nameEn: 'Mall of Arabia - Gate 3', lat: 30.0074, lng: 30.9734 },
  { nameAr: 'شارع التسعين أمام كازيون ماركت', nameEn: '90th St in front of Kazyon', lat: 30.0245, lng: 31.439 },
];
/** Answers sent with one press. The one about the car is for coaches, who have one, and the question about it for students. */
export const CHAT_QUICK_ANSWERS = [
  { text: 'chat.quickArrived', type: 'arrival_notice' }, { text: 'chat.quickOnMyWay', type: 'text' }, { text: 'chat.quickCar', type: 'arrival_notice', only: 'coach' }, { text: 'chat.quickAskCar', type: 'text', only: 'student' }, { text: 'chat.quickWaiting', type: 'text' },
] as const;
