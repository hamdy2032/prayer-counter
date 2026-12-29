import {
  CALCULATION_METHODS,
  CITIES,
  findMethodById,
  OBLIGATORY_PRAYERS,
  PRAYER_META
} from './cities.js';
import { formatDisplayTime, getGregorianDate, getHijriDate } from './prayer-math.js';
import {
  fetchPrayerTimings,
  formatCountdown,
  getPrayerScheduleState,
  resolveLocationLabel
} from './prayer-service.js';
import {
  clearAllHistory,
  countPrayersDone,
  exportHistoryJson,
  getActiveLocation,
  getCurrentStreak,
  getDayRecord,
  getLast7Days,
  getLocalDateKey,
  getSettings,
  setAdhkarDone,
  togglePrayerDone,
  updateSettings
} from './storage.js';
import { initCounter } from './counter.js';
import {
  checkPrayerNotifications,
  getNotificationPermission,
  requestNotificationPermission
} from './notifications.js';
import { testAudioUnlock } from './audio-haptics.js';

const dom = {
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  themeToggleIcon: document.getElementById('themeToggleIcon'),
  navCityLabel: document.getElementById('navCityLabel'),
  navCityLabelMobile: document.getElementById('navCityLabelMobile'),
  heroHijriDate: document.getElementById('heroHijriDate'),
  heroGregorianDate: document.getElementById('heroGregorianDate'),
  heroCityLabel: document.getElementById('heroCityLabel'),
  heroNextPrayerName: document.getElementById('heroNextPrayerName'),
  heroNextPrayerTime: document.getElementById('heroNextPrayerTime'),
  heroCountdown: document.getElementById('heroCountdown'),
  heroSourceBadge: document.getElementById('heroSourceBadge'),
  prayersMethodSubtitle: document.getElementById('prayersMethodSubtitle'),
  prayersHeaderSummary: document.getElementById('prayersHeaderSummary'),
  refreshTimingsBtn: document.getElementById('refreshTimingsBtn'),
  prayerCardsGrid: document.getElementById('prayerCardsGrid'),
  streakDaysCount: document.getElementById('streakDaysCount'),
  dailyPrayersLabel: document.getElementById('dailyPrayersLabel'),
  dailyPrayersBar: document.getElementById('dailyPrayersBar'),
  todayPrayerPills: document.getElementById('todayPrayerPills'),
  dailyTasbihLabel: document.getElementById('dailyTasbihLabel'),
  dailyTasbihBar: document.getElementById('dailyTasbihBar'),
  dailyMotivationText: document.getElementById('dailyMotivationText'),
  exportHistoryBtn: document.getElementById('exportHistoryBtn'),
  clearHistoryBtn: document.getElementById('clearHistoryBtn'),
  historyTableBody: document.getElementById('historyTableBody'),
  citySelect: document.getElementById('citySelect'),
  gpsDetectBtn: document.getElementById('gpsDetectBtn'),
  gpsStatusText: document.getElementById('gpsStatusText'),
  methodSelect: document.getElementById('methodSelect'),
  schoolSelect: document.getElementById('schoolSelect'),
  hijriOffsetSelect: document.getElementById('hijriOffsetSelect'),
  themeSelect: document.getElementById('themeSelect'),
  timeFormatSelect: document.getElementById('timeFormatSelect'),
  dailyGoalInput: document.getElementById('dailyGoalInput'),
  settingSoundSwitch: document.getElementById('settingSoundSwitch'),
  settingHapticSwitch: document.getElementById('settingHapticSwitch'),
  settingNotifySwitch: document.getElementById('settingNotifySwitch'),
  notifyLeadSelect: document.getElementById('notifyLeadSelect'),
  notifyPermissionStatus: document.getElementById('notifyPermissionStatus'),
  
  // Adhan & Audio Settings
  globalAudioModeRadios: document.getElementsByName('globalAudioMode'),
  testAudioBtn: document.getElementById('testAudioBtn'),
  fridayMuteSwitch: document.getElementById('fridayMuteSwitch'),
  perPrayerAudioControls: document.getElementById('perPrayerAudioControls'),

  // Adhkar Task
  adhkarTaskCard: document.getElementById('adhkarTaskCard'),
  adhkarTaskTitle: document.getElementById('adhkarTaskTitle'),
  adhkarDoneBtn: document.getElementById('adhkarDoneBtn'),
  adhkarSnoozeBtn: document.getElementById('adhkarSnoozeBtn'),

  // Quran
  surahSelect: document.getElementById('surahSelect'),
  tafsirSelect: document.getElementById('tafsirSelect'),
  quranVersesList: document.getElementById('quranVersesList'),
  quranLoading: document.getElementById('quranLoading'),
  quranFontUp: document.getElementById('quranFontUp'),
  quranFontDown: document.getElementById('quranFontDown'),

  footerMethodLabel: document.getElementById('footerMethodLabel'),
  cityModal: document.getElementById('cityModal'),
  modalGpsBtn: document.getElementById('modalGpsBtn'),
  citySearchInput: document.getElementById('citySearchInput'),
  cityModalList: document.getElementById('cityModalList'),
  toastContainer: document.getElementById('toastContainer')
};

