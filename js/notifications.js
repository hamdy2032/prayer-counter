import { OBLIGATORY_PRAYERS } from './cities.js';
import { hhmmToMinutes, formatDisplayTime } from './prayer-math.js';
import { getLocalDateKey, getSettings, hasNotified, markNotified, isAdhkarDone, resetDailyPrayers } from './storage.js';
import { playPrayerAlert, playTakbir, playAdhanSimple } from './audio-haptics.js';

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission() {
  const current = getNotificationPermission();
  if (current === 'unsupported') return 'unsupported';
  if (current === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

function sendBrowserNotification(title, body) {
  if (getNotificationPermission() !== 'granted') return;
  try {
    new Notification(title, {
      body,
      icon: 'assets/icon-192.svg',
      dir: 'rtl',
      lang: 'ar'
    });
  } catch {
    // ignore if browser blocks Notification constructor (e.g., certain mobile contexts)
  }
}

function triggerAudio(prayerKey) {
  const s = getSettings();
  const isFriday = new Date().getDay() === 5;
  if (isFriday && prayerKey === 'Dhuhr' && s.fridayMute) return;

  const mode = s.prayerAudioOverrides?.[prayerKey] || s.globalAudioMode;
  if (mode === 'full') {
    playAdhanSimple();
  } else if (mode === 'short') {
    playTakbir();
  }
}

/**
 * Evaluate prayer notifications once per tick.
 */
export function checkPrayerNotifications(timings, now, onToast, onAdhkarTask) {
  const settings = getSettings();
  if (!timings) return;

  const dateKey = getLocalDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowSeconds = nowMinutes * 60 + now.getSeconds();
  const leadMinutes = Number(settings.notifyBeforeMinutes || 0);

  // 0. Daily Reset Check (1 minute before Fajr)
  const fajrTime = timings['Fajr'];
  if (fajrTime) {
    const fajrMinutes = hhmmToMinutes(fajrTime);
    if (nowMinutes === fajrMinutes - 1 && settings.lastResetDayKey !== dateKey) {
       resetDailyPrayers(dateKey);
    }
  }

  for (const prayer of OBLIGATORY_PRAYERS) {
    const pTime = timings[prayer.key];
    if (!pTime) continue;
    const pMinutes = hhmmToMinutes(pTime);
    const pSeconds = pMinutes * 60;
    const diffSeconds = pSeconds - nowSeconds;

    // 1. Pre-prayer reminder
    if (leadMinutes > 0) {
      const targetLead = leadMinutes * 60;
      const leadKey = `${dateKey}_${prayer.key}_pre_${leadMinutes}`;
      if (diffSeconds <= targetLead && diffSeconds > targetLead - 15 && !hasNotified(leadKey)) {
        markNotified(leadKey);
        const title = `اقترب موعد صلاة ${prayer.nameAr}`;
        const body = `متبقي ${leadMinutes} دقائق (${formatDisplayTime(pTime, settings.timeFormat)})`;
        if (settings.notificationsEnabled) {
          sendBrowserNotification(title, body);
          playPrayerAlert();
        }
        onToast?.(title, body, 'gold');
      }
    }

    // 2. Exact prayer time alert
    const exactKey = `${dateKey}_${prayer.key}_exact`;
    if (diffSeconds <= 0 && diffSeconds > -15 && !hasNotified(exactKey)) {
      markNotified(exactKey);
      const title = `حان الآن موعد صلاة ${prayer.nameAr}`;
      const body = `الوقت: ${formatDisplayTime(pTime, settings.timeFormat)} — تقبل الله طاعتكم`;
      
      if (settings.notificationsEnabled) {
        sendBrowserNotification(title, body);
        triggerAudio(prayer.key);
      }
      onToast?.(title, body, 'emerald');
    }

    // 3. Post-Prayer Adhkar (15 minutes after)
    const adhkarKey = `${dateKey}_${prayer.key}_adhkar`;
    const targetAdhkarMinutes = pMinutes + 15;
    if (nowMinutes >= targetAdhkarMinutes && nowMinutes < targetAdhkarMinutes + 5 && !hasNotified(adhkarKey) && !isAdhkarDone(dateKey, prayer.key)) {
      markNotified(adhkarKey);
      const title = `أذكار ما بعد الصلاة`;
      const body = `مضت ١٥ دقيقة على صلاة ${prayer.nameAr}، حان وقت التسبيح والأذكار.`;
      
      if (settings.notificationsEnabled) {
        sendBrowserNotification(title, body);
        playPrayerAlert();
      }
      onAdhkarTask?.(prayer.key, prayer.nameAr);
    }
  }
}
