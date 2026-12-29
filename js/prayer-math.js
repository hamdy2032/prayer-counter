import { findMethodById } from './cities.js';

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function dsin(d) { return Math.sin(d * DEG2RAD); }
function dcos(d) { return Math.cos(d * DEG2RAD); }
function dtan(d) { return Math.tan(d * DEG2RAD); }
function darcsin(x) { return Math.asin(x) * RAD2DEG; }
function darccos(x) { return Math.acos(Math.max(-1, Math.min(1, x))) * RAD2DEG; }
function darccot(x) { return Math.atan(1 / x) * RAD2DEG; }
function darctan2(y, x) { return Math.atan2(y, x) * RAD2DEG; }

function fixAngle(a) {
  return a - 360 * Math.floor(a / 360);
}

function fixHour(h) {
  return h - 24 * Math.floor(h / 24);
}

/**
 * Compute Julian Date for a UTC calendar date (0h UT).
 */
function julianDate(year, month, day) {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    day +
    B -
    1524.5
  );
}

/**
 * Solar declination (deg) and equation of time (hours) from Julian Date.
 */
function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { declination: decl, equation: eqt };
}

/**
 * Get the UTC offset in hours for a given timezone on a given date.
 */
export function getTimezoneOffsetHours(date, timeZone) {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const parts = Object.fromEntries(
      formatter.formatToParts(date).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value])
    );
    const hour = parts.hour === '24' ? '00' : parts.hour;
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(hour),
      Number(parts.minute),
      Number(parts.second)
    );
    return (asUtc - date.getTime()) / 3600000;
  } catch {
    return -date.getTimezoneOffset() / 60;
  }
}

/**
 * Extract local calendar parts { year, month, day } in target timezone.
 */
export function getDatePartsInTimeZone(date, timeZone) {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    const parts = Object.fromEntries(
      formatter.formatToParts(date).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value])
    );
    return {
      year: Number(parts.year),
      month: Number(parts.month),
      day: Number(parts.day)
    };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate()
    };
  }
}

function formatFloatHour(hours) {
  const normalized = fixHour(hours + 0.5 / 60); // round to nearest minute
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Offline astronomical calculation of the 6 daily prayer events.
 * Returns normalized 24-hour strings { Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha }.
 */
export function calculatePrayerTimes(date, lat, lng, methodId = 5, school = 0, timeZone = undefined) {
  const method = findMethodById(methodId);
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { year, month, day } = getDatePartsInTimeZone(date, tz);
  const tzOffset = getTimezoneOffsetHours(date, tz);
  const jd = julianDate(year, month, day) - lng / (15 * 24);

  const computeMidDay = (dayFraction) => {
    const { equation } = sunPosition(jd + dayFraction);
    return fixHour(12 - equation);
  };

  const computeSunAngleTime = (angle, dayFraction, isMorning = false) => {
    const { declination } = sunPosition(jd + dayFraction);
    const noon = computeMidDay(dayFraction);
    const numerator = -dsin(angle) - dsin(declination) * dsin(lat);
    const denominator = dcos(declination) * dcos(lat);
    const ratio = numerator / denominator;
    if (ratio > 1 || ratio < -1) {
      return isMorning ? noon - 4 : noon + 4;
    }
    const hourAngle = darccos(ratio) / 15;
    return noon + (isMorning ? -hourAngle : hourAngle);
  };

  const computeAsrTime = (factor, dayFraction) => {
    const { declination } = sunPosition(jd + dayFraction);
    const angle = -darccot(factor + dtan(Math.abs(lat - declination)));
    return computeSunAngleTime(angle, dayFraction, false);
  };

  // Iterative refinement using standard day fractions
  const fajrLocal = computeSunAngleTime(method.fajrAngle, 5 / 24, true);
  const sunriseLocal = computeSunAngleTime(0.833, 6 / 24, true);
  const dhuhrLocal = computeMidDay(12 / 24);
  const asrFactor = Number(school) === 1 ? 2 : 1; // 1 = Hanafi, 0 = Shafi'i
  const asrLocal = computeAsrTime(asrFactor, 13 / 24);
  const maghribLocal = computeSunAngleTime(0.833, 18 / 24, false);

  let ishaLocal;
  if (method.ishaMin !== null && method.ishaMin !== undefined) {
    ishaLocal = maghribLocal + method.ishaMin / 60;
  } else {
    ishaLocal = computeSunAngleTime(method.ishaAngle, 18 / 24, false);
  }

  // Convert solar local time to civil clock time in the target timezone
  const adjust = tzOffset - lng / 15;

  return {
    Fajr: formatFloatHour(fajrLocal + adjust),
    Sunrise: formatFloatHour(sunriseLocal + adjust),
    Dhuhr: formatFloatHour(dhuhrLocal + adjust + 1 / 60), // slight safety margin after zenith
    Asr: formatFloatHour(asrLocal + adjust),
    Maghrib: formatFloatHour(maghribLocal + adjust),
    Isha: formatFloatHour(ishaLocal + adjust)
  };
}

/**
 * Format Arabic Hijri date with configurable ±2 day adjustment.
 */
export function getHijriDate(date, offsetDays = 0) {
  const adjusted = new Date(date.getTime() + Number(offsetDays || 0) * 86400000);
  const calendars = ['ar-EG-u-ca-islamic-umalqura-nu-latn', 'ar-EG-u-ca-islamic-nu-latn', 'ar-u-ca-islamic-civil-nu-latn'];
  for (const locale of calendars) {
    try {
      return new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(adjusted);
    } catch {
      // try next calendar identifier
    }
  }
  return '';
}

/**
 * Format Arabic Gregorian date with Western digits.
 */
export function getGregorianDate(date) {
  try {
    return new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  } catch {
    return date.toLocaleDateString('ar');
  }
}

/**
 * Convert "HH:MM" (24h) into display string for 12h (ص/م) or 24h mode.
 */
export function formatDisplayTime(hhmm, timeFormat = '12') {
  if (!hhmm || typeof hhmm !== 'string') return '--:--';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  if (String(timeFormat) === '24') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'م' : 'ص';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * Convert "HH:MM" into minutes since midnight.
 */
export function hhmmToMinutes(hhmm) {
  const [h, m] = String(hhmm || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}