let currentTimingsData = null;
let currentDateKey = getLocalDateKey();
let lastRenderedNextPrayer = null;
let counterApi = null;
let cityModalInstance = null;
let quranFontSize = 22;
let activeAdhkarPrayerKey = null;

function showToast(title, body = '', accent = 'emerald') {
  const wrapper = document.createElement('div');
  wrapper.className = 'toast align-items-center border-0 show shadow';
  wrapper.setAttribute('role', 'status');
  wrapper.setAttribute('aria-live', 'polite');

  const borderColor = accent === 'gold' ? 'border-warning' : accent === 'danger' ? 'border-danger' : 'border-success';
  wrapper.classList.add('bg-app-surface', 'border-end', 'border-4', borderColor);

  const inner = document.createElement('div');
  inner.className = 'd-flex align-items-start p-3 gap-2';

  const content = document.createElement('div');
  content.className = 'flex-grow-1';
  const titleEl = document.createElement('div');
  titleEl.className = 'fw-bold small';
  titleEl.textContent = title;
  content.appendChild(titleEl);
  if (body) {
    const bodyEl = document.createElement('div');
    bodyEl.className = 'text-app-muted small';
    bodyEl.textContent = body;
    content.appendChild(bodyEl);
  }

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-close btn-close-sm ms-1';
  closeBtn.setAttribute('aria-label', 'إغلاق');
  closeBtn.addEventListener('click', () => wrapper.remove());

  inner.appendChild(content);
  inner.appendChild(closeBtn);
  wrapper.appendChild(inner);
  dom.toastContainer.appendChild(wrapper);

  setTimeout(() => {
    wrapper.classList.remove('show');
    setTimeout(() => wrapper.remove(), 250);
  }, 4200);
}

/* ===========================
   Theme Handling
   =========================== */
const systemDarkQuery = window.matchMedia?.('(prefers-color-scheme: dark)');

function resolveTheme(mode) {
  if (mode === 'system') {
    return systemDarkQuery?.matches ? 'dark' : 'light';
  }
  return mode === 'dark' ? 'dark' : 'light';
}

function applyTheme(mode) {
  const resolved = resolveTheme(mode);
  document.documentElement.setAttribute('data-bs-theme', resolved);
  dom.themeToggleIcon.className = resolved === 'dark' ? 'fa-solid fa-sun text-warning' : 'fa-solid fa-moon';
  dom.themeSelect.value = mode;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', resolved === 'dark' ? '#0b1120' : '#0f766e');
  }
}

/* ===========================
   Dates & Location Labels
   =========================== */
function renderDateAndLocationHeaders() {
  const now = new Date();
  const s = getSettings();
  const loc = getActiveLocation();
  const method = findMethodById(s.method);

  dom.heroHijriDate.textContent = getHijriDate(now, s.hijriOffset);
  dom.heroGregorianDate.textContent = getGregorianDate(now);

  const shortCity = loc.nameAr;
  const fullCity = loc.countryAr ? `${loc.nameAr}، ${loc.countryAr}` : loc.nameAr;
  dom.navCityLabel.textContent = shortCity;
  dom.navCityLabelMobile.textContent = shortCity;
  dom.heroCityLabel.textContent = fullCity;
  dom.gpsStatusText.textContent = `الموقع الحالي: ${fullCity}`;
  dom.prayersMethodSubtitle.textContent = `${method.nameAr} • المذهب: ${Number(s.school) === 1 ? 'الحنفي' : 'الشافعي / الجمهور'}`;
  dom.footerMethodLabel.textContent = method.nameAr;
}

