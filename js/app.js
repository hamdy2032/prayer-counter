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
import {
  getDailyAyah,
  getWeeklyAyah,
  fetchSurahList,
  saveReflectionNote,
  getReflectionNote,
  SURAH_JUZ_MAP,
  SURAH_LIST_FALLBACK
} from './quran.js';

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

  // Ayah section
  ayahDayText: document.getElementById('ayahDayText'),
  ayahDayMeaning: document.getElementById('ayahDayMeaning'),
  ayahDayRef: document.getElementById('ayahDayRef'),
  ayahDaySurahName: document.getElementById('ayahDaySurahName'),
  ayahDayReadBtn: document.getElementById('ayahDayReadBtn'),
  ayahWeekText: document.getElementById('ayahWeekText'),
  ayahWeekMeaning: document.getElementById('ayahWeekMeaning'),
  ayahWeekRef: document.getElementById('ayahWeekRef'),
  ayahWeekSurahName: document.getElementById('ayahWeekSurahName'),
  ayahWeekShareBtn: document.getElementById('ayahWeekShareBtn'),
  ayahWeekReflectBtn: document.getElementById('ayahWeekReflectBtn'),

  // Quran Index
  surahIndexGrid: document.getElementById('surahIndexGrid'),
  quranSortToggle: document.getElementById('quranSortToggle'),
  quranSortIcon: document.getElementById('quranSortIcon'),
  quranSortLabel: document.getElementById('quranSortLabel'),

  // Reflection modal
  reflectionModal: document.getElementById('reflectionModal'),
  reflectionAyahRef: document.getElementById('reflectionAyahRef'),
  reflectionAyahDisplay: document.getElementById('reflectionAyahDisplay'),
  reflectionTextarea: document.getElementById('reflectionTextarea'),
  saveReflectionBtn: document.getElementById('saveReflectionBtn'),

  footerMethodLabel: document.getElementById('footerMethodLabel'),
  cityModal: document.getElementById('cityModal'),
  modalGpsBtn: document.getElementById('modalGpsBtn'),
  citySearchInput: document.getElementById('citySearchInput'),
  cityModalList: document.getElementById('cityModalList'),
  toastContainer: document.getElementById('toastContainer'),

  // Prayer Progress Pill
  prayerProgressPill:  document.getElementById('prayerProgressPill'),
  pillPrevName:        document.getElementById('pillPrevName'),
  pillProgressBar:     document.getElementById('pillProgressBar'),
  pillDot:             document.getElementById('pillDot'),
  pillRemaining:       document.getElementById('pillRemaining'),
  pillNextName:        document.getElementById('pillNextName'),
};

let currentTimingsData = null;
let currentDateKey = getLocalDateKey();
let lastRenderedNextPrayer = null;
let counterApi = null;
let cityModalInstance = null;
let reflectionModalInstance = null;

// Quran index state
let quranSortAsc = true;
let quranFilter = 'surah';
let cachedSurahList = null;

// Ayah state for reflection modal
let activeReflectionAyah = null;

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

function handleAdhkarTask(prayerKey, prayerNameAr) {
  activeAdhkarPrayerKey = prayerKey;
  dom.adhkarTaskTitle.textContent = `حان وقت أذكار ما بعد صلاة ${prayerNameAr}`;
  dom.adhkarTaskCard.classList.remove('d-none');
}

let activeAdhkarPrayerKey = null;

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

  // ── Prayer progress pill ──
  updatePrayerProgressPill(schedule, now);

  checkPrayerNotifications(currentTimingsData.timings, now, showToast, handleAdhkarTask);
}

/* ===========================
   Prayer Progress Pill
   =========================== */
