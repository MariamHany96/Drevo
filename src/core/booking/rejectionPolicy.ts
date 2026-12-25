// Fines and compensation when a coach cancels. The server applies these amounts; the apps only show them.
export const REJECTION_REASONS_POLICY = [
  {
    id: 'mechanical_emergency',
    titleEn: 'Sudden Vehicle Breakdown / Dual Pedals Issue',
    titleAr: 'عطل ميكانيكي طارئ بالسيارة أو دواسات الأمان',
    penaltyEgp: 0,
    studentCompensationEgp: 100, // Drevo covers courtesy bonus
    requiresProof: true,
    proofInstructionsEn: 'Must submit photo of breakdown or workshop diagnostic invoice within 24 hours.',
    proofInstructionsAr: 'إرفاق صورة العطل أو فاتورة مركز الصيانة خلال ٢٤ ساعة لتجنب الغرامة.',
    allowedRematchImmediate: true,
  },
  {
    id: 'medical_emergency',
    titleEn: 'Certified Medical / Health Emergency',
    titleAr: 'ظرف صحي أو طارئ طبي مثبت',
    penaltyEgp: 0,
    studentCompensationEgp: 100,
    requiresProof: true,
    proofInstructionsEn: 'Medical report or clinic receipt required.',
    proofInstructionsAr: 'تقديم تقرير طبي أو روشتة طبية معتمدة.',
    allowedRematchImmediate: true,
  },
  {
    id: 'traffic_gridlock',
    titleEn: 'Severe Highway Closure / Road Accident Traffic',
    titleAr: 'إغلاق مروري تام بالطريق أو حادث مفاجئ',
    penaltyEgp: 0,
    studentCompensationEgp: 75,
    requiresProof: true,
    proofInstructionsEn: 'Verified against real-time Egyptian traffic police & Google Maps congestion telemetry.',
    proofInstructionsAr: 'يتم التدقيق والمطابقة آلياً مع تقارير الإدارة العامة للمرور.',
    allowedRematchImmediate: true,
  },
  {
    id: 'unexcused_conflict',
    titleEn: 'Unexcused / Schedule Overlap Cancellation (< 4 hours)',
    titleAr: 'اعتذار بدون عذر قهري / تعارض مواعيد (أقل من ٤ ساعات)',
    penaltyEgp: 150,
    studentCompensationEgp: 150, // Deducted directly from instructor and added to student
    requiresProof: false,
    proofInstructionsEn: 'Violation: 150 EGP fine deducted from coach wallet, credited to student, + 1 strike.',
    proofInstructionsAr: 'مخالفة معايير: خصم ١٥٠ ج.م غرامة من محفظة الكابتن وإضافتها لمحفظة الطالب كتعويض + إنذار.',
    allowedRematchImmediate: true,
  },
];