function renderSourceBadge() {
  if (!currentTimingsData) return;
  if (currentTimingsData.source === 'api') {
    dom.heroSourceBadge.innerHTML = '<i class="fa-solid fa-cloud-arrow-down text-success" aria-hidden="true"></i><span>مواقيت محدثة عبر Aladhan API (مخزنة لليوم)</span>';
  } else {
    dom.heroSourceBadge.innerHTML = '<i class="fa-solid fa-shield-halved text-warning" aria-hidden="true"></i><span>حساب فلكي محلي (يعمل دون إنترنت)</span>';
  }
}

/* ===========================
   Prayer Times Grid
   =========================== */
function renderPrayerCards() {
  if (!currentTimingsData?.timings) return;
  const now = new Date();
  const s = getSettings();
  const timings = currentTimingsData.timings;
  const today = getDayRecord(getLocalDateKey(now));
  const loc = getActiveLocation();
  const schedule = getPrayerScheduleState(timings, now, loc.timezone);

  dom.prayerCardsGrid.innerHTML = '';

  for (const meta of PRAYER_META) {
    const isDone = meta.obligatory && Boolean(today.prayers[meta.key]);
    const status = schedule.statuses[meta.key];
    const isNext = status === 'next' && !isDone;
    const isSunrise = !meta.obligatory;

    const col = document.createElement('div');
    col.className = 'col';

    const card = document.createElement('div');
    card.className = 'app-card prayer-card h-100 d-flex flex-column justify-content-between';
    if (isSunrise) card.classList.add('is-sunrise');
    if (isNext) card.classList.add('is-next');
    if (isDone) card.classList.add('is-completed');

    // Badge
    let badgeHtml = '';
    if (isSunrise) {
      badgeHtml = '<span class="badge badge-gold rounded-pill px-2 py-1">شروق الشمس</span>';
    } else if (isDone) {
      badgeHtml = '<span class="badge badge-emerald rounded-pill px-2 py-1 d-inline-flex align-items-center gap-1"><i class="fa-solid fa-check"></i><span>تمت الصلاة</span></span>';
    } else if (status === 'next') {
      badgeHtml = '<span class="badge badge-gold rounded-pill px-2 py-1">القادمة</span>';
    } else if (status === 'passed') {
      badgeHtml = '<span class="badge bg-body-secondary text-app-muted rounded-pill px-2 py-1">مضت</span>';
    } else {
      badgeHtml = '<span class="badge bg-body-secondary text-app-muted rounded-pill px-2 py-1">لاحقاً</span>';
    }

    const iconClass = isDone ? 'fa-solid fa-check' : (meta.faFallback || meta.icon);

    const top = document.createElement('div');
    top.className = 'd-flex align-items-start justify-content-between gap-2 mb-3';
    top.innerHTML = `
      <div class="d-flex align-items-center gap-3">
        <div class="prayer-icon-box" aria-hidden="true">
          <i class="${iconClass}"></i>
        </div>
        <div>
          <h3 class="h5 fw-bold mb-1">${meta.nameAr}</h3>
          <div class="prayer-time tabular-nums">${formatDisplayTime(timings[meta.key], s.timeFormat)}</div>
        </div>
      </div>
      <div>${badgeHtml}</div>
    `;
    card.appendChild(top);

    // Contextual action footer
    if (meta.obligatory) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `btn prayer-toggle-btn w-100 d-inline-flex align-items-center justify-content-center gap-2 ${isDone ? 'is-done' : 'btn-outline-emerald'}`;
      btn.setAttribute('aria-pressed', String(isDone));
      btn.innerHTML = isDone
        ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>تمت الصلاة بحمد الله</span>'
        : '<i class="fa-regular fa-circle-check" aria-hidden="true"></i><span>تمت الصلاة</span>';
      btn.addEventListener('click', () => {
        const nowDone = togglePrayerDone(getLocalDateKey(), meta.key);
        renderPrayerCards();
        renderDailyProgressAndHistory();
        if (nowDone) {
          const totalDone = countPrayersDone(getDayRecord().prayers);
          if (totalDone === 5) {
            showToast('ما شاء الله!', 'أتممت الصلوات الخمس لليوم — تقبل الله منكم', 'gold');
          }
        }
      });
      card.appendChild(btn);
    } else {
      const note = document.createElement('div');
      note.className = 'small text-app-muted border-top pt-2 mt-1 d-flex align-items-center gap-2';
      note.innerHTML = '<i class="fa-solid fa-circle-info text-app-gold" aria-hidden="true"></i><span>وقت معلوماتي (نهاية وقت صلاة الفجر)</span>';
      card.appendChild(note);
    }

    col.appendChild(card);
    dom.prayerCardsGrid.appendChild(col);
  }
}