function updatePrayerProgressPill(schedule, now) {
  if (!currentTimingsData?.timings || !dom.prayerProgressPill) return;

  const timings   = currentTimingsData.timings;
  const loc       = getActiveLocation();

  // Find the previous obligatory prayer (passed)
  const nextIdx   = PRAYER_META.findIndex(p => p.key === schedule.nextPrayerKey);
  // Walk backwards (skipping Sunrise which is not obligatory) to find the previous timed event
  let prevMeta    = null;
  for (let i = nextIdx - 1; i >= 0; i--) {
    if (timings[PRAYER_META[i].key]) { prevMeta = PRAYER_META[i]; break; }
  }
  if (!prevMeta && !schedule.isTomorrow) {
    // If nextPrayerKey is Fajr and we haven't found a prev, use Isha from yesterday — omit pill
    dom.prayerProgressPill.classList.add('d-none');
    return;
  }

  if (!prevMeta) {
    dom.prayerProgressPill.classList.add('d-none');
    return;
  }

  const { hhmmToMinutes: toMin } = { hhmmToMinutes: (hhmm) => {
    const [h,m] = String(hhmm||'0:0').split(':').map(Number);
    return (h||0)*60+(m||0);
  }};

  const prevMinutes = toMin(timings[prevMeta.key]);
  const nextMinutes = toMin(timings[schedule.nextPrayerKey]);
  const nowMinutes  = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;

  // span from prev to next
  const totalSpan   = nextMinutes - prevMinutes;
  if (totalSpan <= 0) {
    dom.prayerProgressPill.classList.add('d-none');
    return;
  }

  const elapsed     = Math.max(0, Math.min(totalSpan, nowMinutes - prevMinutes));
  const pct         = Math.round((elapsed / totalSpan) * 100);

  const nextMeta    = PRAYER_META.find(p => p.key === schedule.nextPrayerKey) || PRAYER_META[0];
  const remainMin   = Math.floor(schedule.remainingMs / 60000);
  const remainSec   = Math.floor((schedule.remainingMs % 60000) / 1000);
  const remainLabel = remainMin > 0
    ? `بعد ${remainMin}:${String(remainSec).padStart(2,'0')}`
    : `بعد ${remainSec}ث`;

  dom.pillPrevName.textContent      = prevMeta.nameAr;
  dom.pillNextName.textContent      = nextMeta.nameAr;
  dom.pillRemaining.textContent     = remainLabel;
  dom.pillProgressBar.style.width   = `${pct}%`;
  dom.pillDot.style.left            = `${pct}%`;

  dom.prayerProgressPill.classList.remove('d-none');
}

/* ===========================
   Ayah Section
   =========================== */
function renderAyahSection() {
  const day = getDailyAyah();
  const week = getWeeklyAyah();

  // Day card
  dom.ayahDayText.textContent = day.text;
  dom.ayahDayMeaning.textContent = day.meaning;
  dom.ayahDayRef.textContent = day.ref;
  dom.ayahDaySurahName.textContent = day.surahNameAr;
  dom.ayahDayReadBtn.href = `surah.html?id=${day.surah}`;
  dom.ayahDayReadBtn.target = '_blank';

  // Week card
  dom.ayahWeekText.textContent = week.text;
  dom.ayahWeekMeaning.textContent = week.meaning;
  dom.ayahWeekRef.textContent = week.ref;
  dom.ayahWeekSurahName.textContent = week.surahNameAr;
}

/* ===========================
   Quran Index
   =========================== */

/** Convert Arabic-Indic digits to Arabic numerals for display */
function toArabicNumerals(n) {
  return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
}

function renderSurahIndex(surahs, sortAsc = true, filter = 'surah') {
  const grid = dom.surahIndexGrid;
  grid.innerHTML = '';

  let list = [...surahs];

  if (filter === 'revelation') {
    // Sort Meccan first then Medinan, keeping number order within each group
    list.sort((a, b) => {
      const rank = { Meccan: 0, Medinan: 1 };
      const rA = rank[a.revelationType] ?? 0;
      const rB = rank[b.revelationType] ?? 0;
      if (rA !== rB) return rA - rB;
      return sortAsc ? a.number - b.number : b.number - a.number;
    });
  } else {
    list.sort((a, b) => sortAsc ? a.number - b.number : b.number - a.number);
  }

  if (filter === 'juz') {
    // Group by juz
    let lastJuz = null;
    for (const surah of list) {
      const juz = SURAH_JUZ_MAP[surah.number] || 1;
      if (juz !== lastJuz) {
        lastJuz = juz;
        // Juz divider (spans full row)
        const dividerCol = document.createElement('div');
        dividerCol.className = 'col-12';
        dividerCol.innerHTML = `
          <div class="quran-juz-divider">
            <span class="quran-juz-label">الجزء ${toArabicNumerals(juz)}</span>
          </div>
        `;
        grid.appendChild(dividerCol);
      }
      grid.appendChild(buildSurahCard(surah));
    }
  } else {
    for (const surah of list) {
      grid.appendChild(buildSurahCard(surah));
    }
  }
}

