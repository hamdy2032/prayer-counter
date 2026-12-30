/**
 * quran.js — Quran data module for عداد الصلاة
 * Handles ayah-of-the-day/week, surah list, surah data, reflection notes,
 * and reading-position bookmarks. All functions work offline via localStorage cache.
 */

/* ==========================================================
   Fallback single verses (exported constants)
   ========================================================== */
export const FALLBACK_AYAH_OF_DAY = {
  surah: 53, ayah: 31,
  text: 'وَلِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ لِيَجْزِيَ الَّذِينَ أَسَاءُوا بِمَا عَمِلُوا وَيَجْزِيَ الَّذِينَ أَحْسَنُوا بِالْحُسْنَى',
  meaning: 'ولله وحده ما في السموات وما في الأرض، يجزي المسيئين بأعمالهم ويثيب المحسنين بالجنة.',
  surahNameAr: 'النجم',
  ref: '٣١:٥٣'
};

export const FALLBACK_AYAH_OF_WEEK = {
  surah: 2, ayah: 185,
  text: 'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ وَبَيِّنَاتٍ مِّنَ الْهُدَىٰ وَالْفُرْقَانِ ۚ فَمَن شَهِدَ مِنكُمُ الشَّهْرَ فَلْيَصُمْهُ',
  meaning: 'شهر رمضان الذي أُنزل فيه القرآن هدايةً للناس وبيانًا للحق من الباطل.',
  surahNameAr: 'البقرة',
  ref: '١٨٥:٢'
};

/* ==========================================================
   Curated verse pools
   ========================================================== */
