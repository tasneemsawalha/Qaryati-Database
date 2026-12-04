import type { EntryKind, NameType, Role, Village } from './api/types';
import { getLang } from './prefs';

/** A label in both interface languages. */
export type Bi = { ar: string; en: string };
/** Returns the label in the current interface language. */
export const L = (label: Bi | undefined, fallback = '') =>
  label ? label[getLang()] : fallback;

export const ROLE_LABEL: Record<Role, Bi> = {
  READER: { ar: 'قارئ', en: 'Reader' },
  EDITOR: { ar: 'محرر', en: 'Editor' },
  VERIFIER: { ar: 'مدقق', en: 'Verifier' },
  ADMIN: { ar: 'مسؤول', en: 'Admin' },
};

export const KIND_LABEL: Record<EntryKind, Bi> = {
  EVENT: { ar: 'أحداث تاريخية', en: 'Historical events' },
  LANDMARK: { ar: 'معالم', en: 'Landmarks' },
  HERITAGE: { ar: 'تراث وثقافة', en: 'Heritage & culture' },
  ECONOMY: { ar: 'زراعة واقتصاد', en: 'Farming & economy' },
  FACILITY: { ar: 'مرافق عامة', en: 'Public facilities' },
};

export const KIND_SINGULAR: Record<EntryKind, Bi> = {
  EVENT: { ar: 'حدث', en: 'event' },
  LANDMARK: { ar: 'معلم', en: 'landmark' },
  HERITAGE: { ar: 'عنصر تراثي', en: 'heritage item' },
  ECONOMY: { ar: 'نشاط اقتصادي', en: 'economic activity' },
  FACILITY: { ar: 'مرفق', en: 'facility' },
};

export const NAME_TYPE_LABEL: Record<NameType, Bi> = {
  ALTERNATIVE: { ar: 'اسم بديل', en: 'Alternative name' },
  TRANSLITERATION: { ar: 'تهجئة لاتينية', en: 'Latin spelling' },
  FORMER: { ar: 'اسم سابق', en: 'Former name' },
  HISTORICAL: { ar: 'اسم تاريخي', en: 'Historical name' },
};

export const RELATION_LABEL: Record<'NEARBY' | 'BORDERS' | 'PART_OF', Bi> = {
  NEARBY: { ar: 'قريبة', en: 'nearby' },
  BORDERS: { ar: 'مجاورة (حدود)', en: 'shares a border' },
  PART_OF: { ar: 'تتبع لـ', en: 'part of' },
};

export const ACTION_LABEL: Record<string, Bi> = {
  CREATE: { ar: 'إنشاء', en: 'Created' },
  UPDATE: { ar: 'تعديل', en: 'Updated' },
  VERIFY: { ar: 'توثيق', en: 'Verified' },
  DELETE: { ar: 'حذف', en: 'Deleted' },
  ROLE_CHANGE: { ar: 'تغيير صلاحية', en: 'Role change' },
};

export const ENTITY_LABEL: Record<string, Bi> = {
  Village: { ar: 'القرية', en: 'Village' },
  PopulationRecord: { ar: 'سجل سكان', en: 'Population record' },
  KnowledgeEntry: { ar: 'مدخل معرفي', en: 'Knowledge entry' },
  population: { ar: 'سجل سكان', en: 'Population record' },
  entries: { ar: 'مدخل معرفي', en: 'Knowledge entry' },
  User: { ar: 'مستخدم', en: 'User' },
};

/** Governorates as stored in the database (Arabic), with English display names. */
export const GOVERNORATE_EN: Record<string, string> = {
  القدس: 'Jerusalem',
  'رام الله والبيرة': 'Ramallah & al-Bireh',
  نابلس: 'Nablus',
  الخليل: 'Hebron',
  'بيت لحم': 'Bethlehem',
  جنين: 'Jenin',
  طولكرم: 'Tulkarm',
  قلقيلية: 'Qalqilya',
  سلفيت: 'Salfit',
  طوباس: 'Tubas',
  'أريحا والأغوار': 'Jericho & al-Aghwar',
  غزة: 'Gaza',
  'شمال غزة': 'North Gaza',
  'دير البلح': 'Deir al-Balah',
  خانيونس: 'Khan Yunis',
  رفح: 'Rafah',
};
export const GOVERNORATES = Object.keys(GOVERNORATE_EN);
export const govName = (g: string) =>
  getLang() === 'en' ? (GOVERNORATE_EN[g] ?? g) : g;

/** Village display name in the interface language (English falls back to Arabic). */
export const villageName = (v: Pick<Village, 'arabicName' | 'englishName'>) =>
  getLang() === 'en' ? v.englishName || v.arabicName : v.arabicName;
/** The other-language name, shown as a subtitle. */
export const villageAltName = (
  v: Pick<Village, 'arabicName' | 'englishName'>,
) =>
  getLang() === 'en' ? (v.englishName ? v.arabicName : null) : v.englishName;

const locale = () => (getLang() === 'ar' ? 'ar-EG' : 'en-US');
export const fmtNumber = (n: number) => n.toLocaleString(locale());
export const fmtCompact = (n: number) =>
  n.toLocaleString(locale(), { notation: 'compact', maximumFractionDigits: 1 });
export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString(locale(), {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/**
 * Arabic noun form after a number: 3–10 take the plural, 11 and up the
 * singular; 1 and 2 are written as words.
 */
export function arCount(
  n: number,
  one: string,
  two: string,
  few: string,
  many: string,
) {
  if (n === 1) return one;
  if (n === 2) return two;
  const mod = n % 100;
  return `${fmtNumber(n)} ${mod >= 3 && mod <= 10 ? few : many}`;
}
export const enCount = (n: number, singular: string, plural: string) =>
  `${fmtNumber(n)} ${n === 1 ? singular : plural}`;

/** "17 villages" in the interface language. */
export const countVillages = (n: number) =>
  getLang() === 'ar'
    ? arCount(n, 'قرية واحدة', 'قريتان', 'قرى', 'قرية')
    : enCount(n, 'village', 'villages');
/** Label shown under a big number: "قرى" for 3–10, otherwise "قرية". */
export const unitLabel = (
  n: number,
  arFew: string,
  arMany: string,
  enOne: string,
  enMany: string,
) =>
  getLang() === 'ar'
    ? n % 100 >= 3 && n % 100 <= 10
      ? arFew
      : arMany
    : n === 1
      ? enOne
      : enMany;