function buildSurahCard(surah) {
  const revelAr = surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
  const col = document.createElement('div');
  col.className = 'col';
  col.innerHTML = `
    <a href="surah.html?id=${surah.number}" class="surah-card-link" target="_blank" rel="noopener">
      <div class="surah-index-card app-card p-3 d-flex align-items-center gap-3 h-100">
        <div class="surah-num-diamond flex-shrink-0">
          <span>${toArabicNumerals(surah.number)}</span>
        </div>
        <div class="flex-grow-1 min-w-0">
          <div class="surah-name-ar">${surah.name}</div>
          <div class="small text-app-muted">${revelAr}</div>
        </div>
        <div class="text-end text-app-muted small tabular-nums flex-shrink-0">${toArabicNumerals(surah.numberOfAyahs)} آية</div>
      </div>
    </a>
  `;
  return col;
}

async function loadQuranIndex() {
  try {
    cachedSurahList = await fetchSurahList();
  } catch {
    cachedSurahList = SURAH_LIST_FALLBACK;
  }
  if (!cachedSurahList || cachedSurahList.length === 0) {
    cachedSurahList = SURAH_LIST_FALLBACK;
  }
  renderSurahIndex(cachedSurahList, quranSortAsc, quranFilter);
}

/* ===========================
   99 Names of Allah
   =========================== */