/* ===========================
   Daily Progress & 7-Day Log
   =========================== */
function renderDailyProgressAndHistory() {
  const s = getSettings();
  const today = getDayRecord();
  const prayersDone = countPrayersDone(today.prayers);
  const prayersPct = Math.round((prayersDone / 5) * 100);
  const dailyGoal = Math.max(10, Number(s.dailyTasbihTarget || 100));
  const tasbihPct = Math.min(100, Math.round((today.tasbihCount / dailyGoal) * 100));
  const streak = getCurrentStreak();

  dom.prayersHeaderSummary.textContent = `${prayersDone} / 5 صلوات`;
  dom.streakDaysCount.textContent = String(streak);

  dom.dailyPrayersLabel.textContent = `${prayersDone} / 5 (${prayersPct}%)`;
  dom.dailyPrayersBar.style.width = `${prayersPct}%`;

  dom.dailyTasbihLabel.textContent = `${today.tasbihCount} / ${dailyGoal} (${tasbihPct}%)`;
  dom.dailyTasbihBar.style.width = `${tasbihPct}%`;

  if (prayersDone === 5 && today.tasbihCount >= dailyGoal) {
    dom.dailyMotivationText.textContent = 'أتممت أهداف اليوم كاملة — ما شاء الله، ثبتك الله وتقبل منك.';
  } else if (today.tasbihCount >= dailyGoal) {
    dom.dailyMotivationText.textContent = 'أتممت هدف التسبيح اليومي! واصل المحافظة على الصلوات الخمس.';
  } else if (today.tasbihCount > 0) {
    const remaining = dailyGoal - today.tasbihCount;
    dom.dailyMotivationText.textContent = `متبقي ${remaining} تسبيحة لإكمال هدفك اليومي.`;
  } else {
    dom.dailyMotivationText.textContent = 'ابدأ بخطوة صغيرة — كل تسبيحة تُحسب في رصيد يومك.';
  }

  // Mini prayer pills
  dom.todayPrayerPills.innerHTML = '';
  for (const p of OBLIGATORY_PRAYERS) {
    const done = Boolean(today.prayers[p.key]);
    const pill = document.createElement('span');
    pill.className = `mini-prayer-pill${done ? ' is-done' : ''}`;
    pill.innerHTML = `${done ? '<i class="fa-solid fa-check"></i>' : ''}${p.nameAr}`;
    dom.todayPrayerPills.appendChild(pill);
  }

  // 7-day rolling log
  const days = getLast7Days();
  dom.historyTableBody.innerHTML = '';
  for (const day of days) {
    const tr = document.createElement('tr');
    if (day.isToday) tr.classList.add('history-row-today');

    const dotsHtml = OBLIGATORY_PRAYERS.map((p) => {
      const done = Boolean(day.prayers[p.key]);
      return `<span class="history-dot${done ? ' is-done' : ''}" title="${p.nameAr}: ${done ? 'تمت' : 'لم تسجل'}"></span>`;
    }).join('');

    tr.innerHTML = `
      <td class="fw-semibold text-nowrap">${day.labelAr}</td>
      <td class="text-center">
        <div class="d-inline-flex align-items-center gap-1" aria-label="${day.prayersDone} من 5 صلوات">${dotsHtml}</div>
      </td>
      <td class="text-center tabular-nums">
        <span class="badge ${day.prayersDone === 5 ? 'badge-emerald' : 'bg-body-secondary text-app-muted'} rounded-pill px-2">${day.prayersDone}/5</span>
      </td>
      <td class="text-start fw-bold tabular-nums">${day.tasbihCount}</td>
    `;
    dom.historyTableBody.appendChild(tr);
  }
}

/* ===========================
   Settings & City Picker UI
   =========================== */
function populateSelectOptions() {
  // Cities dropdown
  dom.citySelect.innerHTML = '';
  for (const city of CITIES) {
    const opt = document.createElement('option');
    opt.value = city.id;
    opt.textContent = `${city.nameAr} — ${city.countryAr}`;
    dom.citySelect.appendChild(opt);
  }

  // Methods dropdown
  dom.methodSelect.innerHTML = '';
  for (const method of CALCULATION_METHODS) {
    const opt = document.createElement('option');
    opt.value = String(method.id);
    opt.textContent = method.nameAr;
    dom.methodSelect.appendChild(opt);
  }
}