const DAILY_AYAH_POOL = [
  { surah: 1,  ayah: 1,  text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', meaning: 'بسم الله الرحمن الرحيم — نبدأ بذكر الله كل عمل.', surahNameAr: 'الفاتحة', ref: '١:١' },
  { surah: 2,  ayah: 255, text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ', meaning: 'الله وحده لا إله إلا هو، الحي الذي لا يموت، القيوم الذي يقوم بأمر خلقه.', surahNameAr: 'البقرة', ref: '٢٥٥:٢' },
  { surah: 3,  ayah: 185, text: 'كُلُّ نَفْسٍ ذَائِقَةُ الْمَوْتِ ۗ وَإِنَّمَا تُوَفَّوْنَ أُجُورَكُمْ يَوْمَ الْقِيَامَةِ', meaning: 'كل إنسان سيموت لا محالة، وإنما تُوفَّون جزاء أعمالكم كاملاً يوم القيامة.', surahNameAr: 'آل عمران', ref: '١٨٥:٣' },
  { surah: 4,  ayah: 36,  text: 'وَاعْبُدُوا اللَّهَ وَلَا تُشْرِكُوا بِهِ شَيْئًا ۖ وَبِالْوَالِدَيْنِ إِحْسَانًا', meaning: 'اعبدوا الله وحده ولا تجعلوا معه شريكاً، وأحسنوا إلى الوالدين.', surahNameAr: 'النساء', ref: '٣٦:٤' },
  { surah: 17, ayah: 9,  text: 'إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ وَيُبَشِّرُ الْمُؤْمِنِينَ', meaning: 'إن هذا القرآن يرشد إلى الطريق الأسلم والأفضل ويبشر المؤمنين بالثواب العظيم.', surahNameAr: 'الإسراء', ref: '٩:١٧' },
  { surah: 18, ayah: 10, text: 'إِذْ أَوَى الْفِتْيَةُ إِلَى الْكَهْفِ فَقَالُوا رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً', meaning: 'حين لجأ الشباب المؤمنون إلى الكهف فرارًا بدينهم ودعوا ربهم أن يرحمهم.', surahNameAr: 'الكهف', ref: '١٠:١٨' },
  { surah: 36, ayah: 82, text: 'إِنَّمَا أَمْرُهُ إِذَا أَرَادَ شَيْئًا أَن يَقُولَ لَهُ كُن فَيَكُونُ', meaning: 'شأن الله إذا أراد شيئاً أن يقول له كن فيكون بلا تأخير ولا عناء.', surahNameAr: 'يس', ref: '٨٢:٣٦' },
  { surah: 39, ayah: 53, text: 'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ', meaning: 'قل يا محمد لعبادي الذين أذنبوا: لا تيأسوا من رحمة الله فإنه يغفر الذنوب جميعاً.', surahNameAr: 'الزمر', ref: '٥٣:٣٩' },
  { surah: 49, ayah: 13, text: 'يَا أَيُّهَا النَّاسُ إِنَّا خَلَقْنَاكُم مِّن ذَكَرٍ وَأُنثَىٰ وَجَعَلْنَاكُمْ شُعُوبًا وَقَبَائِلَ لِتَعَارَفُوا', meaning: 'أيها الناس خلقناكم من آدم وحواء وجعلناكم شعوباً وقبائل لتتعارفوا لا لتتفاخروا.', surahNameAr: 'الحجرات', ref: '١٣:٤٩' },
  { surah: 53, ayah: 31, text: 'وَلِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ لِيَجْزِيَ الَّذِينَ أَسَاءُوا بِمَا عَمِلُوا', meaning: 'ولله وحده ما في السموات وما في الأرض، يجزي المسيئين ويثيب المحسنين.', surahNameAr: 'النجم', ref: '٣١:٥٣' },
  { surah: 55, ayah: 13, text: 'فَبِأَيِّ آلَاءِ رَبِّكُمَا تُكَذِّبَانِ', meaning: 'فبأي نعم ربكما أيها الثقلان تكذبان وتجحدان؟', surahNameAr: 'الرحمن', ref: '١٣:٥٥' },
  { surah: 67, ayah: 1,  text: 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', meaning: 'تعالى وتعظَّم الذي بيده السلطان المطلق وهو قادر على كل شيء لا يعجزه شيء.', surahNameAr: 'الملك', ref: '١:٦٧' },
  { surah: 93, ayah: 11, text: 'وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ', meaning: 'وأما نعمة ربك عليك فحدِّث بها واشكر، فإن التحديث بالنعمة شكر.', surahNameAr: 'الضحى', ref: '١١:٩٣' },
  { surah: 112, ayah: 1, text: 'قُلْ هُوَ اللَّهُ أَحَدٌ', meaning: 'قل يا محمد: هو الله الواحد الذي لا شريك له ولا ند ولا مثيل.', surahNameAr: 'الإخلاص', ref: '١:١١٢' },
  { surah: 94, ayah: 5,  text: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا', meaning: 'إن مع كل ضيق وشدة فرجاً ويسراً، فلا تيأس فإن الله مع الصابرين.', surahNameAr: 'الشرح', ref: '٥:٩٤' }
];

const WEEKLY_AYAH_POOL = [
  { surah: 2,   ayah: 185, text: 'شَهْرُ رَمَضَانَ الَّذِي أُنزِلَ فِيهِ الْقُرْآنُ هُدًى لِّلنَّاسِ', meaning: 'شهر رمضان الذي أُنزل فيه القرآن هدايةً للناس وبيانًا للحق من الباطل.', surahNameAr: 'البقرة', ref: '١٨٥:٢' },
  { surah: 2,   ayah: 286, text: 'لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا', meaning: 'الله لا يكلف أحداً فوق طاقته، بل يكلف كل نفس بقدر ما تطيق.', surahNameAr: 'البقرة', ref: '٢٨٦:٢' },
  { surah: 3,   ayah: 200, text: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اصْبِرُوا وَصَابِرُوا وَرَابِطُوا', meaning: 'يا أيها المؤمنون اصبروا على الطاعات وجاهدوا أنفسكم وكونوا مستعدين.', surahNameAr: 'آل عمران', ref: '٢٠٠:٣' },
  { surah: 13,  ayah: 28,  text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ', meaning: 'اعلم أن القلوب لا تجد راحتها وسكينتها إلا بذكر الله وتلاوة كتابه.', surahNameAr: 'الرعد', ref: '٢٨:١٣' },
  { surah: 14,  ayah: 7,   text: 'لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ', meaning: 'لئن شكرتم نعمتي لأزيدنكم منها، ومن كفر فعذابي شديد.', surahNameAr: 'إبراهيم', ref: '٧:١٤' },
  { surah: 65,  ayah: 3,   text: 'وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', meaning: 'من يفوض أمره إلى الله ويثق به فهو كافيه وناصره في جميع أموره.', surahNameAr: 'الطلاق', ref: '٣:٦٥' },
  { surah: 94,  ayah: 6,   text: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا', meaning: 'وإن مع الشدة فرجاً آخر، فكرر البشرى بالتيسير لعظم أهميتها.', surahNameAr: 'الشرح', ref: '٦:٩٤' },
  { surah: 103, ayah: 3,   text: 'إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ', meaning: 'إلا الذين آمنوا وعملوا الصالحات وأوصوا بعضهم بالحق وبالصبر على أذى الناس.', surahNameAr: 'العصر', ref: '٣:١٠٣' }
];

/* ==========================================================
   Day / Week deterministic selection
   ========================================================== */

/** Returns the ISO week number (1-53) for a given Date. */
function getISOWeekNumber(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

/** Returns the day-of-year (1-365/366) for a given Date. */
function getDayOfYear(date) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start;
  return Math.floor(diff / 86400000);
}

/**
 * Returns today's ayah from the curated daily pool, deterministic by day-of-year.
 * @param {Date} [date]
 * @returns {{ surah, ayah, text, meaning, surahNameAr, ref }}
 */
export function getDailyAyah(date = new Date()) {
  const idx = getDayOfYear(date) % DAILY_AYAH_POOL.length;
  return DAILY_AYAH_POOL[idx];
}

/**
 * Returns this week's ayah from the curated weekly pool, deterministic by ISO week number.
 * @param {Date} [date]
 * @returns {{ surah, ayah, text, meaning, surahNameAr, ref }}
 */
export function getWeeklyAyah(date = new Date()) {
  const idx = getISOWeekNumber(date) % WEEKLY_AYAH_POOL.length;
  return WEEKLY_AYAH_POOL[idx];
}

/* ==========================================================
   API helpers
   ========================================================== */

/**
 * Fetch a single ayah text from alquran.cloud (Uthmani edition).
 * Caches result in localStorage as `pc_ayah_{surah}_{ayah}`.
 * Returns the verse text string, or null on failure.
 * @param {number} surahNum
 * @param {number} ayahNum
 * @returns {Promise<string|null>}
 */
export async function fetchAyahFromApi(surahNum, ayahNum) {
  const cacheKey = `pc_ayah_${surahNum}_${ayahNum}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return cached;
  } catch { /* ignore */ }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://api.alquran.cloud/v1/ayah/${surahNum}:${ayahNum}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    const text = json?.data?.text;
    if (text) {
      try { localStorage.setItem(cacheKey, text); } catch { /* quota */ }
      return text;
    }
  } catch { /* network / abort */ }
  return null;
}

/**
 * Fetch the full surah list from alquran.cloud.
 * Caches in localStorage as `pc_surah_list`.
 * Falls back to SURAH_LIST_FALLBACK if offline or on error.
 * @returns {Promise<Array<{ number, name, englishName, numberOfAyahs, revelationType }>>}
 */
export async function fetchSurahList() {
  const cacheKey = 'pc_surah_list';
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length === 114) return parsed;
    }
  } catch { /* ignore */ }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch('https://api.alquran.cloud/v1/surah', { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const list = json?.data;
      if (Array.isArray(list) && list.length > 0) {
        try { localStorage.setItem(cacheKey, JSON.stringify(list)); } catch { /* quota */ }
        return list;
      }
    }
  } catch { /* network / abort */ }

  return SURAH_LIST_FALLBACK;
}

/**
 * Fetch the complete text of a surah for a given edition.
 * Supported editions: 'quran-uthmani', 'ar-tafsir-ibn-kathir', 'ar-tafsir-al-qurtubi', 'ar-muyassar'
 * Caches in localStorage as `pc_surah_{surahNum}_{edition}`.
 * Returns array of { numberInSurah, text }, or empty array on failure.
 * @param {number} surahNum
 * @param {string} edition
 * @returns {Promise<Array<{ numberInSurah: number, text: string }>>}
 */
export async function fetchSurahData(surahNum, edition = 'quran-uthmani') {
  const cacheKey = `pc_surah_${surahNum}_${edition}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch { /* ignore */ }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNum}/${edition}`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      const ayahs = json?.data?.ayahs;
      if (Array.isArray(ayahs) && ayahs.length > 0) {
        const result = ayahs.map((a) => ({
          numberInSurah: a.numberInSurah,
          text: a.text
        }));
        try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch { /* quota */ }
        return result;
      }
    }
  } catch { /* network / abort */ }
  return [];
}

/**
 * Returns surah metadata from the cached surah list (or fallback).
 * @param {number} surahNum
 * @returns {{ number, name, numberOfAyahs, revelationType } | undefined}
 */
export function getSurahMeta(surahNum) {
  try {
    const cached = localStorage.getItem('pc_surah_list');
    if (cached) {
      const list = JSON.parse(cached);
      return list.find((s) => s.number === surahNum);
    }
  } catch { /* ignore */ }
  return SURAH_LIST_FALLBACK.find((s) => s.number === surahNum);
}

/* ==========================================================
   Reflection Notes
   ========================================================== */
const REFLECTIONS_KEY = 'pc_reflections';

function loadReflections() {
  try {
    const raw = localStorage.getItem(REFLECTIONS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveReflections(data) {
  try {
    localStorage.setItem(REFLECTIONS_KEY, JSON.stringify(data));
  } catch { /* quota */ }
}

/**
 * Save a personal reflection note for a verse.
 * @param {number} surahNum
 * @param {number} ayahNum
 * @param {string} text
 */
export function saveReflectionNote(surahNum, ayahNum, text) {
  const data = loadReflections();
  data[`${surahNum}_${ayahNum}`] = { text, savedAt: new Date().toISOString() };
  saveReflections(data);
}

/**
 * Retrieve a personal reflection note for a verse.
 * @param {number} surahNum
 * @param {number} ayahNum
 * @returns {string}
 */
export function getReflectionNote(surahNum, ayahNum) {
  const data = loadReflections();
  return data[`${surahNum}_${ayahNum}`]?.text || '';
}

/* ==========================================================
   Reading Position Bookmark
   ========================================================== */
const LAST_SURAH_KEY = 'pc_last_surah';

/**
 * Save the last opened surah and its scroll percentage.
 * @param {number} surahNum
 * @param {number} scrollPct  0–100
 */
export function saveLastOpenedSurah(surahNum, scrollPct = 0) {
  try {
    localStorage.setItem(LAST_SURAH_KEY, JSON.stringify({ surahNum, scrollPct, savedAt: Date.now() }));
  } catch { /* quota */ }
}

/**
 * Retrieve the last opened surah bookmark.
 * @returns {{ surahNum: number, scrollPct: number } | null}
 */
export function getLastOpenedSurah() {
  try {
    const raw = localStorage.getItem(LAST_SURAH_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/* ==========================================================
   SURAH_LIST_FALLBACK — all 114 surahs
   ========================================================== */
export const SURAH_LIST_FALLBACK = [
  { number: 1,   name: 'الفاتحة',      englishName: 'Al-Fatiha',       numberOfAyahs: 7,   revelationType: 'Meccan' },
  { number: 2,   name: 'البقرة',       englishName: 'Al-Baqara',       numberOfAyahs: 286, revelationType: 'Medinan' },
  { number: 3,   name: 'آل عمران',     englishName: "Al-'Imran",       numberOfAyahs: 200, revelationType: 'Medinan' },
  { number: 4,   name: 'النساء',       englishName: 'An-Nisa',         numberOfAyahs: 176, revelationType: 'Medinan' },
  { number: 5,   name: 'المائدة',      englishName: 'Al-Ma\'ida',      numberOfAyahs: 120, revelationType: 'Medinan' },
  { number: 6,   name: 'الأنعام',      englishName: 'Al-An\'am',       numberOfAyahs: 165, revelationType: 'Meccan' },
  { number: 7,   name: 'الأعراف',      englishName: 'Al-A\'raf',       numberOfAyahs: 206, revelationType: 'Meccan' },
  { number: 8,   name: 'الأنفال',      englishName: 'Al-Anfal',        numberOfAyahs: 75,  revelationType: 'Medinan' },
  { number: 9,   name: 'التوبة',       englishName: 'At-Tawba',        numberOfAyahs: 129, revelationType: 'Medinan' },
  { number: 10,  name: 'يونس',         englishName: 'Yunus',           numberOfAyahs: 109, revelationType: 'Meccan' },
  { number: 11,  name: 'هود',          englishName: 'Hud',             numberOfAyahs: 123, revelationType: 'Meccan' },
  { number: 12,  name: 'يوسف',         englishName: 'Yusuf',           numberOfAyahs: 111, revelationType: 'Meccan' },
  { number: 13,  name: 'الرعد',        englishName: 'Ar-Ra\'d',        numberOfAyahs: 43,  revelationType: 'Medinan' },
  { number: 14,  name: 'إبراهيم',      englishName: 'Ibrahim',         numberOfAyahs: 52,  revelationType: 'Meccan' },
  { number: 15,  name: 'الحجر',        englishName: 'Al-Hijr',         numberOfAyahs: 99,  revelationType: 'Meccan' },
  { number: 16,  name: 'النحل',        englishName: 'An-Nahl',         numberOfAyahs: 128, revelationType: 'Meccan' },
  { number: 17,  name: 'الإسراء',      englishName: 'Al-Isra',         numberOfAyahs: 111, revelationType: 'Meccan' },
  { number: 18,  name: 'الكهف',        englishName: 'Al-Kahf',         numberOfAyahs: 110, revelationType: 'Meccan' },
  { number: 19,  name: 'مريم',         englishName: 'Maryam',          numberOfAyahs: 98,  revelationType: 'Meccan' },
  { number: 20,  name: 'طه',           englishName: 'Ta-Ha',           numberOfAyahs: 135, revelationType: 'Meccan' },
  { number: 21,  name: 'الأنبياء',     englishName: 'Al-Anbiya',       numberOfAyahs: 112, revelationType: 'Meccan' },
  { number: 22,  name: 'الحج',         englishName: 'Al-Hajj',         numberOfAyahs: 78,  revelationType: 'Medinan' },
  { number: 23,  name: 'المؤمنون',     englishName: 'Al-Mu\'minun',    numberOfAyahs: 118, revelationType: 'Meccan' },
  { number: 24,  name: 'النور',        englishName: 'An-Nur',          numberOfAyahs: 64,  revelationType: 'Medinan' },
  { number: 25,  name: 'الفرقان',      englishName: 'Al-Furqan',       numberOfAyahs: 77,  revelationType: 'Meccan' },
  { number: 26,  name: 'الشعراء',      englishName: 'Ash-Shu\'ara',    numberOfAyahs: 227, revelationType: 'Meccan' },
  { number: 27,  name: 'النمل',        englishName: 'An-Naml',         numberOfAyahs: 93,  revelationType: 'Meccan' },
  { number: 28,  name: 'القصص',        englishName: 'Al-Qasas',        numberOfAyahs: 88,  revelationType: 'Meccan' },
  { number: 29,  name: 'العنكبوت',     englishName: 'Al-\'Ankabut',    numberOfAyahs: 69,  revelationType: 'Meccan' },
  { number: 30,  name: 'الروم',        englishName: 'Ar-Rum',          numberOfAyahs: 60,  revelationType: 'Meccan' },
  { number: 31,  name: 'لقمان',        englishName: 'Luqman',          numberOfAyahs: 34,  revelationType: 'Meccan' },
  { number: 32,  name: 'السجدة',       englishName: 'As-Sajda',        numberOfAyahs: 30,  revelationType: 'Meccan' },
  { number: 33,  name: 'الأحزاب',      englishName: 'Al-Ahzab',        numberOfAyahs: 73,  revelationType: 'Medinan' },
  { number: 34,  name: 'سبأ',          englishName: 'Saba',            numberOfAyahs: 54,  revelationType: 'Meccan' },
  { number: 35,  name: 'فاطر',         englishName: 'Fatir',           numberOfAyahs: 45,  revelationType: 'Meccan' },
  { number: 36,  name: 'يس',           englishName: 'Ya-Sin',          numberOfAyahs: 83,  revelationType: 'Meccan' },
  { number: 37,  name: 'الصافات',      englishName: 'As-Saffat',       numberOfAyahs: 182, revelationType: 'Meccan' },
  { number: 38,  name: 'ص',            englishName: 'Sad',             numberOfAyahs: 88,  revelationType: 'Meccan' },
  { number: 39,  name: 'الزمر',        englishName: 'Az-Zumar',        numberOfAyahs: 75,  revelationType: 'Meccan' },
  { number: 40,  name: 'غافر',         englishName: 'Ghafir',          numberOfAyahs: 85,  revelationType: 'Meccan' },
  { number: 41,  name: 'فصلت',         englishName: 'Fussilat',        numberOfAyahs: 54,  revelationType: 'Meccan' },
  { number: 42,  name: 'الشورى',       englishName: 'Ash-Shura',       numberOfAyahs: 53,  revelationType: 'Meccan' },
  { number: 43,  name: 'الزخرف',       englishName: 'Az-Zukhruf',      numberOfAyahs: 89,  revelationType: 'Meccan' },
  { number: 44,  name: 'الدخان',       englishName: 'Ad-Dukhan',       numberOfAyahs: 59,  revelationType: 'Meccan' },
  { number: 45,  name: 'الجاثية',      englishName: 'Al-Jathiya',      numberOfAyahs: 37,  revelationType: 'Meccan' },
  { number: 46,  name: 'الأحقاف',      englishName: 'Al-Ahqaf',        numberOfAyahs: 35,  revelationType: 'Meccan' },
  { number: 47,  name: 'محمد',         englishName: 'Muhammad',        numberOfAyahs: 38,  revelationType: 'Medinan' },
  { number: 48,  name: 'الفتح',        englishName: 'Al-Fath',         numberOfAyahs: 29,  revelationType: 'Medinan' },
  { number: 49,  name: 'الحجرات',      englishName: 'Al-Hujurat',      numberOfAyahs: 18,  revelationType: 'Medinan' },
  { number: 50,  name: 'ق',            englishName: 'Qaf',             numberOfAyahs: 45,  revelationType: 'Meccan' },
  { number: 51,  name: 'الذاريات',     englishName: 'Adh-Dhariyat',    numberOfAyahs: 60,  revelationType: 'Meccan' },
  { number: 52,  name: 'الطور',        englishName: 'At-Tur',          numberOfAyahs: 49,  revelationType: 'Meccan' },
  { number: 53,  name: 'النجم',        englishName: 'An-Najm',         numberOfAyahs: 62,  revelationType: 'Meccan' },
  { number: 54,  name: 'القمر',        englishName: 'Al-Qamar',        numberOfAyahs: 55,  revelationType: 'Meccan' },
  { number: 55,  name: 'الرحمن',       englishName: 'Ar-Rahman',       numberOfAyahs: 78,  revelationType: 'Medinan' },
  { number: 56,  name: 'الواقعة',      englishName: 'Al-Waqi\'a',      numberOfAyahs: 96,  revelationType: 'Meccan' },
  { number: 57,  name: 'الحديد',       englishName: 'Al-Hadid',        numberOfAyahs: 29,  revelationType: 'Medinan' },
  { number: 58,  name: 'المجادلة',     englishName: 'Al-Mujadila',     numberOfAyahs: 22,  revelationType: 'Medinan' },
  { number: 59,  name: 'الحشر',        englishName: 'Al-Hashr',        numberOfAyahs: 24,  revelationType: 'Medinan' },
  { number: 60,  name: 'الممتحنة',     englishName: 'Al-Mumtahana',    numberOfAyahs: 13,  revelationType: 'Medinan' },
  { number: 61,  name: 'الصف',         englishName: 'As-Saf',          numberOfAyahs: 14,  revelationType: 'Medinan' },
  { number: 62,  name: 'الجمعة',       englishName: 'Al-Jumu\'a',      numberOfAyahs: 11,  revelationType: 'Medinan' },
  { number: 63,  name: 'المنافقون',    englishName: 'Al-Munafiqun',    numberOfAyahs: 11,  revelationType: 'Medinan' },
  { number: 64,  name: 'التغابن',      englishName: 'At-Taghabun',     numberOfAyahs: 18,  revelationType: 'Medinan' },
  { number: 65,  name: 'الطلاق',       englishName: 'At-Talaq',        numberOfAyahs: 12,  revelationType: 'Medinan' },
  { number: 66,  name: 'التحريم',      englishName: 'At-Tahrim',       numberOfAyahs: 12,  revelationType: 'Medinan' },
  { number: 67,  name: 'الملك',        englishName: 'Al-Mulk',         numberOfAyahs: 30,  revelationType: 'Meccan' },
  { number: 68,  name: 'القلم',        englishName: 'Al-Qalam',        numberOfAyahs: 52,  revelationType: 'Meccan' },
  { number: 69,  name: 'الحاقة',       englishName: 'Al-Haqqah',       numberOfAyahs: 52,  revelationType: 'Meccan' },
  { number: 70,  name: 'المعارج',      englishName: 'Al-Ma\'arij',     numberOfAyahs: 44,  revelationType: 'Meccan' },
  { number: 71,  name: 'نوح',          englishName: 'Nuh',             numberOfAyahs: 28,  revelationType: 'Meccan' },
  { number: 72,  name: 'الجن',         englishName: 'Al-Jinn',         numberOfAyahs: 28,  revelationType: 'Meccan' },
  { number: 73,  name: 'المزمل',       englishName: 'Al-Muzzammil',    numberOfAyahs: 20,  revelationType: 'Meccan' },
  { number: 74,  name: 'المدثر',       englishName: 'Al-Muddathir',    numberOfAyahs: 56,  revelationType: 'Meccan' },
  { number: 75,  name: 'القيامة',      englishName: 'Al-Qiyama',       numberOfAyahs: 40,  revelationType: 'Meccan' },
  { number: 76,  name: 'الإنسان',      englishName: 'Al-Insan',        numberOfAyahs: 31,  revelationType: 'Medinan' },
  { number: 77,  name: 'المرسلات',     englishName: 'Al-Mursalat',     numberOfAyahs: 50,  revelationType: 'Meccan' },
  { number: 78,  name: 'النبأ',        englishName: 'An-Naba',         numberOfAyahs: 40,  revelationType: 'Meccan' },
  { number: 79,  name: 'النازعات',     englishName: 'An-Nazi\'at',     numberOfAyahs: 46,  revelationType: 'Meccan' },
  { number: 80,  name: 'عبس',          englishName: 'Abasa',           numberOfAyahs: 42,  revelationType: 'Meccan' },
  { number: 81,  name: 'التكوير',      englishName: 'At-Takwir',       numberOfAyahs: 29,  revelationType: 'Meccan' },
  { number: 82,  name: 'الانفطار',     englishName: 'Al-Infitar',      numberOfAyahs: 19,  revelationType: 'Meccan' },
  { number: 83,  name: 'المطففين',     englishName: 'Al-Mutaffifin',   numberOfAyahs: 36,  revelationType: 'Meccan' },
  { number: 84,  name: 'الانشقاق',     englishName: 'Al-Inshiqaq',     numberOfAyahs: 25,  revelationType: 'Meccan' },
  { number: 85,  name: 'البروج',       englishName: 'Al-Buruj',        numberOfAyahs: 22,  revelationType: 'Meccan' },
  { number: 86,  name: 'الطارق',       englishName: 'At-Tariq',        numberOfAyahs: 17,  revelationType: 'Meccan' },
  { number: 87,  name: 'الأعلى',       englishName: 'Al-A\'la',        numberOfAyahs: 19,  revelationType: 'Meccan' },
  { number: 88,  name: 'الغاشية',      englishName: 'Al-Ghashiya',     numberOfAyahs: 26,  revelationType: 'Meccan' },
  { number: 89,  name: 'الفجر',        englishName: 'Al-Fajr',         numberOfAyahs: 30,  revelationType: 'Meccan' },
  { number: 90,  name: 'البلد',        englishName: 'Al-Balad',        numberOfAyahs: 20,  revelationType: 'Meccan' },
  { number: 91,  name: 'الشمس',        englishName: 'Ash-Shams',       numberOfAyahs: 15,  revelationType: 'Meccan' },
  { number: 92,  name: 'الليل',        englishName: 'Al-Layl',         numberOfAyahs: 21,  revelationType: 'Meccan' },
  { number: 93,  name: 'الضحى',        englishName: 'Ad-Dhuha',        numberOfAyahs: 11,  revelationType: 'Meccan' },
  { number: 94,  name: 'الشرح',        englishName: 'Ash-Sharh',       numberOfAyahs: 8,   revelationType: 'Meccan' },
  { number: 95,  name: 'التين',        englishName: 'At-Tin',          numberOfAyahs: 8,   revelationType: 'Meccan' },
  { number: 96,  name: 'العلق',        englishName: 'Al-\'Alaq',       numberOfAyahs: 19,  revelationType: 'Meccan' },
  { number: 97,  name: 'القدر',        englishName: 'Al-Qadr',         numberOfAyahs: 5,   revelationType: 'Meccan' },
  { number: 98,  name: 'البينة',       englishName: 'Al-Bayyina',      numberOfAyahs: 8,   revelationType: 'Medinan' },
  { number: 99,  name: 'الزلزلة',      englishName: 'Az-Zalzala',      numberOfAyahs: 8,   revelationType: 'Medinan' },
  { number: 100, name: 'العاديات',     englishName: 'Al-\'Adiyat',     numberOfAyahs: 11,  revelationType: 'Meccan' },
  { number: 101, name: 'القارعة',      englishName: 'Al-Qari\'a',      numberOfAyahs: 11,  revelationType: 'Meccan' },
  { number: 102, name: 'التكاثر',      englishName: 'At-Takathur',     numberOfAyahs: 8,   revelationType: 'Meccan' },
  { number: 103, name: 'العصر',        englishName: 'Al-\'Asr',        numberOfAyahs: 3,   revelationType: 'Meccan' },
  { number: 104, name: 'الهمزة',       englishName: 'Al-Humaza',       numberOfAyahs: 9,   revelationType: 'Meccan' },
  { number: 105, name: 'الفيل',        englishName: 'Al-Fil',          numberOfAyahs: 5,   revelationType: 'Meccan' },
  { number: 106, name: 'قريش',         englishName: 'Quraysh',         numberOfAyahs: 4,   revelationType: 'Meccan' },
  { number: 107, name: 'الماعون',      englishName: 'Al-Ma\'un',       numberOfAyahs: 7,   revelationType: 'Meccan' },
  { number: 108, name: 'الكوثر',       englishName: 'Al-Kawthar',      numberOfAyahs: 3,   revelationType: 'Meccan' },
  { number: 109, name: 'الكافرون',     englishName: 'Al-Kafirun',      numberOfAyahs: 6,   revelationType: 'Meccan' },
  { number: 110, name: 'النصر',        englishName: 'An-Nasr',         numberOfAyahs: 3,   revelationType: 'Medinan' },
  { number: 111, name: 'المسد',        englishName: 'Al-Masad',        numberOfAyahs: 5,   revelationType: 'Meccan' },
  { number: 112, name: 'الإخلاص',      englishName: 'Al-Ikhlas',       numberOfAyahs: 4,   revelationType: 'Meccan' },
  { number: 113, name: 'الفلق',        englishName: 'Al-Falaq',        numberOfAyahs: 5,   revelationType: 'Meccan' },
  { number: 114, name: 'الناس',        englishName: 'An-Nas',          numberOfAyahs: 6,   revelationType: 'Meccan' }
];

/* ==========================================================
   Juz lookup table (surah → juz number)
   ========================================================== */
export const SURAH_JUZ_MAP = {
  1:1, 2:1,
  3:3,
  4:4, 5:6,
  6:7,
  7:8, 8:9, 9:10, 10:11,
  11:11, 12:12,
  13:13, 14:13, 15:14, 16:14,
  17:15, 18:15,
  19:16, 20:16,
  21:17,
  22:17, 23:18,
  24:18, 25:18,
  26:19, 27:19,
  28:20, 29:20,
  30:21, 31:21,
  32:21, 33:21,
  34:22, 35:22,
  36:22, 37:23,
  38:23, 39:23,
  40:24, 41:24,
  42:25, 43:25,
  44:25, 45:25,
  46:26, 47:26,
  48:26, 49:26,
  50:26, 51:26,
  52:27, 53:27,
  54:27, 55:27,
  56:27, 57:27,
  58:28, 59:28,
  60:28, 61:28,
  62:28, 63:28,
  64:28, 65:28,
  66:28, 67:29,
  68:29, 69:29,
  70:29, 71:29,
  72:29, 73:29,
  74:29, 75:29,
  76:29, 77:29,
  78:30, 79:30,
  80:30, 81:30,
  82:30, 83:30,
  84:30, 85:30,
  86:30, 87:30,
  88:30, 89:30,
  90:30, 91:30,
  92:30, 93:30,
  94:30, 95:30,
  96:30, 97:30,
  98:30, 99:30,
  100:30, 101:30,
  102:30, 103:30,
  104:30, 105:30,
  106:30, 107:30,
  108:30, 109:30,
  110:30, 111:30,
  112:30, 113:30,
  114:30
};