const ASMAA_HUSNA = [
  {num:1,name:'الله',meaning:'الاسم الجامع لجميع الصفات'},
  {num:2,name:'الرحمن',meaning:'بالغ الرحمة واسعها'},
  {num:3,name:'الرحيم',meaning:'دائم الرحمة بعباده'},
  {num:4,name:'الملك',meaning:'المالك لكل شيء'},
  {num:5,name:'القدوس',meaning:'المنزَّه عن كل نقص'},
  {num:6,name:'السلام',meaning:'السالم من كل عيب'},
  {num:7,name:'المؤمن',meaning:'المصدِّق لرسله'},
  {num:8,name:'المهيمن',meaning:'الرقيب على خلقه'},
  {num:9,name:'العزيز',meaning:'الغالب الذي لا يُغلب'},
  {num:10,name:'الجبار',meaning:'الذي جبر كسر عباده'},
  {num:11,name:'المتكبر',meaning:'ذو الكبرياء والعظمة'},
  {num:12,name:'الخالق',meaning:'الذي خلق كل شيء'},
  {num:13,name:'البارئ',meaning:'الخالق المبدع'},
  {num:14,name:'المصور',meaning:'الذي صوَّر الخلق'},
  {num:15,name:'الغفار',meaning:'كثير المغفرة'},
  {num:16,name:'القهار',meaning:'الغالب على كل شيء'},
  {num:17,name:'الوهاب',meaning:'كثير العطاء'},
  {num:18,name:'الرزاق',meaning:'ممد الخلق بالرزق'},
  {num:19,name:'الفتاح',meaning:'يفتح أبواب الرحمة'},
  {num:20,name:'العليم',meaning:'المحيط علمه بكل شيء'},
  {num:21,name:'القابض',meaning:'يقبض الأرزاق بحكمة'},
  {num:22,name:'الباسط',meaning:'يبسط الأرزاق بجود'},
  {num:23,name:'الخافض',meaning:'يخفض من يشاء'},
  {num:24,name:'الرافع',meaning:'يرفع أولياءه'},
  {num:25,name:'المعز',meaning:'يُعزّ من يشاء'},
  {num:26,name:'المذل',meaning:'يذلّ من يشاء'},
  {num:27,name:'السميع',meaning:'يسمع كل شيء'},
  {num:28,name:'البصير',meaning:'يرى كل شيء'},
  {num:29,name:'الحكم',meaning:'الحاكم العدل'},
  {num:30,name:'العدل',meaning:'الموصوف بالعدل'},
  {num:31,name:'اللطيف',meaning:'يلطف بعباده'},
  {num:32,name:'الخبير',meaning:'العالم بخفايا الأمور'},
  {num:33,name:'الحليم',meaning:'لا يعجل بالعقوبة'},
  {num:34,name:'العظيم',meaning:'ذو العظمة والجلال'},
  {num:35,name:'الغفور',meaning:'غفور واسع المغفرة'},
  {num:36,name:'الشكور',meaning:'يشكر القليل'},
  {num:37,name:'العلي',meaning:'المتعالي فوق خلقه'},
  {num:38,name:'الكبير',meaning:'ذو الكبرياء'},
  {num:39,name:'الحفيظ',meaning:'يحفظ عباده'},
  {num:40,name:'المقيت',meaning:'يُقيت عباده'},
  {num:41,name:'الحسيب',meaning:'الكافي الحاسب'},
  {num:42,name:'الجليل',meaning:'ذو الجلال'},
  {num:43,name:'الكريم',meaning:'الجواد الكريم'},
  {num:44,name:'الرقيب',meaning:'الحافظ المراقب'},
  {num:45,name:'المجيب',meaning:'يجيب الدعاء'},
  {num:46,name:'الواسع',meaning:'واسع الفضل'},
  {num:47,name:'الحكيم',meaning:'الحاكم بالحكمة'},
  {num:48,name:'الودود',meaning:'يحب عباده'},
  {num:49,name:'المجيد',meaning:'ذو المجد'},
  {num:50,name:'الباعث',meaning:'يبعث الخلق'},
  {num:51,name:'الشهيد',meaning:'شاهد على كل شيء'},
  {num:52,name:'الحق',meaning:'الثابت الوجود'},
  {num:53,name:'الوكيل',meaning:'الكافي المتوكَّل عليه'},
  {num:54,name:'القوي',meaning:'ذو القوة التامة'},
  {num:55,name:'المتين',meaning:'شديد القوة'},
  {num:56,name:'الولي',meaning:'ناصر أوليائه'},
  {num:57,name:'الحميد',meaning:'المستحق للحمد'},
  {num:58,name:'المحصي',meaning:'يُحصي كل شيء'},
  {num:59,name:'المبدئ',meaning:'يبدأ الخلق'},
  {num:60,name:'المعيد',meaning:'يُعيد الخلق'},
  {num:61,name:'المحيي',meaning:'يُحيي من يشاء'},
  {num:62,name:'المميت',meaning:'يُميت من يشاء'},
  {num:63,name:'الحي',meaning:'دائم الحياة'},
  {num:64,name:'القيوم',meaning:'القائم بكل شيء'},
  {num:65,name:'الواجد',meaning:'لا يفتقر لشيء'},
  {num:66,name:'الماجد',meaning:'ذو المجد والكرم'},
  {num:67,name:'الواحد',meaning:'لا شريك له'},
  {num:68,name:'الأحد',meaning:'المتفرد بالوحدانية'},
  {num:69,name:'الصمد',meaning:'الذي يُقصد في الحاجات'},
  {num:70,name:'القادر',meaning:'القدير على كل شيء'},
  {num:71,name:'المقتدر',meaning:'البالغ القدرة'},
  {num:72,name:'المقدم',meaning:'يُقدِّم من يشاء'},
  {num:73,name:'المؤخر',meaning:'يُؤخر من يشاء'},
  {num:74,name:'الأول',meaning:'السابق لكل شيء'},
  {num:75,name:'الآخر',meaning:'الباقي بعد كل شيء'},
  {num:76,name:'الظاهر',meaning:'الظاهر بآياته'},
  {num:77,name:'الباطن',meaning:'المحتجب عن الأبصار'},
  {num:78,name:'الوالي',meaning:'المتولي للأمور'},
  {num:79,name:'المتعالي',meaning:'العلي الأعلى'},
  {num:80,name:'البر',meaning:'الواسع الإحسان'},
  {num:81,name:'التواب',meaning:'يقبل التوبة'},
  {num:82,name:'المنتقم',meaning:'ينتقم من الظالمين'},
  {num:83,name:'العفو',meaning:'يعفو ويصفح'},
  {num:84,name:'الرؤوف',meaning:'شديد الرحمة'},
  {num:85,name:'مالك الملك',meaning:'يملك الملك'},
  {num:86,name:'ذو الجلال',meaning:'ذو العظمة والإكرام'},
  {num:87,name:'المقسط',meaning:'العادل المنصف'},
  {num:88,name:'الجامع',meaning:'يجمع الخلق'},
  {num:89,name:'الغني',meaning:'المستغني عن كل شيء'},
  {num:90,name:'المغني',meaning:'يُغني من يشاء'},
  {num:91,name:'المانع',meaning:'يمنع ما يشاء'},
  {num:92,name:'الضار',meaning:'يضر من يشاء'},
  {num:93,name:'النافع',meaning:'ينفع من يشاء'},
  {num:94,name:'النور',meaning:'منوِّر القلوب'},
  {num:95,name:'الهادي',meaning:'يهدي من يشاء'},
  {num:96,name:'البديع',meaning:'مبدع الخلق بلا مثال'},
  {num:97,name:'الباقي',meaning:'الدائم لا يفنى'},
  {num:98,name:'الوارث',meaning:'يرث الأرض ومن عليها'},
  {num:99,name:'الرشيد',meaning:'الموصوف بالرشد'}
];