function syncSettingsControls() {
  const s = getSettings();
  dom.citySelect.value = s.cityId;
  dom.methodSelect.value = String(s.method);
  dom.schoolSelect.value = String(s.school);
  dom.hijriOffsetSelect.value = String(s.hijriOffset);
  dom.themeSelect.value = s.theme;
  dom.timeFormatSelect.value = s.timeFormat;
  dom.dailyGoalInput.value = String(s.dailyTasbihTarget);
  dom.settingSoundSwitch.checked = Boolean(s.soundEnabled);
  dom.settingHapticSwitch.checked = Boolean(s.hapticsEnabled);
  dom.settingNotifySwitch.checked = Boolean(s.notificationsEnabled);
  dom.notifyLeadSelect.value = String(s.notifyBeforeMinutes);

  // Audio Sync
  dom.globalAudioModeRadios.forEach(r => {
    r.checked = r.value === s.globalAudioMode;
  });
  dom.fridayMuteSwitch.checked = Boolean(s.fridayMute);
  renderPerPrayerAudioControls();

  updateNotificationStatusText();
}

function renderPerPrayerAudioControls() {
  const s = getSettings();
  dom.perPrayerAudioControls.innerHTML = '';
  OBLIGATORY_PRAYERS.forEach(p => {
    const currentMode = s.prayerAudioOverrides?.[p.key] || 'inherit';
    const div = document.createElement('div');
    div.className = 'd-flex align-items-center justify-content-between p-2 rounded bg-app-surface-subtle border mb-1';
    div.innerHTML = `
      <span class="small fw-bold">${p.nameAr}</span>
      <select class="form-select form-select-sm w-auto prayer-audio-sel" data-key="${p.key}">
        <option value="inherit">تلقائي (${s.globalAudioMode === 'full' ? 'أذان' : s.globalAudioMode === 'short' ? 'تكبيرة' : 'صامت'})</option>
        <option value="full" ${currentMode === 'full' ? 'selected' : ''}>أذان كامل</option>
        <option value="short" ${currentMode === 'short' ? 'selected' : ''}>تكبيرة قصيرة</option>
        <option value="mute" ${currentMode === 'mute' ? 'selected' : ''}>صامت</option>
      </select>
    `;
    dom.perPrayerAudioControls.appendChild(div);
  });

  dom.perPrayerAudioControls.querySelectorAll('.prayer-audio-sel').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const key = e.target.getAttribute('data-key');
      const val = e.target.value;
      const overrides = { ...s.prayerAudioOverrides };
      if (val === 'inherit') delete overrides[key];
      else overrides[key] = val;
      updateSettings({ prayerAudioOverrides: overrides });
    });
  });
}

function updateNotificationStatusText() {
  const perm = getNotificationPermission();
  if (perm === 'unsupported') {
    dom.notifyPermissionStatus.textContent = 'المتصفح لا يدعم الإشعارات (سيعمل التنبيه داخل الصفحة)';
  } else if (perm === 'denied') {
    dom.notifyPermissionStatus.textContent = 'الإشعارات محظورة من إعدادات المتصفح';
  } else if (perm === 'granted') {
    dom.notifyPermissionStatus.textContent = 'الإشعارات مفعّلة ومصرح بها';
  } else {
    dom.notifyPermissionStatus.textContent = 'إشعار المتصفح عند دخول الوقت';
  }
}

