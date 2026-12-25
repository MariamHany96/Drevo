import type { Gender, Instructor } from '../types';

export type InstructorGenderFilter = 'all' | Gender;

const FEMALE_NAME_HINTS = [
  'sarah',
  'sara',
  'dina',
  'salma',
  'mariam',
  'nour',
  'aya',
  'heba',
  'mai',
  'fatma',
  'hana',
  'yasmine',
  'mona',
  'nadia',
  'amina',
  'eman',
  'reem',
  'rana',
  'lama',
  'سارة',
  'ساره',
  'دينا',
  'سلمى',
  'مريم',
  'نور',
  'آية',
  'هبة',
  'فاطمة',
  'ياسمين',
  'منى',
  'مدربة',
];

const FEMALE_NAME_HINT_SET = new Set(FEMALE_NAME_HINTS);

export function resolveInstructorGender(
  inst: Pick<Instructor, 'gender' | 'name' | 'nameAr' | 'badges'>
): Gender {
  if (inst.gender === 'female' || inst.gender === 'male') {
    return inst.gender;
  }

  const haystack = [inst.name, inst.nameAr, ...(inst.badges || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const tokens = haystack
    .split(/[^a-z\u0600-\u06FF]+/i)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.includes('female') || tokens.some((tok) => FEMALE_NAME_HINT_SET.has(tok))) {
    return 'female';
  }

  return 'male';
}

/**
 * Gender Filter Policy:
 * - Default ('all'): show ALL coaches assigned to the student's area(s).
 * - When the user explicitly filters by 'male' or 'female', match that gender strictly.
 */
export function doesInstructorMatchGenderPolicy(
  inst: Pick<Instructor, 'gender' | 'name' | 'nameAr' | 'badges'>,
  _studentGender?: Gender | '' | null,
  requestedFilter: InstructorGenderFilter = 'all'
): boolean {
  if (requestedFilter === 'male' || requestedFilter === 'female') {
    const coachGender = resolveInstructorGender(inst);
    return coachGender === requestedFilter;
  }

  return true;
}
