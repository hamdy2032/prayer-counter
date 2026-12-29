import {
  addTasbihToToday,
  getCounterState,
  getDayRecord,
  getSettings,
  updateCounterState,
  updateSettings
} from './storage.js';
import { playSequenceComplete, playStepComplete, playTap, vibrateComplete, vibrateTap } from './audio-haptics.js';

const RING_CIRCUMFERENCE = 2 * Math.PI * 108; // ~678.58

export const DHIKR_PRESETS = [
  { id: 'subhanallah', label: 'سبحان الله', target: 33 },
  { id: 'alhamdulillah', label: 'الحمد لله', target: 33 },
  { id: 'allahuakbar', label: 'الله أكبر', target: 34 },
  { id: 'tahlil', label: 'لا إله إلا الله وحده لا شريك له', target: 100 },
  { id: 'istighfar', label: 'أستغفر الله العظيم', target: 100 },
  { id: 'salawat', label: 'اللهم صلِّ على محمد', target: 100 }
];

const POST_PRAYER_SEQUENCE = [
  { label: 'سبحان الله', target: 33 },
  { label: 'الحمد لله', target: 33 },
  { label: 'الله أكبر', target: 34 }
];

export function initCounter({ onDailyChange, onToast, onSettingsSync }) {
  const el = {
    modeSequenceBtn: document.getElementById('modeSequenceBtn'),
    modeFreeBtn: document.getElementById('modeFreeBtn'),
    sequenceStepsBar: document.getElementById('sequenceStepsBar'),
    presetChipsBar: document.getElementById('presetChipsBar'),
    activeDhikrText: document.getElementById('activeDhikrText'),
    activeTargetLabel: document.getElementById('activeTargetLabel'),
    sequenceTotalWrap: document.getElementById('sequenceTotalWrap'),
    sequenceProgressText: document.getElementById('sequenceProgressText'),
    mainTapBtn: document.getElementById('mainTapBtn'),
    mainCountNum: document.getElementById('mainCountNum'),
    mainCountSub: document.getElementById('mainCountSub'),
    mainRingProgress: document.getElementById('mainRingProgress'),
    counterProgressBar: document.getElementById('counterProgressBar'),
    counterProgressBarWrap: document.getElementById('counterProgressBarWrap'),
    counterPercentLabel: document.getElementById('counterPercentLabel'),
    counterUndoBtn: document.getElementById('counterUndoBtn'),
    counterResetBtn: document.getElementById('counterResetBtn'),
    todayTasbihInline: document.getElementById('todayTasbihInline'),
    counterSoundToggle: document.getElementById('counterSoundToggle'),
    counterHapticToggle: document.getElementById('counterHapticToggle'),
    openFocusModeBtn: document.getElementById('openFocusModeBtn'),
    heroFocusModeBtn: document.getElementById('heroFocusModeBtn'),

    // Focus modal mirrors
    focusModeModal: document.getElementById('focusModeModal'),
    focusSequenceBadge: document.getElementById('focusSequenceBadge'),
    focusDhikrText: document.getElementById('focusDhikrText'),
    focusTapBtn: document.getElementById('focusTapBtn'),
    focusCountNum: document.getElementById('focusCountNum'),
    focusCountSub: document.getElementById('focusCountSub'),
    focusRingProgress: document.getElementById('focusRingProgress'),
    focusTodayTotal: document.getElementById('focusTodayTotal'),
    focusSoundToggle: document.getElementById('focusSoundToggle'),
    focusHapticToggle: document.getElementById('focusHapticToggle'),
    focusResetBtn: document.getElementById('focusResetBtn'),

    // Custom Dhikr modal
    customDhikrModal: document.getElementById('customDhikrModal'),
    customDhikrForm: document.getElementById('customDhikrForm'),
    customDhikrInput: document.getElementById('customDhikrInput'),
    customTargetInput: document.getElementById('customTargetInput')
  };

  let wakeLock = null;
  let focusModalInstance = null;
  let customModalInstance = null;
  if (window.bootstrap?.Modal) {
    focusModalInstance = new window.bootstrap.Modal(el.focusModeModal);
    customModalInstance = new window.bootstrap.Modal(el.customDhikrModal);
  }

  function getActiveDhikr() {
    const c = getCounterState();
    if (c.mode === 'sequence') {
      const idx = Math.max(0, Math.min(POST_PRAYER_SEQUENCE.length - 1, Number(c.sequenceIndex || 0)));
      return { ...POST_PRAYER_SEQUENCE[idx], idx };
    }
    if (c.presetId === 'custom') {
      return { label: c.customLabel || 'ذكر مخصص', target: Math.max(1, Number(c.customTarget || 100)) };
    }
    const preset = DHIKR_PRESETS.find((p) => p.id === c.presetId) || DHIKR_PRESETS[0];
    return { label: preset.label, target: preset.target };
  }

  function getSequenceTotal(currentIdx, currentCount) {
    let total = currentCount;
    for (let i = 0; i < currentIdx; i++) {
      total += POST_PRAYER_SEQUENCE[i].target;
    }
    return total;
  }

  function spawnRipple(btn, event) {
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 0.5;
    const circle = document.createElement('span');
    circle.className = 'counter-ripple';
    circle.style.width = `${size}px`;
    circle.style.height = `${size}px`;

    const clientX = event?.clientX ?? rect.left + rect.width / 2;
    const clientY = event?.clientY ?? rect.top + rect.height / 2;
    circle.style.left = `${clientX - rect.left - size / 2}px`;
    circle.style.top = `${clientY - rect.top - size / 2}px`;

    btn.appendChild(circle);
    setTimeout(() => circle.remove(), 520);
  }

  function renderFeedbackIcons() {
    const s = getSettings();
    const soundPairs = [
      [el.counterSoundToggle, s.soundEnabled],
      [el.focusSoundToggle, s.soundEnabled]
    ];
    for (const [btn, enabled] of soundPairs) {
      if (!btn) continue;
      btn.setAttribute('aria-pressed', String(enabled));
      btn.innerHTML = enabled
        ? '<i class="fa-solid fa-volume-high" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-volume-xmark text-danger" aria-hidden="true"></i>';
    }

    const hapticPairs = [
      [el.counterHapticToggle, s.hapticsEnabled],
      [el.focusHapticToggle, s.hapticsEnabled]
    ];
    for (const [btn, enabled] of hapticPairs) {
      if (!btn) continue;
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('opacity-50', !enabled);
    }
  }

  function renderSequenceBar(activeIdx) {
    el.sequenceStepsBar.innerHTML = '';
    POST_PRAYER_SEQUENCE.forEach((step, idx) => {
      const pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'sequence-step';
      if (idx < activeIdx) pill.classList.add('is-done');
      if (idx === activeIdx) pill.classList.add('is-active');
      pill.textContent = `${idx + 1}. ${step.label} (${step.target})`;
      pill.addEventListener('click', () => {
        updateCounterState({ sequenceIndex: idx, count: 0 });
        render();
      });
      el.sequenceStepsBar.appendChild(pill);
    });
  }

  function renderPresetsBar(activePresetId) {
    el.presetChipsBar.innerHTML = '';
    DHIKR_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `preset-chip${activePresetId === preset.id ? ' active' : ''}`;
      btn.textContent = `${preset.label} (${preset.target})`;
      btn.addEventListener('click', () => {
        updateCounterState({ presetId: preset.id, count: 0 });
        render();
      });
      el.presetChipsBar.appendChild(btn);
    });

    const customBtn = document.createElement('button');
    customBtn.type = 'button';
    customBtn.className = `preset-chip d-inline-flex align-items-center gap-1${activePresetId === 'custom' ? ' active' : ''}`;
    customBtn.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i><span>مخصص</span>';
    customBtn.addEventListener('click', () => {
      const c = getCounterState();
      el.customDhikrInput.value = c.customLabel || '';
      el.customTargetInput.value = c.customTarget || 100;
      customModalInstance?.show();
    });
    el.presetChipsBar.appendChild(customBtn);
  }

  function render() {
    const c = getCounterState();
    const active = getActiveDhikr();
    const count = Math.max(0, Number(c.count || 0));
    const target = Math.max(1, Number(active.target || 33));
    const ratio = Math.min(1, count / target);
    const pct = Math.round(ratio * 100);
    const offset = RING_CIRCUMFERENCE * (1 - ratio);
    const todayTotal = getDayRecord().tasbihCount;

    // Mode switch button visuals
    const isSeq = c.mode === 'sequence';
    el.modeSequenceBtn.className = `btn d-inline-flex align-items-center justify-content-center gap-2 ${isSeq ? 'btn-emerald' : 'btn-outline-emerald'}`;
    el.modeFreeBtn.className = `btn d-inline-flex align-items-center justify-content-center gap-2 ${!isSeq ? 'btn-emerald' : 'btn-outline-emerald'}`;
    el.sequenceStepsBar.classList.toggle('d-none', !isSeq);
    el.presetChipsBar.classList.toggle('d-none', isSeq);
    el.sequenceTotalWrap.classList.toggle('d-none', !isSeq);

    if (isSeq) {
      renderSequenceBar(active.idx);
      const seqTotal = Math.min(100, getSequenceTotal(active.idx, count));
      el.sequenceProgressText.textContent = `${seqTotal} / 100`;
      el.focusSequenceBadge.textContent = `تسبيح بعد الصلاة • خطوة ${active.idx + 1} من 3 (${seqTotal}/100)`;
      el.focusSequenceBadge.classList.remove('d-none');
    } else {
      renderPresetsBar(c.presetId);
      el.focusSequenceBadge.classList.add('d-none');
    }

    // Main Workspace
    el.activeDhikrText.textContent = active.label;
    el.activeTargetLabel.textContent = String(target);
    el.mainCountNum.textContent = String(count);
    el.mainCountSub.textContent = `من ${target}`;
    el.mainRingProgress.style.strokeDashoffset = String(offset);
    el.mainRingProgress.classList.toggle('is-complete', count >= target);

    el.counterProgressBar.style.width = `${pct}%`;
    el.counterProgressBarWrap.setAttribute('aria-valuenow', String(pct));
    el.counterPercentLabel.textContent = `${pct}%`;
    el.todayTasbihInline.textContent = String(todayTotal);

    // Focus Modal mirror
    el.focusDhikrText.textContent = active.label;
    el.focusCountNum.textContent = String(count);
    el.focusCountSub.textContent = `من ${target}`;
    el.focusRingProgress.style.strokeDashoffset = String(offset);
    el.focusRingProgress.classList.toggle('is-complete', count >= target);
    el.focusTodayTotal.textContent = String(todayTotal);

    renderFeedbackIcons();
  }

  function handleTap(btn, event) {
    spawnRipple(btn, event);
    const c = getCounterState();
    const active = getActiveDhikr();
    const nextCount = Number(c.count || 0) + 1;

    addTasbihToToday(1);
    onDailyChange?.();

    if (c.mode === 'sequence') {
      if (nextCount >= active.target) {
        if (active.idx < POST_PRAYER_SEQUENCE.length - 1) {
          const nextStep = POST_PRAYER_SEQUENCE[active.idx + 1];
          playStepComplete();
          vibrateComplete();
          updateCounterState({ sequenceIndex: active.idx + 1, count: 0 });
          onToast?.(`اكتمل ${active.label}`, `الانتقال الآن إلى: ${nextStep.label} (${nextStep.target})`, 'emerald');
        } else {
          playSequenceComplete();
          vibrateComplete();
          updateCounterState({ sequenceIndex: 0, count: 0 });
          onToast?.('تقبل الله منكم', 'أتممت تسبيح بعد الصلاة كاملاً (100 تسبيحة)!', 'gold');
        }
      } else {
        playTap();
        vibrateTap();
        updateCounterState({ count: nextCount });
      }
    } else {
      updateCounterState({ count: nextCount });
      if (nextCount === active.target) {
        playStepComplete();
        vibrateComplete();
        onToast?.('أحسنت! اكتمل الهدف', `أتممت ${active.target} من "${active.label}"`, 'gold');
      } else {
        playTap();
        vibrateTap();
      }
    }

    render();
  }

  function handleUndo() {
    const c = getCounterState();
    if (Number(c.count || 0) <= 0) return;
    updateCounterState({ count: c.count - 1 });
    addTasbihToToday(-1);
    onDailyChange?.();
    render();
  }

  function handleReset() {
    const c = getCounterState();
    if (c.count === 0 && (c.mode !== 'sequence' || c.sequenceIndex === 0)) return;
    updateCounterState({ count: 0, sequenceIndex: c.mode === 'sequence' ? 0 : c.sequenceIndex });
    render();
    onToast?.('تمت إعادة العداد', 'بدأ العد من جديد من الصفر', 'emerald');
  }

  function toggleSound() {
    const next = !getSettings().soundEnabled;
    updateSettings({ soundEnabled: next });
    renderFeedbackIcons();
    onSettingsSync?.();
  }

  function toggleHaptics() {
    const next = !getSettings().hapticsEnabled;
    updateSettings({ hapticsEnabled: next });
    renderFeedbackIcons();
    onSettingsSync?.();
  }

  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator) {
        wakeLock = await navigator.wakeLock.request('screen');
      }
    } catch {
      wakeLock = null;
    }
  }

  function releaseWakeLock() {
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
  }

  // Event Bindings
  el.modeSequenceBtn.addEventListener('click', () => {
    updateCounterState({ mode: 'sequence', sequenceIndex: 0, count: 0 });
    render();
  });

  el.modeFreeBtn.addEventListener('click', () => {
    updateCounterState({ mode: 'free', count: 0 });
    render();
  });

  el.mainTapBtn.addEventListener('click', (e) => handleTap(el.mainTapBtn, e));
  el.focusTapBtn.addEventListener('click', (e) => handleTap(el.focusTapBtn, e));

  el.counterUndoBtn.addEventListener('click', handleUndo);
  el.counterResetBtn.addEventListener('click', handleReset);
  el.focusResetBtn.addEventListener('click', handleReset);

  el.counterSoundToggle.addEventListener('click', toggleSound);
  el.focusSoundToggle.addEventListener('click', toggleSound);
  el.counterHapticToggle.addEventListener('click', toggleHaptics);
  el.focusHapticToggle.addEventListener('click', toggleHaptics);

  el.openFocusModeBtn.addEventListener('click', () => focusModalInstance?.show());
  el.heroFocusModeBtn?.addEventListener('click', () => focusModalInstance?.show());

  el.focusModeModal.addEventListener('shown.bs.modal', acquireWakeLock);
  el.focusModeModal.addEventListener('hidden.bs.modal', releaseWakeLock);

  el.customDhikrForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const label = el.customDhikrInput.value.trim();
    const target = Math.max(1, Math.min(10000, Number(el.customTargetInput.value) || 100));
    if (!label) return;
    updateCounterState({
      mode: 'free',
      presetId: 'custom',
      customLabel: label,
      customTarget: target,
      count: 0
    });
    customModalInstance?.hide();
    render();
  });

  // Spacebar shortcut when Focus Mode is open
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space' && el.focusModeModal.classList.contains('show')) {
      e.preventDefault();
      el.focusTapBtn.classList.add('is-pressed');
      handleTap(el.focusTapBtn, null);
      setTimeout(() => el.focusTapBtn.classList.remove('is-pressed'), 100);
    }
  });

  render();

  return { render };
}