function renderCityModalList(filterText = '') {
  const q = filterText.trim().toLowerCase();
  const s = getSettings();
  const activeId = s.customLocation ? null : s.cityId;
  dom.cityModalList.innerHTML = '';

  const filtered = CITIES.filter((c) => !q || c.nameAr.includes(q) || c.countryAr.includes(q));
  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'text-center text-app-muted py-3 small';
    empty.textContent = 'لم يتم العثور على مدينة مطابقة';
    dom.cityModalList.appendChild(empty);
    return;
  }

  for (const city of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn city-picker-item d-flex align-items-center justify-content-between px-3${activeId === city.id ? ' active' : ''}`;
    btn.innerHTML = `
      <span class="fw-bold">${city.nameAr}</span>
      <span class="small opacity-75">${city.countryAr}</span>
    `;
    btn.addEventListener('click', () => {
      selectPresetCity(city.id);
      cityModalInstance?.hide();
    });
    dom.cityModalList.appendChild(btn);
  }
}

async function selectPresetCity(cityId) {
  const city = CITIES.find((c) => c.id === cityId);
  const patch = { cityId, customLocation: null };
  if (city?.defaultMethod) {
    patch.method = city.defaultMethod;
  }
  updateSettings(patch);
  syncSettingsControls();
  renderDateAndLocationHeaders();
  renderCityModalList(dom.citySearchInput.value);
  await loadTimings(false);
}

async function handleGpsDetect(triggerBtn) {
  if (!navigator.geolocation) {
    showToast('غير مدعوم', 'المتصفح لا يدعم تحديد الموقع التلقائي', 'danger');
    return;
  }
  const origHtml = triggerBtn.innerHTML;
  triggerBtn.disabled = true;
  triggerBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>جاري التحديد...';

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const { latitude, longitude } = pos.coords;
      const label = await resolveLocationLabel(latitude, longitude);
      updateSettings({
        customLocation: {
          nameAr: label.nameAr,
          countryAr: label.countryAr,
          lat: latitude,
          lng: longitude,
          timezone: label.timezone
        }
      });
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = origHtml;
      renderDateAndLocationHeaders();
      renderCityModalList(dom.citySearchInput.value);
      cityModalInstance?.hide();
      await loadTimings(true);
      showToast('تم تحديث الموقع', `${label.nameAr} — ${label.countryAr}`, 'emerald');
    },
    () => {
      triggerBtn.disabled = false;
      triggerBtn.innerHTML = origHtml;
      showToast('تعذّر تحديد الموقع', 'تأكد من السماح بالوصول للموقع أو اختر مدينتك يدوياً', 'danger');
    },
    { enableHighAccuracy: false, timeout: 8000 }
  );
}

/* ===========================
   Quran & Tafsir Logic
   =========================== */
async function loadSurahList() {
  try {
    const res = await fetch('https://api.alquran.cloud/v1/surah');
    const data = await res.json();
    dom.surahSelect.innerHTML = data.data.map(s => `<option value="${s.number}">${s.number}. ${s.name} (${s.englishName})</option>`).join('');
    
    const lastSurah = localStorage.getItem('lastSurah') || 1;
    dom.surahSelect.value = lastSurah;
    loadSurah(lastSurah);
  } catch (err) {
    showToast('خطأ في الاتصال', 'تعذر تحميل قائمة السور', 'danger');
  }
}

async function loadSurah(num) {
  dom.quranVersesList.innerHTML = '';
  dom.quranLoading.classList.remove('d-none');
  const tafsirEdition = dom.tafsirSelect.value;
  localStorage.setItem('lastSurah', num);

  try {
    const [quranRes, tafsirRes] = await Promise.all([
      fetch(`https://api.alquran.cloud/v1/surah/${num}`),
      fetch(`https://api.alquran.cloud/v1/surah/${num}/${tafsirEdition}`)
    ]);
    const quranData = await quranRes.json();
    const tafsirData = await tafsirRes.json();

    dom.quranLoading.classList.add('d-none');
    
    quranData.data.ayahs.forEach((ayah, idx) => {
      const tafsirAyah = tafsirData.data.ayahs[idx];
      const div = document.createElement('div');
      div.className = 'quran-ayah-item mb-4 pb-3 border-bottom';
      div.innerHTML = `
        <div class="quran-text mb-2 text-end" style="font-size: ${quranFontSize}px; line-height: 2;">
          ${ayah.text} <span class="ayah-number">(${ayah.numberInSurah})</span>
        </div>
        <button class="btn btn-link btn-sm text-app-primary p-0 mb-2 toggle-tafsir-btn">عرض التفسير</button>
        <div class="tafsir-text small text-app-muted d-none bg-app-surface-subtle p-3 rounded">
          ${tafsirAyah.text}
        </div>
      `;
      div.querySelector('.toggle-tafsir-btn').addEventListener('click', (e) => {
        const t = div.querySelector('.tafsir-text');
        t.classList.toggle('d-none');
        e.target.textContent = t.classList.contains('d-none') ? 'عرض التفسير' : 'إخفاء التفسير';
      });
      dom.quranVersesList.appendChild(div);
    });
  } catch (err) {
    dom.quranLoading.classList.add('d-none');
    showToast('خطأ', 'تعذر تحميل بيانات السورة', 'danger');
  }
}

function handleAdhkarTask(prayerKey, prayerNameAr) {
  activeAdhkarPrayerKey = prayerKey;
  dom.adhkarTaskTitle.textContent = `حان وقت أذكار ما بعد صلاة ${prayerNameAr}`;
  dom.adhkarTaskCard.classList.remove('d-none');
}
async function loadTimings(forceRefresh = false) {
  const s = getSettings();
  const loc = getActiveLocation();
  dom.refreshTimingsBtn.classList.add('disabled');
  try {
    currentTimingsData = await fetchPrayerTimings({
      lat: loc.lat,
      lng: loc.lng,
      method: s.method,
      school: s.school,
      timezone: loc.timezone,
      forceRefresh
    });
    renderSourceBadge();
    renderPrayerCards();
    updateTick();
  } finally {
    dom.refreshTimingsBtn.classList.remove('disabled');
  }
}

