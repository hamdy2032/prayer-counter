export const DEFAULT_CITY_ID = 'cairo';

export const CITIES = [
  // Egypt
  { id: 'cairo', nameAr: 'القاهرة', countryAr: 'مصر', lat: 30.0444, lng: 31.2357, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'alexandria', nameAr: 'الإسكندرية', countryAr: 'مصر', lat: 31.2001, lng: 29.9187, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'giza', nameAr: 'الجيزة', countryAr: 'مصر', lat: 30.0131, lng: 31.2089, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'mansoura', nameAr: 'المنصورة', countryAr: 'مصر', lat: 31.0409, lng: 31.3785, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'tanta', nameAr: 'طنطا', countryAr: 'مصر', lat: 30.7865, lng: 31.0004, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'zagazig', nameAr: 'الزقازيق', countryAr: 'مصر', lat: 30.5877, lng: 31.502, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'ismailia', nameAr: 'الإسماعيلية', countryAr: 'مصر', lat: 30.5965, lng: 32.2715, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'port_said', nameAr: 'بورسعيد', countryAr: 'مصر', lat: 31.2653, lng: 32.3019, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'suez', nameAr: 'السويس', countryAr: 'مصر', lat: 29.9668, lng: 32.5498, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'asyut', nameAr: 'أسيوط', countryAr: 'مصر', lat: 27.1809, lng: 31.1837, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'luxor', nameAr: 'الأقصر', countryAr: 'مصر', lat: 25.6872, lng: 32.6396, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'aswan', nameAr: 'أسوان', countryAr: 'مصر', lat: 24.0889, lng: 32.8998, timezone: 'Africa/Cairo', defaultMethod: 5 },
  { id: 'sharm', nameAr: 'شرم الشيخ', countryAr: 'مصر', lat: 27.9158, lng: 34.3299, timezone: 'Africa/Cairo', defaultMethod: 5 },

  // Arab World
  { id: 'makkah', nameAr: 'مكة المكرمة', countryAr: 'السعودية', lat: 21.3891, lng: 39.8579, timezone: 'Asia/Riyadh', defaultMethod: 4 },
  { id: 'madinah', nameAr: 'المدينة المنورة', countryAr: 'السعودية', lat: 24.5247, lng: 39.5692, timezone: 'Asia/Riyadh', defaultMethod: 4 },
  { id: 'riyadh', nameAr: 'الرياض', countryAr: 'السعودية', lat: 24.7136, lng: 46.6753, timezone: 'Asia/Riyadh', defaultMethod: 4 },
  { id: 'jeddah', nameAr: 'جدة', countryAr: 'السعودية', lat: 21.4858, lng: 39.1925, timezone: 'Asia/Riyadh', defaultMethod: 4 },
  { id: 'dubai', nameAr: 'دبي', countryAr: 'الإمارات', lat: 25.2048, lng: 55.2708, timezone: 'Asia/Dubai', defaultMethod: 8 },
  { id: 'doha', nameAr: 'الدوحة', countryAr: 'قطر', lat: 25.2854, lng: 51.531, timezone: 'Asia/Qatar', defaultMethod: 10 },
  { id: 'kuwait', nameAr: 'الكويت', countryAr: 'الكويت', lat: 29.3759, lng: 47.9774, timezone: 'Asia/Kuwait', defaultMethod: 9 },
  { id: 'amman', nameAr: 'عمّان', countryAr: 'الأردن', lat: 31.9454, lng: 35.9284, timezone: 'Asia/Amman', defaultMethod: 3 },
  { id: 'jerusalem', nameAr: 'القدس', countryAr: 'فلسطين', lat: 31.7683, lng: 35.2137, timezone: 'Asia/Jerusalem', defaultMethod: 3 },
  { id: 'beirut', nameAr: 'بيروت', countryAr: 'لبنان', lat: 33.8938, lng: 35.5018, timezone: 'Asia/Beirut', defaultMethod: 3 },
  { id: 'baghdad', nameAr: 'بغداد', countryAr: 'العراق', lat: 33.3152, lng: 44.3661, timezone: 'Asia/Baghdad', defaultMethod: 3 },
  { id: 'tunis', nameAr: 'تونس', countryAr: 'تونس', lat: 36.8065, lng: 10.1815, timezone: 'Africa/Tunis', defaultMethod: 3 },
  { id: 'algiers', nameAr: 'الجزائر', countryAr: 'الجزائر', lat: 36.7538, lng: 3.0588, timezone: 'Africa/Algiers', defaultMethod: 3 },
  { id: 'rabat', nameAr: 'الرباط', countryAr: 'المغرب', lat: 34.0209, lng: -6.8416, timezone: 'Africa/Casablanca', defaultMethod: 3 },
  { id: 'khartoum', nameAr: 'الخرطوم', countryAr: 'السودان', lat: 15.5007, lng: 32.5599, timezone: 'Africa/Khartoum', defaultMethod: 5 }
];

export const CALCULATION_METHODS = [
  { id: 5, nameAr: 'الهيئة المصرية العامة للمساحة', fajrAngle: 19.5, ishaAngle: 17.5, ishaMin: null },
  { id: 4, nameAr: 'أم القرى - مكة المكرمة', fajrAngle: 18.5, ishaAngle: null, ishaMin: 90 },
  { id: 3, nameAr: 'رابطة العالم الإسلامي', fajrAngle: 18.0, ishaAngle: 17.0, ishaMin: null },
  { id: 8, nameAr: 'منطقة الخليج', fajrAngle: 19.5, ishaAngle: null, ishaMin: 90 },
  { id: 9, nameAr: 'الكويت', fajrAngle: 18.0, ishaAngle: 17.5, ishaMin: null },
  { id: 10, nameAr: 'قطر', fajrAngle: 18.0, ishaAngle: null, ishaMin: 90 },
  { id: 2, nameAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', fajrAngle: 15.0, ishaAngle: 15.0, ishaMin: null },
  { id: 1, nameAr: 'جامعة العلوم الإسلامية بكراتشي', fajrAngle: 18.0, ishaAngle: 18.0, ishaMin: null }
];

export const PRAYER_META = [
  { key: 'Fajr', nameAr: 'الفجر', shortAr: 'ف', icon: 'fa-solid fa-moon', obligatory: true },
  { key: 'Sunrise', nameAr: 'الشروق', shortAr: '', icon: 'fa-solid fa-cloud-sun', obligatory: false },
  { key: 'Dhuhr', nameAr: 'الظهر', shortAr: 'ظ', icon: 'fa-solid fa-sun', obligatory: true },
  { key: 'Asr', nameAr: 'العصر', shortAr: 'ع', icon: 'fa-solid fa-clock', obligatory: true },
  { key: 'Maghrib', nameAr: 'المغرب', shortAr: 'م', icon: 'fa-solid fa-mountain-sun', obligatory: true },
  { key: 'Isha', nameAr: 'العشاء', shortAr: 'ش', icon: 'fa-solid fa-star-and-crescent', obligatory: true }
];

export const OBLIGATORY_PRAYERS = PRAYER_META.filter((p) => p.obligatory);

export function findCityById(id) {
  return CITIES.find((c) => c.id === id) || CITIES[0];
}

export function findMethodById(id) {
  return CALCULATION_METHODS.find((m) => m.id === Number(id)) || CALCULATION_METHODS[0];
}

export function findNearestCity(lat, lng) {
  let best = CITIES[0];
  let minDist = Infinity;
  for (const city of CITIES) {
    const dLat = city.lat - lat;
    const dLng = city.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < minDist) {
      minDist = dist;
      best = city;
    }
  }
  return best;
}
