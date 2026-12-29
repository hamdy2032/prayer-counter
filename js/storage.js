import { DEFAULT_CITY_ID, findCityById, OBLIGATORY_PRAYERS } from './cities.js';

const STORAGE_KEY = 'prayer_counter_v1';

const DEFAULT_CITY = findCityById(DEFAULT_CITY_ID);

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function emptyPrayersMap() {
  return { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false };
}

function getDefaultState() {
  return {
    settings: {
      theme: 'system', // 'system' | 'light' | 'dark'
      cityId: DEFAULT_CITY.id,
      customLocation: null, // { nameAr, countryAr, lat, lng, timezone }
      method: 5, // Egyptian General Authority of Survey
      school: 0, // 0 = Shafi'i, 1 = Hanafi
      timeFormat: '12', // '12' | '24'
      hijriOffset: 0, // -2..+2
      dailyTasbihTarget: 100,
      soundEnabled: true,
      hapticsEnabled: true,
      notificationsEnabled: false,
      notifyBeforeMinutes: 10,
      globalAudioMode: 'short', // 'full' | 'short' | 'mute'
      fridayMute: true,
      prayerAudioOverrides: {}, // { Fajr: 'full', Dhuhr: 'mute' ... }
      lastResetDayKey: '',
      adhkarCompletions: {} // { '2023-10-27_Fajr': true }
    },
    counter: {
      mode: 'sequence', // 'sequence' | 'free'
      sequenceIndex: 0,
      presetId: 'subhanallah',
      count: 0,
      customLabel: 'سبحان الله وبحمده',
      customTarget: 100
    },
    history: {},
    notifiedKeys: {}
  };
}

let state = loadState();

function loadState() {
  const defaults = getDefaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      counter: { ...defaults.counter, ...(parsed.counter || {}) },
      history: parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
      notifiedKeys: parsed.notifiedKeys && typeof parsed.notifiedKeys === 'object' ? parsed.notifiedKeys : {}
    };
  } catch {
    return defaults;
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failures
  }
}

export function getState() {
  return state;
}

export function getSettings() {
  return state.settings;
}

export function updateSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  persist();
  return state.settings;
}

export function getCounterState() {
  return state.counter;
}

export function updateCounterState(patch) {
  state.counter = { ...state.counter, ...patch };
  persist();
  return state.counter;
}

export function ensureDayRecord(dateKey = getLocalDateKey()) {
  if (!state.history[dateKey]) {
    state.history[dateKey] = {
      prayers: emptyPrayersMap(),
      tasbihCount: 0
    };
  } else {
    state.history[dateKey].prayers = { ...emptyPrayersMap(), ...(state.history[dateKey].prayers || {}) };
    state.history[dateKey].tasbihCount = Number(state.history[dateKey].tasbihCount || 0);
  }
  return state.history[dateKey];
}

export function getDayRecord(dateKey = getLocalDateKey()) {
  const rec = state.history[dateKey];
  if (!rec) return { prayers: emptyPrayersMap(), tasbihCount: 0 };
  return {
    prayers: { ...emptyPrayersMap(), ...(rec.prayers || {}) },
    tasbihCount: Number(rec.tasbihCount || 0)
  };
}

export function togglePrayerDone(dateKey, prayerKey) {
  const rec = ensureDayRecord(dateKey);
  rec.prayers[prayerKey] = !rec.prayers[prayerKey];
  persist();
  return rec.prayers[prayerKey];
}

export function addTasbihToToday(delta, dateKey = getLocalDateKey()) {
  const rec = ensureDayRecord(dateKey);
  rec.tasbihCount = Math.max(0, rec.tasbihCount + delta);
  persist();
  return rec.tasbihCount;
}

export function countPrayersDone(prayersMap) {
  return OBLIGATORY_PRAYERS.reduce((acc, p) => acc + (prayersMap?.[p.key] ? 1 : 0), 0);
}

export function getLast7Days(referenceDate = new Date()) {
  const days = [];
  const todayKey = getLocalDateKey(referenceDate);
  const weekdayFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'short', day: 'numeric', month: 'short' });

  for (let i = 0; i < 7; i++) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - i);
    const key = getLocalDateKey(d);
    const rec = getDayRecord(key);
    days.push({
      dateKey: key,
      isToday: key === todayKey,
      labelAr: i === 0 ? 'اليوم' : i === 1 ? 'أمس' : weekdayFmt.format(d),
      prayers: rec.prayers,
      prayersDone: countPrayersDone(rec.prayers),
      tasbihCount: rec.tasbihCount
    });
  }
  return days;
}

export function getCurrentStreak(referenceDate = new Date()) {
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - i);
    const key = getLocalDateKey(d);
    const done = countPrayersDone(getDayRecord(key).prayers);
    if (done === 5) {
      streak++;
    } else if (i === 0) {
      // Today might still be in progress; keep checking from yesterday
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function hasNotified(key) {
  return Boolean(state.notifiedKeys[key]);
}

export function markNotified(key) {
  // Keep notifiedKeys trimmed to recent entries
  const keys = Object.keys(state.notifiedKeys);
  if (keys.length > 60) {
    const keep = keys.slice(-30);
    const next = {};
    for (const k of keep) next[k] = state.notifiedKeys[k];
    state.notifiedKeys = next;
  }
  state.notifiedKeys[key] = Date.now();
  persist();
}

export function clearAllHistory() {
  state.history = {};
  persist();
}

export function exportHistoryJson() {
  const dateKey = getLocalDateKey();
  const payload = {
    app: 'عداد الصلاة',
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    history: state.history
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `prayer-counter-backup-${dateKey}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function isAdhkarDone(dateKey, prayerKey) {
  return Boolean(state.settings.adhkarCompletions?.[`${dateKey}_${prayerKey}`]);
}

export function setAdhkarDone(dateKey, prayerKey, done = true) {
  if (!state.settings.adhkarCompletions) state.settings.adhkarCompletions = {};
  state.settings.adhkarCompletions[`${dateKey}_${prayerKey}`] = done;
  persist();
}

export function resetDailyPrayers(dateKey) {
  state.history[dateKey] = {
    prayers: emptyPrayersMap(),
    tasbihCount: state.history[dateKey]?.tasbihCount || 0
  };
  state.settings.lastResetDayKey = dateKey;
  persist();
}











/**
 * Returns the currently active location as a normalised object
 * { id?, nameAr, countryAr, lat, lng, timezone }.
 * Prefers a custom GPS location if one is saved; falls back to the preset city.
 */
export function getActiveLocation() {
  const s = state.settings;
  if (s.customLocation && s.customLocation.lat != null && s.customLocation.lng != null) {
    return {
      nameAr: s.customLocation.nameAr || 'موقع مخصص',
      countryAr: s.customLocation.countryAr || '',
      lat: s.customLocation.lat,
      lng: s.customLocation.lng,
      timezone: s.customLocation.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
    };
  }
  const city = findCityById(s.cityId || DEFAULT_CITY_ID);
  return { ...city };
}