function renderAsmaaGrid() {
  const grid = document.getElementById('asmaaGrid');
  if (!grid) return;
  grid.innerHTML = '';
  for (const a of ASMAA_HUSNA) {
    const col = document.createElement('div');
    col.className = 'col';
    col.innerHTML = `
      <div class="asmaa-card">
        <div class="asmaa-num">${toArabicNumerals(a.num)}</div>
        <span class="asmaa-name">${a.name}</span>
        <span class="asmaa-meaning">${a.meaning}</span>
      </div>`;
    grid.appendChild(col);
  }
}

/* ===========================
   Selected Duas
   =========================== */
const DUA_DATA = [
  // Quranic duas
  { id:'q1', cat:'quran', title:'دعاء الغفران', surahRef:'البقرة ٢٨٦',
    arabic:'رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا',
    translation:'ربنا لا تؤاخذنا إن نسينا أو أخطأنا، ربنا ولا تحمل علينا إصرًا كما حملته على الذين من قبلنا.' },
  { id:'q2', cat:'quran', title:'دعاء الهداية', surahRef:'آل عمران ٨',
    arabic:'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    translation:'ربنا لا تُزغ قلوبنا بعد إذ هديتنا وهب لنا من لدنك رحمة، إنك أنت الوهاب.' },
  { id:'q3', cat:'quran', title:'دعاء الذرية الصالحة', surahRef:'الفرقان ٧٤',
    arabic:'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    translation:'ربنا هب لنا من أزواجنا وذرياتنا قرة أعين واجعلنا للمتقين إمامًا.' },
  // Nabawi duas
  { id:'n1', cat:'nabawi', title:'دعاء الكرب', surahRef:'حديث شريف',
    arabic:'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ',
    translation:'اللهم إني أعوذ بك من الهم والحزن والعجز والكسل والجبن والبخل وضلع الدين وغلبة الرجال.' },
  { id:'n2', cat:'nabawi', title:'دعاء الاستخارة', surahRef:'حديث شريف',
    arabic:'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِن فَضْلِكَ الْعَظِيمِ',
    translation:'اللهم إني أستخيرك بعلمك وأستقدرك بقدرتك وأسألك من فضلك العظيم.' },
  { id:'n3', cat:'nabawi', title:'دعاء الصباح', surahRef:'حديث شريف',
    arabic:'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
    translation:'اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور.' },
  // Morning / Evening
  { id:'m1', cat:'morning', title:'آية الكرسي', surahRef:'البقرة ٢٥٥', reps: 1,
    arabic:'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    translation:'الله لا إله إلا هو الحي القيوم، لا تأخذه سنة ولا نوم — تُقرأ مرة عند النوم وصباحاً ومساءً.' },
  { id:'m2', cat:'morning', title:'أصبحنا وأصبح الملك لله', surahRef:'دعاء النبي ﷺ', reps: 1,
    arabic:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    translation:'أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له — يُقرأ صباحاً، وعند المساء: أمسينا وأمسى الملك لله.' },
  { id:'m3', cat:'morning', title:'اللهم بك أصبحنا', surahRef:'دعاء النبي ﷺ', reps: 1,
    arabic:'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',
    translation:'اللهم بك أصبحنا وبك أمسينا وبك نحيا وبك نموت وإليك النشور.' },
  { id:'m4', cat:'morning', title:'سيد الاستغفار', surahRef:'حديث شريف', reps: 1,
    arabic:'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    translation:'سيد الاستغفار — أفضل صيغ الاستغفار، من قالها في الصباح أو المساء وتوفي من يومه دخل الجنة.' },
  { id:'m5', cat:'morning', title:'بسم الله الذي لا يضر', surahRef:'حديث شريف', reps: 3,
    arabic:'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    translation:'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم — ثلاث مرات صباحاً ومساءً.' },
  { id:'m6', cat:'morning', title:'رضيت بالله رباً', surahRef:'حديث شريف', reps: 3,
    arabic:'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    translation:'رضيت بالله رباً وبالإسلام ديناً وبمحمد ﷺ نبياً — ثلاث مرات، حق على الله أن يُرضيه يوم القيامة.' },
  { id:'m7', cat:'morning', title:'أعوذ بكلمات الله التامات', surahRef:'حديث شريف', reps: 3,
    arabic:'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    translation:'أعوذ بكلمات الله التامات من شر ما خلق — ثلاث مرات مساءً، لم يضره حميد ولا حية.' },
  { id:'m8', cat:'morning', title:'سبحان الله وبحمده', surahRef:'حديث شريف', reps: 100,
    arabic:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    translation:'سبحان الله وبحمده — مئة مرة صباحاً ومساءً، حُطَّت خطاياه وإن كانت مثل زبد البحر.' },
  { id:'m9', cat:'morning', title:'لا إله إلا الله وحده لا شريك له', surahRef:'حديث شريف', reps: 10,
    arabic:'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    translation:'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير — عشر مرات صباحاً.' },
  { id:'m10', cat:'morning', title:'اللهم إني أسألك العافية', surahRef:'حديث شريف', reps: 1,
    arabic:'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي',
    translation:'اللهم إني أسألك العافية في الدنيا والآخرة.' },
  { id:'m11', cat:'morning', title:'اللهم إني أسألك علماً نافعاً', surahRef:'حديث شريف', reps: 1,
    arabic:'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    translation:'اللهم إني أسألك علماً نافعاً ورزقاً طيباً وعملاً متقبلاً — صباح كل يوم.' },
  { id:'m12', cat:'morning', title:'حسبي الله لا إله إلا هو', surahRef:'التوبة ١٢٩', reps: 7,
    arabic:'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    translation:'حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم — سبع مرات صباحاً ومساءً.' },
  { id:'m13', cat:'morning', title:'المعوذات (الإخلاص والمعوذتان)', surahRef:'حديث شريف', reps: 3,
    arabic:'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    translation:'قراءة سورة الإخلاص والفلق والناس ثلاث مرات صباحاً ومساءً — تكفي من كل شيء.' },
  { id:'m14', cat:'morning', title:'اللهم عافني في بدني', surahRef:'حديث شريف', reps: 1,
    arabic:'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ',
    translation:'اللهم عافني في بدني، اللهم عافني في سمعي، اللهم عافني في بصري، لا إله إلا أنت.' },
  // Distress / Relief
  { id:'d1', cat:'distress', title:'دعاء الفرج', surahRef:'الأنبياء ٨٧',
    arabic:'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    translation:'لا إله إلا أنت سبحانك إني كنت من الظالمين — دعاء يونس عليه السلام.' },
  { id:'d2', cat:'distress', title:'دعاء الغمّ', surahRef:'حديث شريف',
    arabic:'اللَّهُمَّ رَحْمَتَكَ أَرْجُو، فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَٰهَ إِلَّا أَنتَ',
    translation:'اللهم رحمتك أرجو فلا تكلني إلى نفسي طرفة عين وأصلح لي شأني كله، لا إله إلا أنت.' }
];

let activeDuaCat = 'all';

function renderDuaCards(cat) {
  activeDuaCat = cat;
  const grid = document.getElementById('duaCardsGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const list = cat === 'all' ? DUA_DATA : DUA_DATA.filter(d => d.cat === cat);

  for (const dua of list) {
    const col = document.createElement('div');
    col.className = 'col-12 col-md-6';
    const catLabel = { quran:'قرآنية', nabawi:'نبوية', morning:'صباح ومساء', distress:'الكرب والفرج' }[dua.cat] || '';
    const repBadge = dua.reps && dua.reps > 1
      ? `<span class="badge badge-gold rounded-pill px-2 py-1 small me-1 tabular-nums">×${toArabicNumerals(dua.reps)}</span>`
      : '';

    col.innerHTML = `
      <div class="dua-card h-100">
        <div class="dua-card-header">
          <span class="fw-bold small">${dua.title}</span>
          <div class="d-flex align-items-center gap-2">
            ${repBadge}
            <span class="badge badge-gold rounded-pill px-2 py-1 small">${catLabel}</span>
            <span class="small text-app-muted">${dua.surahRef}</span>
          </div>
        </div>
        <div class="dua-card-body">
          <div class="dua-arabic-text mb-2">${dua.arabic}</div>
          <div class="dua-translation">${dua.translation}</div>
        </div>
        <div class="dua-card-footer">
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary dua-copy-btn d-inline-flex align-items-center gap-1 px-3"
                    data-text="${dua.arabic.replace(/"/g,'&quot;')}">
              <i class="fa-regular fa-copy"></i><span>نسخ</span>
            </button>
            ${dua.reps > 1 ? `
            <div class="dua-tap-counter d-inline-flex align-items-center gap-1 border rounded-pill px-2 py-1"
                 data-target="${dua.reps}" data-id="${dua.id}">
              <button type="button" class="btn btn-link btn-sm p-0 dua-tap-btn" aria-label="عَدّ">
                <i class="fa-solid fa-hand-pointer text-app-primary"></i>
              </button>
              <span class="dua-tap-count tabular-nums fw-bold text-app-primary small">٠</span>
              <span class="text-app-muted small">/</span>
              <span class="text-app-muted small tabular-nums">${toArabicNumerals(dua.reps)}</span>
              <button type="button" class="btn btn-link btn-sm p-0 dua-tap-reset ms-1 text-app-muted" aria-label="إعادة">
                <i class="fa-solid fa-rotate-left" style="font-size:.7rem;"></i>
              </button>
            </div>` : ''}
          </div>
          <span class="small text-app-muted"><i class="fa-solid fa-book-quran me-1 text-app-primary"></i>${dua.surahRef}</span>
        </div>
      </div>`;
    grid.appendChild(col);
  }

  // Bind copy buttons
  grid.querySelectorAll('.dua-copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const text = btn.getAttribute('data-text');
      try {
        await navigator.clipboard.writeText(text);
        btn.classList.add('copied');
        btn.querySelector('span').textContent = 'تم النسخ ✓';
        setTimeout(() => {
          btn.classList.remove('copied');
          btn.querySelector('span').textContent = 'نسخ';
        }, 2200);
      } catch {
        showToast('تعذّر النسخ', 'حاول يدوياً', 'danger');
      }
    });
  });

  // Bind tap counters
  grid.querySelectorAll('.dua-tap-counter').forEach(counter => {
    const target   = parseInt(counter.getAttribute('data-target'), 10);
    const tapBtn   = counter.querySelector('.dua-tap-btn');
    const countEl  = counter.querySelector('.dua-tap-count');
    const resetBtn = counter.querySelector('.dua-tap-reset');
    let count = 0;

    function updateCount(n) {
      count = Math.min(target, Math.max(0, n));
      countEl.textContent = toArabicNumerals(count);
      if (count >= target) {
        counter.classList.add('dua-tap-done');
        countEl.closest('.dua-tap-counter').querySelector('.dua-tap-btn i').className =
          'fa-solid fa-circle-check text-app-primary';
      } else {
        counter.classList.remove('dua-tap-done');
        countEl.closest('.dua-tap-counter').querySelector('.dua-tap-btn i').className =
          'fa-solid fa-hand-pointer text-app-primary';
      }
    }

    tapBtn.addEventListener('click', () => updateCount(count + 1));
    resetBtn.addEventListener('click', (e) => { e.stopPropagation(); updateCount(0); });
  });
}

/* ===========================
   Ibtihalt audio players
   =========================== */
function initIbtihaltPlayers() {
  const sharedAudio = document.getElementById('ibtihaltAudioEl');
  if (!sharedAudio) return;

  let activeCard        = null;
  let errorToastShown   = false;   // prevent stacked error toasts

  function resetErrorFlag() {
    errorToastShown = false;
  }

  document.querySelectorAll('.ibtihalt-play-btn').forEach(btn => {
    const card   = btn.closest('.ibtihalt-card');
    const fill   = card.querySelector('.ibtihalt-progress-fill');
    const timeEl = card.querySelector('.ibtihalt-time');

    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-src');
      const isPlaying = !sharedAudio.paused && activeCard === card;

      if (isPlaying) {
        sharedAudio.pause();
        btn.innerHTML = '<i class="fa-solid fa-play"></i>';
        return;
      }

      // Stop previous card's UI
      if (activeCard && activeCard !== card) {
        const prevBtn  = activeCard.querySelector('.ibtihalt-play-btn');
        const prevFill = activeCard.querySelector('.ibtihalt-progress-fill');
        const prevTime = activeCard.querySelector('.ibtihalt-time');
        if (prevBtn)  prevBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
        if (prevFill) prevFill.style.width = '0%';
        if (prevTime) prevTime.textContent = '٠:٠٠';
      }

      activeCard = card;
      errorToastShown = false;

      // Show loading spinner
      btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>';
      btn.disabled = true;

      sharedAudio.src = src;
      sharedAudio.load();

      const onCanPlay = () => {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
        sharedAudio.removeEventListener('canplay', onCanPlay);
        sharedAudio.removeEventListener('error', onError);
      };

      const onError = () => {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-play"></i>';
        sharedAudio.removeEventListener('canplay', onCanPlay);
        sharedAudio.removeEventListener('error', onError);
        if (!errorToastShown) {
          errorToastShown = true;
          showToast('تعذّر تحميل الملف', 'تحقق من الاتصال بالإنترنت', 'danger');
          setTimeout(resetErrorFlag, 5000);
        }
        activeCard = null;
      };

      sharedAudio.addEventListener('canplay', onCanPlay, { once: true });
      sharedAudio.addEventListener('error', onError, { once: true });

      sharedAudio.play().catch(() => {
        onError();
      });

      sharedAudio.ontimeupdate = () => {
        if (!sharedAudio.duration || activeCard !== card) return;
        const pct = (sharedAudio.currentTime / sharedAudio.duration) * 100;
        fill.style.width = `${pct}%`;
        const m = Math.floor(sharedAudio.currentTime / 60);
        const s = Math.floor(sharedAudio.currentTime % 60);
        timeEl.textContent = `${toArabicNumerals(m)}:${toArabicNumerals(String(s).padStart(2,'0'))}`;
      };

      sharedAudio.onended = () => {
        if (activeCard === card) {
          btn.innerHTML = '<i class="fa-solid fa-play"></i>';
          fill.style.width = '0%';
          timeEl.textContent = '٠:٠٠';
          activeCard = null;
        }
      };
    });
  });
}

/* ===========================
   Event Binding & Init
   =========================== */
function bindEvents() {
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

  // ---- Quran filter tabs ----
  document.querySelectorAll('.quran-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.quran-tab-btn').forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      quranFilter = btn.getAttribute('data-filter');
      if (cachedSurahList) renderSurahIndex(cachedSurahList, quranSortAsc, quranFilter);
    });
  });

  // ---- Quran sort toggle ----
  dom.quranSortToggle.addEventListener('click', () => {
    quranSortAsc = !quranSortAsc;
    dom.quranSortIcon.className = quranSortAsc
      ? 'fa-solid fa-arrow-up-wide-short'
      : 'fa-solid fa-arrow-down-wide-short';
    dom.quranSortLabel.textContent = quranSortAsc ? 'ترتيب: تصاعدي' : 'ترتيب: تنازلي';
    if (cachedSurahList) renderSurahIndex(cachedSurahList, quranSortAsc, quranFilter);
  });

  // ---- Dua category tabs ----
  document.querySelectorAll('.dua-cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.dua-cat-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderDuaCards(btn.getAttribute('data-cat'));
    });
  });

  // ---- Ayah share ----
  dom.ayahWeekShareBtn.addEventListener('click', () => {
    const week = getWeeklyAyah();
    const shareText = `${week.text}\n\n${week.surahNameAr} — ${week.ref}`;
    if (navigator.share) {
      navigator.share({ title: 'آية الأسبوع', text: shareText }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(shareText).then(() => {
        showToast('تم النسخ', 'تم نسخ الآية إلى الحافظة', 'emerald');
      }).catch(() => {
        showToast('النسخ غير مدعوم', 'يرجى نسخ الآية يدوياً', 'gold');
      });
    }
  });

  // ---- Ayah reflect ----
  dom.ayahWeekReflectBtn.addEventListener('click', () => {
    const week = getWeeklyAyah();
    activeReflectionAyah = week;
    dom.reflectionAyahRef.textContent = `${week.surahNameAr} — ${week.ref}`;
    dom.reflectionAyahDisplay.textContent = week.text;
    dom.reflectionTextarea.value = getReflectionNote(week.surah, week.ayah);
    reflectionModalInstance?.show();
  });

  // ---- Save reflection ----
  dom.saveReflectionBtn.addEventListener('click', () => {
    if (!activeReflectionAyah) return;
    const text = dom.reflectionTextarea.value.trim();
    if (!text) return;
    saveReflectionNote(activeReflectionAyah.surah, activeReflectionAyah.ayah, text);
    reflectionModalInstance?.hide();
    showToast('تم حفظ التدبر', 'تم حفظ ملاحظاتك بنجاح', 'gold');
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

  // Re-fetch on online status change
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
    reflectionModalInstance = new window.bootstrap.Modal(dom.reflectionModal);
  }

  // Ensure scroll top
  window.scrollTo(0, 0);

  populateSelectOptions();
  applyTheme(getSettings().theme);
  syncSettingsControls();
  renderDateAndLocationHeaders();
  renderCityModalList('');
  renderDailyProgressAndHistory();

  // Render Ayah section (synchronous, uses curated pool)
  renderAyahSection();

  counterApi = initCounter({
    onDailyChange: () => renderDailyProgressAndHistory(),
    onToast: showToast,
    onSettingsSync: () => syncSettingsControls()
  });

  bindEvents();

  // Load prayer timings and quran index in parallel
  await Promise.all([
    loadTimings(false),
    loadQuranIndex()
  ]);

  // Render new sections
  renderAsmaaGrid();
  renderDuaCards('all');
  initIbtihaltPlayers();

  setInterval(updateTick, 1000);
  registerServiceWorker();
}

document.addEventListener('DOMContentLoaded', init);