function updateTick() {
  const now = new Date();
  const newKey = getLocalDateKey(now);

  // Midnight rollover
  if (newKey !== currentDateKey) {
    currentDateKey = newKey;
    renderDateAndLocationHeaders();
    renderDailyProgressAndHistory();
    counterApi?.render();
    loadTimings(false);
    return;
  }

  if (!currentTimingsData?.timings) return;

  const s = getSettings();
  const loc = getActiveLocation();
  const schedule = getPrayerScheduleState(currentTimingsData.timings, now, loc.timezone);
  const nextMeta = PRAYER_META.find((p) => p.key === schedule.nextPrayerKey) || PRAYER_META[0];

  dom.heroNextPrayerName.textContent = schedule.isTomorrow ? `${nextMeta.nameAr} (غداً)` : nextMeta.nameAr;
  dom.heroNextPrayerTime.textContent = formatDisplayTime(schedule.nextPrayerTime, s.timeFormat);
  dom.heroCountdown.textContent = formatCountdown(schedule.remainingMs);

  // Re-render cards only when the active/next prayer changes
  if (lastRenderedNextPrayer !== schedule.nextPrayerKey) {
    lastRenderedNextPrayer = schedule.nextPrayerKey;
    renderPrayerCards();
  }

  checkPrayerNotifications(currentTimingsData.timings, now, showToast, handleAdhkarTask);
}

/* ===========================
   Event Binding & Init
   =========================== */
