import { calculatePrayerTimes, hhmmToMinutes } from './prayer-math.js';
import { findNearestCity, OBLIGATORY_PRAYERS } from './cities.js';

const CACHE_PREFIX = 'pc_timings_';

function makeDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function makeCacheKey(dateKey, lat, lng, method, school) {
  return `${CACHE_PREFIX}${dateKey}_${lat.toFixed(2)}_${lng.toFixed(2)}_${method}_${school}`;
}

function normalizeTimeStr(raw) {
  const match = String(raw || '').match(/(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

function readCache(cacheKey) {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.timings && parsed.timings.Fajr) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function writeCache(cacheKey, payload) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

/**
 * Hybrid prayer timings loader:
 * 1. Daily localStorage cache (when not force-refreshing)
 * 2. Aladhan API with 4-second timeout
 * 3. Offline astronomical calculation via prayer-math.js
 */
export async function fetchPrayerTimings({ lat, lng, method = 5, school = 0, timezone, forceRefresh = false }) {
  const now = new Date();
  const dateKey = makeDateKey(now);
  const cacheKey = makeCacheKey(dateKey, lat, lng, method, school);

  if (!forceRefresh) {
    const cached = readCache(cacheKey);
    if (cached && cached.source === 'api') {
      return cached;
    }
  }

  // Try Aladhan API first (skipped fast if browser explicitly reports offline)
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lng),
        method: String(method),
        school: String(school)
      });
      if (timezone) params.set('timezonestring', timezone);

      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?${params.toString()}`;
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);

      if (response.ok) {
        const json = await response.json();
        const t = json?.data?.timings;
        if (t && t.Fajr && t.Dhuhr && t.Maghrib && t.Isha) {
          const payload = {
            source: 'api',
            dateKey,
            fetchedAt: Date.now(),
            timings: {
              Fajr: normalizeTimeStr(t.Fajr),
              Sunrise: normalizeTimeStr(t.Sunrise),
              Dhuhr: normalizeTimeStr(t.Dhuhr),
              Asr: normalizeTimeStr(t.Asr),
              Maghrib: normalizeTimeStr(t.Maghrib),
              Isha: normalizeTimeStr(t.Isha)
            }
          };
          writeCache(cacheKey, payload);
          return payload;
        }
      }
    } catch {
      clearTimeout(timer);
      // fall through cleanly to offline astronomical engine
    }
  }

  // Return cached offline computation if already saved, otherwise compute fresh
  const offlineFallback = calculatePrayerTimes(now, lat, lng, method, school, timezone);
  const payload = {
    source: 'offline',
    dateKey,
    fetchedAt: Date.now(),
    timings: offlineFallback
  };
  writeCache(cacheKey, payload);
  return payload;
}

/**
 * Get current seconds since midnight in a given IANA timezone (falls back to device clock).
 */
function getNowSecondsInTimeZone(now, timeZone) {
  if (!timeZone) {
    return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }
  try {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
        .formatToParts(now)
        .filter((p) => p.type !== 'literal')
        .map((p) => [p.type, p.value])
    );
    const h = parts.hour === '24' ? 0 : Number(parts.hour);
    return h * 3600 + Number(parts.minute) * 60 + Number(parts.second);
  } catch {
    return now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }
}

/**
 * Compute next obligatory prayer, exact remaining ms, and card statuses.
 */
export function getPrayerScheduleState(timings, now = new Date(), timeZone = undefined) {
  const nowSeconds = getNowSecondsInTimeZone(now, timeZone);
  let nextPrayerKey = 'Fajr';
  let remainingSeconds = 0;
  let foundToday = false;

  for (const prayer of OBLIGATORY_PRAYERS) {
    const pSeconds = hhmmToMinutes(timings[prayer.key]) * 60;
    if (pSeconds > nowSeconds) {
      nextPrayerKey = prayer.key;
      remainingSeconds = pSeconds - nowSeconds;
      foundToday = true;
      break;
    }
  }

  if (!foundToday) {
    nextPrayerKey = 'Fajr';
    const fajrSeconds = hhmmToMinutes(timings.Fajr) * 60;
    remainingSeconds = 86400 - nowSeconds + fajrSeconds;
  }

  const statuses = {};
  for (const key of Object.keys(timings)) {
    const pSeconds = hhmmToMinutes(timings[key]) * 60;
    if (key === 'Sunrise') {
      statuses[key] = nowSeconds >= pSeconds ? 'passed' : 'sunrise';
    } else if (key === nextPrayerKey && foundToday) {
      statuses[key] = 'next';
    } else if (!foundToday && key === 'Fajr') {
      statuses[key] = 'next';
    } else {
      statuses[key] = nowSeconds >= pSeconds ? 'passed' : 'upcoming';
    }
  }

  return {
    nextPrayerKey,
    nextPrayerTime: timings[nextPrayerKey],
    remainingMs: Math.max(0, remainingSeconds * 1000),
    isTomorrow: !foundToday,
    statuses
  };
}

export function formatCountdown(remainingMs) {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Reverse geocode coordinates into a readable Arabic city label, with nearest-city fallback.
 */
export async function resolveLocationLabel(lat, lng) {
  if (typeof navigator === 'undefined' || navigator.onLine !== false) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=ar`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        const addr = data?.address || {};
        const city = addr.city || addr.town || addr.village || addr.state || addr.county;
        const country = addr.country || '';
        if (city) {
          return {
            nameAr: city,
            countryAr: country,
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          };
        }
      }
    } catch {
      clearTimeout(timer);
    }
  }

  const nearest = findNearestCity(lat, lng);
  return {
    nameAr: nearest.nameAr,
    countryAr: `${nearest.countryAr} (موقع GPS)`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || nearest.timezone
  };
}