function bindEvents() {
  // Quran Events
  dom.surahSelect.addEventListener('change', (e) => loadSurah(e.target.value));
  dom.tafsirSelect.addEventListener('change', () => loadSurah(dom.surahSelect.value));
  dom.quranFontUp.addEventListener('click', () => { quranFontSize += 2; loadSurah(dom.surahSelect.value); });
  dom.quranFontDown.addEventListener('click', () => { quranFontSize = Math.max(14, quranFontSize - 2); loadSurah(dom.surahSelect.value); });

  // Adhkar Task Events
  dom.adhkarDoneBtn.addEventListener('click', () => {
    setAdhkarDone(getLocalDateKey(), activeAdhkarPrayerKey, true);
    dom.adhkarTaskCard.classList.add('d-none');
    showToast('تقبل الله!', 'تم تسجيل إتمام الأذكار بنجاح', 'gold');
  });
  dom.adhkarSnoozeBtn.addEventListener('click', () => dom.adhkarTaskCard.classList.add('d-none'));

  // Audio Settings Events
  dom.globalAudioModeRadios.forEach(r => {
    r.addEventListener('change', (e) => updateSettings({ globalAudioMode: e.target.value }));
  });
  dom.fridayMuteSwitch.addEventListener('change', (e) => updateSettings({ fridayMute: e.target.checked }));
  dom.testAudioBtn.addEventListener('click', () => {
    if (testAudioUnlock()) showToast('تم تفعيل الصوت', 'يمكنك الآن سماع التنبيهات والأذان', 'emerald');
  });

  // Navbar theme quick toggle
  dom.themeToggleBtn.addEventListener('click', () => {
    const currentResolved = document.documentElement.getAttribute('data-bs-theme');
    const next = currentResolved === 'dark' ? 'light' : 'dark';
    updateSettings({ theme: next });
    applyTheme(next);
  });

  systemDarkQuery?.addEventListener('change', () => {
    if (getSettings().theme === 'system') applyTheme('system');
  });

  dom.themeSelect.addEventListener('change', (e) => {
    updateSettings({ theme: e.target.value });
    applyTheme(e.target.value);
  });

  dom.refreshTimingsBtn.addEventListener('click', async () => {
    await loadTimings(true);
    showToast('تم تحديث المواقيت', currentTimingsData?.source === 'api' ? 'تم جلب أحدث مواقيت الصلاة' : 'تم الحساب محلياً لعدم توفر الاتصال', 'emerald');
  });

  dom.citySelect.addEventListener('change', (e) => selectPresetCity(e.target.value));
  dom.gpsDetectBtn.addEventListener('click', () => handleGpsDetect(dom.gpsDetectBtn));
  dom.modalGpsBtn.addEventListener('click', () => handleGpsDetect(dom.modalGpsBtn));

  dom.citySearchInput.addEventListener('input', (e) => renderCityModalList(e.target.value));
  dom.cityModal.addEventListener('shown.bs.modal', () => {
    dom.citySearchInput.value = '';
    renderCityModalList('');
    dom.citySearchInput.focus();
  });

  dom.methodSelect.addEventListener('change', async (e) => {
    updateSettings({ method: Number(e.target.value) });
    renderDateAndLocationHeaders();
    await loadTimings(true);
  });

  dom.schoolSelect.addEventListener('change', async (e) => {
    updateSettings({ school: Number(e.target.value) });
    renderDateAndLocationHeaders();
    await loadTimings(true);
  });

  dom.hijriOffsetSelect.addEventListener('change', (e) => {
    updateSettings({ hijriOffset: Number(e.target.value) });
    renderDateAndLocationHeaders();
  });

  dom.timeFormatSelect.addEventListener('change', (e) => {
    updateSettings({ timeFormat: e.target.value });
    renderPrayerCards();
    updateTick();
  });

  dom.dailyGoalInput.addEventListener('change', (e) => {
    const val = Math.max(10, Math.min(10000, Number(e.target.value) || 100));
    e.target.value = String(val);
    updateSettings({ dailyTasbihTarget: val });
    renderDailyProgressAndHistory();
  });

  dom.settingSoundSwitch.addEventListener('change', (e) => {
    updateSettings({ soundEnabled: e.target.checked });
    counterApi?.render();
  });

  dom.settingHapticSwitch.addEventListener('change', (e) => {
    updateSettings({ hapticsEnabled: e.target.checked });
    counterApi?.render();
  });

  dom.settingNotifySwitch.addEventListener('change', async (e) => {
    if (e.target.checked) {
      const perm = await requestNotificationPermission();
      updateSettings({ notificationsEnabled: true });
      updateNotificationStatusText();
      if (perm === 'granted') {
        showToast('تم تفعيل التنبيهات', 'ستصلك إشعارات قبل وأثناء مواقيت الصلاة', 'emerald');
      } else {
        showToast('تنبيه داخل الصفحة فقط', 'يمكنك تفعيل إشعارات المتصفح من إعدادات الموقع', 'gold');
      }
    } else {
      updateSettings({ notificationsEnabled: false });
    }
  });

  dom.notifyLeadSelect.addEventListener('change', (e) => {
    updateSettings({ notifyBeforeMinutes: Number(e.target.value) });
  });

  dom.exportHistoryBtn.addEventListener('click', () => {
    exportHistoryJson();
    showToast('تم التصدير', 'تم تنزيل نسخة احتياطية بصيغة JSON', 'emerald');
  });

  dom.clearHistoryBtn.addEventListener('click', () => {
    if (confirm('هل تريد مسح سجل الصلوات والتسبيح بالكامل؟')) {
      clearAllHistory();
      renderPrayerCards();
      renderDailyProgressAndHistory();
      counterApi?.render();
      showToast('تم مسح السجل', 'تمت إعادة تهيئة سجل المتابعة', 'emerald');
    }
  });

  // Close mobile navbar collapse after clicking an anchor link
  const navCollapse = document.getElementById('mainNavCollapse');
  navCollapse?.querySelectorAll('a.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.bootstrap?.Collapse && navCollapse.classList.contains('show')) {
        window.bootstrap.Collapse.getInstance(navCollapse)?.hide();
      }
    });
  });

  // Re-fetch online status change
  window.addEventListener('online', () => {
    if (currentTimingsData?.source === 'offline') loadTimings(true);
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

async function init() {
  if (window.bootstrap?.Modal) {
    cityModalInstance = new window.bootstrap.Modal(dom.cityModal);
  }

  // Ensure scroll top
  window.scrollTo(0, 0);

  populateSelectOptions();
  applyTheme(getSettings().theme);
  syncSettingsControls();
  renderDateAndLocationHeaders();
  renderCityModalList('');
  renderDailyProgressAndHistory();
  loadSurahList();

  counterApi = initCounter({
    onDailyChange: () => renderDailyProgressAndHistory(),
    onToast: showToast,
    onSettingsSync: () => syncSettingsControls()
  });

  bindEvents();
  await loadTimings(false);
  setInterval(updateTick, 1000);
  registerServiceWorker();
}

document.addEventListener('DOMContentLoaded', init);
