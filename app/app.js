import {
  LEXICONS,
  STUDY_LEVELS,
  TOP_BINGO_STEMS,
  LexiconEngine,
  getLexiconInfo,
  getStudyLevel,
  phaseForDay,
  tileScore,
  isHighValueWord,
  isVowelHeavy
} from './engine.js';

// ============================================================
// Persistent State (LocalStorage)
// ============================================================
const LS_KEY = 'emamoke_d_pwa_state_v1';

function loadSavedState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return {};
}

const saved = loadSavedState();

const state = {
  lexiconId: saved.lexiconId || 'csw24',
  lexicon: new LexiconEngine(''),
  loadingLexicon: true,
  lexCache: new Map(),

  // Screen routing
  screen: 'splash',
  timerMode: 'pvp', // 'pvp' | 'broadcaster'

  // Timer settings & runtime
  timer: {
    p1Name: saved.p1Name || 'PLAYER 1',
    p2Name: saved.p2Name || 'PLAYER 2',
    p1Color: saved.p1Color || '#1565c0',
    p2Color: saved.p2Color || '#b71c1c',
    initialSec: saved.initialSec ?? 25 * 60,
    fontSize: saved.fontSize ?? 68,
    overtimeEnabled: saved.overtimeEnabled ?? true,
    soundEnabled: saved.soundEnabled ?? true,
    flipTop: saved.flipTop ?? true,
    p1Ms: (saved.initialSec ?? 25 * 60) * 1000,
    p2Ms: (saved.initialSec ?? 25 * 60) * 1000,
    activePlayer: 0, // 0=idle/paused, 1=p1 running, 2=p2 running
    lastRunningPlayer: 0,
    paused: true,
    lastTickTs: 0,
    rafId: null,
    wakeLock: null
  },

  // Search state
  search: {
    query: '',
    mode: 'PATTERN',
    sort: 'DECREASING',
    tab: 'WORDS',
    limit: 200,
    filter: { minLength: null, maxLength: null, startsWith: '', endsWith: '', mustContain: '' },
    results: []
  },

  // Daily Study state
  study: {
    levelId: saved.studyLevelId || 'beginner',
    day: Math.max(1, Math.min(365, saved.selectedDay || 1)),
    completedDays: new Set(saved.completedDays || []),
    masteredWords: new Set(saved.masteredWords || []),
    bookmarkedWords: new Set(saved.bookmarkedWords || []),
    weakWords: new Set(saved.weakWords || []),
    streakCount: saved.streakCount || 0,
    lastStudiedDate: saved.lastStudiedDate || '',
    bestQuizStreak: saved.bestQuizStreak || 0,
    reminderEnabled: saved.reminderEnabled ?? true,
    reminderHour: saved.reminderHour ?? 0,
    reminderMinute: saved.reminderMinute ?? 0,
    dailyPopupEnabled: saved.dailyPopupEnabled ?? true,
    lastPopupDate: saved.lastPopupDate || '',
    tab: 'LIST',
    wordFilter: 'ALL',
    filterText: '',
    displayLimit: 200,
    flashcardIdx: 0,
    flashcardRevealed: false,
    hookIdx: 0,
    hookRevealed: false,
    quizQ: null,
    quizAnsweredCorrectly: null,
    quizCorrect: 0,
    quizTotal: 0,
    quizCombo: 0
  }
};

function saveState() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      lexiconId: state.lexiconId,
      p1Name: state.timer.p1Name,
      p2Name: state.timer.p2Name,
      p1Color: state.timer.p1Color,
      p2Color: state.timer.p2Color,
      initialSec: state.timer.initialSec,
      fontSize: state.timer.fontSize,
      overtimeEnabled: state.timer.overtimeEnabled,
      soundEnabled: state.timer.soundEnabled,
      flipTop: state.timer.flipTop,
      studyLevelId: state.study.levelId,
      selectedDay: state.study.day,
      completedDays: Array.from(state.study.completedDays),
      masteredWords: Array.from(state.study.masteredWords),
      bookmarkedWords: Array.from(state.study.bookmarkedWords),
      weakWords: Array.from(state.study.weakWords),
      streakCount: state.study.streakCount,
      lastStudiedDate: state.study.lastStudiedDate,
      bestQuizStreak: state.study.bestQuizStreak,
      reminderEnabled: state.study.reminderEnabled,
      reminderHour: state.study.reminderHour,
      reminderMinute: state.study.reminderMinute,
      dailyPopupEnabled: state.study.dailyPopupEnabled,
      lastPopupDate: state.study.lastPopupDate
    }));
  } catch { /* storage quota ignore */ }
}

// ============================================================
// Audio Helper (iOS Safari-safe Web Audio API)
// ============================================================
let audioCtx = null;
function playBeep(freq = 660, durationMs = 70, gainVal = 0.14) {
  if (!state.timer.soundEnabled) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + durationMs / 1000);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + durationMs / 1000);
  } catch { /* ignore */ }
}

async function setWakeLock(active) {
  try {
    if (active && 'wakeLock' in navigator) {
      if (!state.timer.wakeLock) {
        state.timer.wakeLock = await navigator.wakeLock.request('screen');
      }
    } else if (!active && state.timer.wakeLock) {
      await state.timer.wakeLock.release();
      state.timer.wakeLock = null;
    }
  } catch { /* ignore */ }
}

// ============================================================
// Utility Helpers
// ============================================================
function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function todayDateKey(offsetDays = 0) {
  const d = new Date();
  if (offsetDays) d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function localTimeZoneLabel() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {
    return 'Local Time';
  }
}

function formatReminderTime(h, m) {
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
}

function recordStudyActivityToday() {
  const today = todayDateKey(0);
  if (state.study.lastStudiedDate === today) return;
  const yest = todayDateKey(-1);
  state.study.streakCount = state.study.lastStudiedDate === yest ? state.study.streakCount + 1 : 1;
  state.study.lastStudiedDate = today;
  saveState();
}

function formatClock(ms) {
  const neg = ms < 0;
  const absSec = neg ? Math.floor(Math.abs(ms) / 1000) : Math.ceil(ms / 1000);
  const mins = Math.floor(absSec / 60);
  const secs = absSec % 60;
  return `${neg ? '-' : ''}${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function overtimePenalty(ms) {
  if (ms >= 0 || !state.timer.overtimeEnabled) return 0;
  const overSec = Math.floor(Math.abs(ms) / 1000);
  return (Math.floor(overSec / 60) + 1) * 10;
}

// ============================================================
// Modal Controller
// ============================================================
const modalBackdrop = document.getElementById('modal-backdrop');
const modalCard = document.getElementById('modal-card');

function openModal(html, onBind) {
  modalCard.innerHTML = html;
  modalBackdrop.classList.add('open');
  if (onBind) onBind(modalCard);
}

function closeModal() {
  modalBackdrop.classList.remove('open');
  modalCard.innerHTML = '';
}

modalBackdrop.addEventListener('click', (e) => {
  if (e.target === modalBackdrop) closeModal();
});

// ============================================================
// Navigation
// ============================================================
function showScreen(name) {
  state.screen = name;
  document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
  const target = document.getElementById(`screen-${name}`);
  if (target) target.classList.add('active');

  if (name === 'menu') renderMenu();
  else if (name === 'timer') renderTimer();
  else if (name === 'search') {
    runSearch();
    renderSearch();
  } else if (name === 'study') {
    renderStudy();
  }

  if (name !== 'timer') {
    pauseTimer(false);
  }
}

// ============================================================
// Lexicon Loader
// ============================================================
async function loadLexicon(id) {
  const info = getLexiconInfo(id);
  state.lexiconId = info.id;
  state.loadingLexicon = true;
  saveState();
  updateLexiconLabels();

  if (state.lexCache.has(info.id)) {
    state.lexicon = state.lexCache.get(info.id);
    state.loadingLexicon = false;
    onLexiconReady();
    return;
  }

  try {
    const resp = await fetch(info.file);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const txt = await resp.text();
    const engine = new LexiconEngine(txt);
    state.lexCache.set(info.id, engine);
    state.lexicon = engine;
  } catch (err) {
    console.error('Lexicon load error:', err);
  } finally {
    state.loadingLexicon = false;
    onLexiconReady();
  }
}

function onLexiconReady() {
  updateLexiconLabels();
  if (state.screen === 'menu') renderMenu();
  if (state.screen === 'search') { runSearch(); renderSearch(); }
  if (state.screen === 'study') { resetStudyDrills(); renderStudy(); }
}

function updateLexiconLabels() {
  const info = getLexiconInfo(state.lexiconId);
  const countStr = state.loadingLexicon ? `Loading ${info.code}...` : `${info.code} • ${state.lexicon.totalCount.toLocaleString()} Words ▾`;
  const menuLexBtn = document.getElementById('menu-lex-btn');
  if (menuLexBtn) menuLexBtn.textContent = countStr;
  const searchLexBtn = document.querySelector('#search-lex-btn span');
  if (searchLexBtn) searchLexBtn.textContent = info.code;
  const studyLexBtn = document.getElementById('study-lex-btn');
  if (studyLexBtn) studyLexBtn.textContent = `365-DAY ${info.code} ▾`;
}

function openLexiconPicker() {
  const html = `
    <div class="modal-title">Select Scrabble Lexicon</div>
    <div class="modal-sub">Latest official tournament wordlists (CSW24 default). Cached offline after first load.</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${LEXICONS.map((l) => `
        <button class="list-option ${l.id === state.lexiconId ? 'selected' : ''}" data-lex="${l.id}" type="button">
          <div class="len-badge mono">${esc(l.code)}</div>
          <div style="flex:1;">
            <div style="font-weight:900;font-size:14px;">${esc(l.code)}</div>
            <div style="font-size:11px;color:var(--muted);">${esc(l.fullName)}</div>
          </div>
          ${l.id === state.lexiconId ? '<span style="color:var(--orange);font-weight:900;">✓</span>' : ''}
        </button>
      `).join('')}
    </div>
    <button class="big-btn dark" id="lex-close" type="button">CLOSE</button>
  `;
  openModal(html, (root) => {
    root.querySelectorAll('[data-lex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal();
        loadLexicon(btn.dataset.lex);
      });
    });
    root.querySelector('#lex-close').addEventListener('click', closeModal);
  });
}

// ============================================================
// Main Menu
// ============================================================
function renderMenu() {
  updateLexiconLabels();
  const level = getStudyLevel(state.study.levelId);
  document.getElementById('menu-study-pill').textContent = `${level.shortBadge} • Day ${state.study.day}/365`;
  document.getElementById('menu-study-sub').textContent = `7 Levels (${level.shortBadge}) • 365-Day Plan, Hooks, Speed Quiz & Cheat Sheets`;

  const spotCard = document.getElementById('menu-spotlight');
  if (!state.loadingLexicon && state.lexicon.totalCount > 0) {
    const word = state.lexicon.wordOfTheDay(state.study.day, level);
    if (word) {
      const h = state.lexicon.hooks(word);
      const phase = phaseForDay(state.study.day, level);
      document.getElementById('spot-title').textContent = `DAY ${state.study.day} • ${level.title.toUpperCase()}`;
      document.getElementById('spot-phase').textContent = phase.shortTitle;
      document.getElementById('spot-front').textContent = h.front ? h.front.toLowerCase() : '';
      document.getElementById('spot-word').textContent = word;
      document.getElementById('spot-back').textContent = h.back ? h.back.toLowerCase() : '';
      spotCard.style.display = 'block';
    }
  } else {
    spotCard.style.display = 'none';
  }
}

// ============================================================
// Timer Screen (P vs P & Broadcaster)
// ============================================================
let lastAlertSecond = { 1: null, 2: null };

function renderTimer() {
  const t = state.timer;
  const note = document.getElementById('broadcaster-note');
  note.classList.toggle('hidden', state.timerMode !== 'broadcaster');

  const p1Panel = document.getElementById('p1-panel');
  const p2Panel = document.getElementById('p2-panel');
  p1Panel.style.background = t.p1Color;
  p2Panel.style.background = t.p2Color;
  p1Panel.classList.toggle('rotated', t.flipTop && window.innerHeight >= window.innerWidth);

  document.getElementById('p1-name').textContent = t.p1Name;
  document.getElementById('p2-name').textContent = t.p2Name;

  const d1 = document.getElementById('p1-digits');
  const d2 = document.getElementById('p2-digits');
  d1.textContent = formatClock(t.p1Ms);
  d2.textContent = formatClock(t.p2Ms);
  d1.style.fontSize = `${t.fontSize}px`;
  d2.style.fontSize = `${t.fontSize}px`;

  p1Panel.classList.toggle('active-turn', !t.paused && t.activePlayer === 1);
  p2Panel.classList.toggle('active-turn', !t.paused && t.activePlayer === 2);
  p1Panel.classList.toggle('inactive-turn', !t.paused && t.activePlayer === 2);
  p2Panel.classList.toggle('inactive-turn', !t.paused && t.activePlayer === 1);
  p1Panel.classList.toggle('overtime', t.p1Ms < 0);
  p2Panel.classList.toggle('overtime', t.p2Ms < 0);

  const pen1 = overtimePenalty(t.p1Ms);
  const pen2 = overtimePenalty(t.p2Ms);
  document.getElementById('p1-meta').textContent = pen1 > 0
    ? `OVERTIME -${pen1} PTS`
    : (!t.paused && t.activePlayer === 1 ? 'RUNNING — TAP TO SWITCH' : (t.paused ? 'TAP TO START P2' : 'WAITING'));
  document.getElementById('p2-meta').textContent = pen2 > 0
    ? `OVERTIME -${pen2} PTS`
    : (!t.paused && t.activePlayer === 2 ? 'RUNNING — TAP TO SWITCH' : (t.paused ? 'TAP TO START P1' : 'WAITING'));

  const pauseBtn = document.getElementById('timer-pause-btn');
  pauseBtn.textContent = t.paused ? (t.lastRunningPlayer ? 'RESUME' : 'START') : 'PAUSE';
}

function timerLoop(ts) {
  const t = state.timer;
  if (t.paused || !t.activePlayer) return;
  if (t.lastTickTs) {
    const dt = Math.min(500, ts - t.lastTickTs);
    if (t.activePlayer === 1) {
      t.p1Ms -= dt;
      checkLowTimeBeep(1, t.p1Ms);
    } else if (t.activePlayer === 2) {
      t.p2Ms -= dt;
      checkLowTimeBeep(2, t.p2Ms);
    }
  }
  t.lastTickTs = ts;
  renderTimer();
  t.rafId = requestAnimationFrame(timerLoop);
}

function checkLowTimeBeep(player, ms) {
  const sec = Math.ceil(ms / 1000);
  if (sec <= 10 && sec > 0 && lastAlertSecond[player] !== sec) {
    lastAlertSecond[player] = sec;
    playBeep(880, 60, 0.14);
  } else if (sec === 0 && lastAlertSecond[player] !== 0) {
    lastAlertSecond[player] = 0;
    playBeep(330, 320, 0.25);
  }
}

function startTurn(player) {
  const t = state.timer;
  t.activePlayer = player;
  t.lastRunningPlayer = player;
  t.paused = false;
  t.lastTickTs = performance.now();
  playBeep(player === 1 ? 620 : 740, 55, 0.12);
  setWakeLock(true);
  if (t.rafId) cancelAnimationFrame(t.rafId);
  t.rafId = requestAnimationFrame(timerLoop);
  renderTimer();
}

function pauseTimer(beep = true) {
  const t = state.timer;
  if (t.rafId) cancelAnimationFrame(t.rafId);
  t.rafId = null;
  if (!t.paused && beep) playBeep(440, 75, 0.12);
  t.paused = true;
  t.lastTickTs = 0;
  setWakeLock(false);
  renderTimer();
}

function resetTimer() {
  pauseTimer(false);
  const t = state.timer;
  t.p1Ms = t.initialSec * 1000;
  t.p2Ms = t.initialSec * 1000;
  t.activePlayer = 0;
  t.lastRunningPlayer = 0;
  lastAlertSecond = { 1: null, 2: null };
  renderTimer();
}

// Word Checker Modal (All-or-Nothing ACCEPTED / UNACCEPTED — NO PTS counter)
function openWordCheckerModal() {
  pauseTimer(false);
  const info = getLexiconInfo(state.lexiconId);
  const html = `
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <div class="modal-title">WORD CHECKER (${esc(info.code)})</div>
      <button id="chk-lex" class="btn-chip" style="color:var(--cyan);" type="button">${esc(info.code)} ▾</button>
    </div>
    <div class="modal-sub">Enter one or more words separated by spaces or commas. Shows all-or-nothing ACCEPTED / UNACCEPTED.</div>
    <textarea id="chk-input" class="modal-input mono" rows="3" placeholder="e.g. QAT ZA QI" style="text-transform:uppercase;font-size:18px;font-weight:900;"></textarea>
    <div id="chk-result"></div>
    <div class="action-row">
      <button id="chk-clear" class="big-btn dark" type="button">CLEAR</button>
      <button id="chk-go" class="big-btn green" type="button">CHECK</button>
    </div>
    <button id="chk-close" class="big-btn dark" type="button">CLOSE</button>
  `;
  openModal(html, (root) => {
    const input = root.querySelector('#chk-input');
    const resDiv = root.querySelector('#chk-result');
    setTimeout(() => input.focus(), 50);

    const doCheck = () => {
      const words = input.value.toUpperCase().split(/[^A-Z]+/).filter(Boolean);
      if (!words.length) {
        resDiv.innerHTML = '';
        return;
      }
      if (state.loadingLexicon) {
        resDiv.innerHTML = '<div class="modal-sub" style="text-align:center;">Loading lexicon...</div>';
        return;
      }
      const allValid = words.every((w) => state.lexicon.contains(w));
      playBeep(allValid ? 880 : 240, allValid ? 110 : 240, 0.18);
      resDiv.innerHTML = `
        <div class="checker-result ${allValid ? 'accepted' : 'unaccepted'}">
          ${allValid ? 'ACCEPTED' : 'UNACCEPTED'}
          <div style="font-size:12px;font-weight:700;letter-spacing:0.5px;margin-top:4px;opacity:0.9;">
            ${words.length} word${words.length === 1 ? '' : 's'} checked in ${esc(getLexiconInfo(state.lexiconId).code)}
          </div>
        </div>
      `;
    };

    root.querySelector('#chk-go').addEventListener('click', doCheck);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doCheck(); }
    });
    root.querySelector('#chk-clear').addEventListener('click', () => {
      input.value = '';
      resDiv.innerHTML = '';
      input.focus();
    });
    root.querySelector('#chk-lex').addEventListener('click', () => openLexiconPicker());
    root.querySelector('#chk-close').addEventListener('click', closeModal);
  });
}

// Timer Settings Modal (Quick Time Presets: ONLY 25m, 20m, 15m, 10m — highlighted immediately!)
function openTimerSettingsModal() {
  pauseTimer(false);
  const t = state.timer;
  let draftMin = Math.floor(t.initialSec / 60);
  let draftSec = t.initialSec % 60;
  let selectedPreset = [25, 20, 15, 10].includes(draftMin) && draftSec === 0 ? draftMin : null;

  const html = `
    <div class="modal-title">Timer Settings</div>
    <div>
      <label class="field-label">Quick Time Presets</label>
      <div class="preset-grid" id="set-presets">
        ${[25, 20, 15, 10].map((m) => `
          <button class="preset-btn ${selectedPreset === m ? 'selected' : ''}" data-preset="${m}" type="button">
            ${selectedPreset === m ? '✓ ' : ''}${m}m
          </button>
        `).join('')}
      </div>
      <div id="set-preset-summary" style="font-size:12px;font-weight:800;color:var(--gold);margin-top:6px;">
        Selected Time: ${String(draftMin).padStart(2, '0')}:${String(draftSec).padStart(2, '0')}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div>
        <label class="field-label">Minutes</label>
        <input id="set-min" class="modal-input mono" type="number" min="0" max="180" value="${draftMin}" />
      </div>
      <div>
        <label class="field-label">Seconds</label>
        <input id="set-sec" class="modal-input mono" type="number" min="0" max="59" value="${draftSec}" />
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div>
        <label class="field-label">Player 1 Name</label>
        <input id="set-p1n" class="modal-input" type="text" value="${esc(t.p1Name)}" />
      </div>
      <div>
        <label class="field-label">Player 2 Name</label>
        <input id="set-p2n" class="modal-input" type="text" value="${esc(t.p2Name)}" />
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div>
        <label class="field-label">P1 Color</label>
        <input id="set-p1c" class="modal-input" type="color" value="${esc(t.p1Color)}" style="height:42px;padding:4px;" />
      </div>
      <div>
        <label class="field-label">P2 Color</label>
        <input id="set-p2c" class="modal-input" type="color" value="${esc(t.p2Color)}" style="height:42px;padding:4px;" />
      </div>
    </div>
    <div>
      <label class="field-label">Clock Font Size: <span id="set-fs-lbl">${t.fontSize}px</span></label>
      <input id="set-fs" type="range" min="40" max="110" value="${t.fontSize}" style="width:100%;" />
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:13px;font-weight:700;">Overtime Penalty (-10 pts/min)</span>
      <input id="set-ot" type="checkbox" ${t.overtimeEnabled ? 'checked' : ''} style="width:20px;height:20px;" />
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:13px;font-weight:700;">Countdown &amp; Switch Sound</span>
      <input id="set-snd" type="checkbox" ${t.soundEnabled ? 'checked' : ''} style="width:20px;height:20px;" />
    </div>
    <div class="action-row">
      <button id="set-cancel" class="big-btn dark" type="button">CANCEL</button>
      <button id="set-save" class="big-btn orange" type="button">SAVE &amp; APPLY</button>
    </div>
  `;

  openModal(html, (root) => {
    const minEl = root.querySelector('#set-min');
    const secEl = root.querySelector('#set-sec');
    const summaryEl = root.querySelector('#set-preset-summary');
    const presetBtns = root.querySelectorAll('[data-preset]');

    const refreshPresetUI = () => {
      const m = Math.max(0, parseInt(minEl.value, 10) || 0);
      const s = Math.max(0, Math.min(59, parseInt(secEl.value, 10) || 0));
      summaryEl.textContent = `Selected Time: ${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      presetBtns.forEach((b) => {
        const pm = parseInt(b.dataset.preset, 10);
        const match = pm === m && s === 0;
        b.classList.toggle('selected', match);
        b.textContent = `${match ? '✓ ' : ''}${pm}m`;
      });
    };

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        minEl.value = btn.dataset.preset;
        secEl.value = '0';
        refreshPresetUI();
      });
    });
    minEl.addEventListener('input', refreshPresetUI);
    secEl.addEventListener('input', refreshPresetUI);

    const fsEl = root.querySelector('#set-fs');
    fsEl.addEventListener('input', () => {
      root.querySelector('#set-fs-lbl').textContent = `${fsEl.value}px`;
    });

    root.querySelector('#set-cancel').addEventListener('click', closeModal);
    root.querySelector('#set-save').addEventListener('click', () => {
      const m = Math.max(0, parseInt(minEl.value, 10) || 0);
      const s = Math.max(0, Math.min(59, parseInt(secEl.value, 10) || 0));
      t.initialSec = Math.max(10, m * 60 + s);
      t.p1Name = (root.querySelector('#set-p1n').value || 'PLAYER 1').trim();
      t.p2Name = (root.querySelector('#set-p2n').value || 'PLAYER 2').trim();
      t.p1Color = root.querySelector('#set-p1c').value;
      t.p2Color = root.querySelector('#set-p2c').value;
      t.fontSize = parseInt(fsEl.value, 10) || 68;
      t.overtimeEnabled = root.querySelector('#set-ot').checked;
      t.soundEnabled = root.querySelector('#set-snd').checked;
      saveState();
      resetTimer();
      closeModal();
    });
  });
}

// ============================================================
// Search Screen (Parchment UI)
// ============================================================
const SORT_LABELS = {
  DECREASING: 'Decreasing',
  INCREASING: 'Increasing',
  ALPHA_AZ: 'A → Z',
  ALPHA_ZA: 'Z → A',
  SCORE_DESC: 'Tile Value'
};

function runSearch() {
  if (state.loadingLexicon) {
    state.search.results = [];
    return;
  }
  state.search.limit = 200;
  state.search.results = state.lexicon.search(
    state.search.query,
    state.search.mode,
    state.search.sort,
    state.search.filter
  );
}

function renderSearch() {
  const s = state.search;
  const f = s.filter;
  const hasFilter = f.minLength != null || f.maxLength != null || f.startsWith || f.endsWith || f.mustContain;
  document.getElementById('search-filter-btn').classList.toggle('has-filter', Boolean(hasFilter));
  document.getElementById('search-clear-btn').style.display = s.query ? 'block' : 'none';
  document.querySelector('#search-sort-btn span').textContent = SORT_LABELS[s.sort] || 'Decreasing';
  document.getElementById('search-count-badge').textContent = state.loadingLexicon
    ? 'Loading...'
    : `${s.results.length.toLocaleString()} words`;

  document.querySelectorAll('#search-mode-bar .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === s.mode);
  });
  document.querySelectorAll('#search-tab-bar .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === s.tab);
  });

  const container = document.getElementById('search-results');
  if (state.loadingLexicon) {
    container.innerHTML = '<div style="text-align:center;padding:30px;font-weight:700;color:#6d4c1d;">Loading lexicon...</div>';
    return;
  }

  if (!s.results.length) {
    container.innerHTML = `<div style="text-align:center;padding:30px;font-weight:700;color:#6d4c1d;">
      ${!s.query && (s.mode === 'ANAGRAM' || s.mode === 'SUBANAGRAM')
        ? 'Type letters (use . for blank, @ for any blanks) to find matches.'
        : 'No matching words found.'}
    </div>`;
    return;
  }

  if (s.tab === 'WORDS') {
    const slice = s.results.slice(0, s.limit);
    let html = slice.map((w) => {
      const h = state.lexicon.hooks(w);
      return `
        <div class="parchment-row" data-word="${esc(w)}">
          <span class="p-front mono">${esc(h.front ? h.front.toLowerCase() : '·')}</span>
          <span class="p-word mono">${esc(w)}</span>
          <span class="p-back mono">${esc(h.back ? h.back.toLowerCase() : '·')}</span>
          <span class="p-score mono">${tileScore(w)}pt</span>
        </div>
      `;
    }).join('');
    if (s.results.length > s.limit) {
      html += `<button id="search-more-btn" class="big-btn orange" style="margin-top:4px;" type="button">Show More (${(s.results.length - s.limit).toLocaleString()} remaining)</button>`;
    }
    container.innerHTML = html;
    container.querySelectorAll('[data-word]').forEach((el) => {
      el.addEventListener('click', () => openWordDetailModal(el.dataset.word));
    });
    const moreBtn = container.querySelector('#search-more-btn');
    if (moreBtn) moreBtn.addEventListener('click', () => { s.limit += 200; renderSearch(); });
  } else if (s.tab === 'RACKS') {
    const groups = state.lexicon.groupByRack(s.results.slice(0, 6000), s.sort);
    const slice = groups.slice(0, s.limit);
    let html = slice.map((g) => `
      <div class="parchment-row" style="flex-direction:column;align-items:flex-start;gap:4px;">
        <div style="display:flex;justify-content:space-between;width:100%;">
          <span class="mono" style="font-weight:900;color:#8e4b00;letter-spacing:2px;">${esc(g.alphagram)}</span>
          <span class="p-score">${g.words.length} word${g.words.length === 1 ? '' : 's'}</span>
        </div>
        <div class="mono" style="font-size:14px;font-weight:800;color:#1e1b18;display:flex;flex-wrap:wrap;gap:8px;">
          ${g.words.map((w) => `<span data-word="${esc(w)}" style="text-decoration:underline;cursor:pointer;">${esc(w)}</span>`).join('')}
        </div>
      </div>
    `).join('');
    if (groups.length > s.limit) {
      html += `<button id="search-more-btn" class="big-btn orange" type="button">Show More Racks</button>`;
    }
    container.innerHTML = html;
    container.querySelectorAll('[data-word]').forEach((el) => {
      el.addEventListener('click', () => openWordDetailModal(el.dataset.word));
    });
    const moreBtn = container.querySelector('#search-more-btn');
    if (moreBtn) moreBtn.addEventListener('click', () => { s.limit += 150; renderSearch(); });
  } else {
    const stats = state.lexicon.statistics(s.results);
    container.innerHTML = `
      <div class="parchment-row" style="justify-content:space-around;">
        <div style="text-align:center;"><div style="font-size:24px;font-weight:900;">${stats.totalWords.toLocaleString()}</div><div style="font-size:11px;font-weight:800;color:#6d4c1d;">TOTAL WORDS</div></div>
        <div style="text-align:center;"><div style="font-size:24px;font-weight:900;">${stats.uniqueRacks.toLocaleString()}</div><div style="font-size:11px;font-weight:800;color:#6d4c1d;">UNIQUE RACKS</div></div>
      </div>
      <div class="parchment-row" style="flex-direction:column;align-items:stretch;gap:6px;">
        <div style="font-weight:900;font-size:12px;color:#6d4c1d;">BY WORD LENGTH</div>
        ${stats.byLength.map((b) => `
          <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:800;">
            <span>${b.length} letters</span>
            <span class="mono">${b.count.toLocaleString()}</span>
          </div>
        `).join('')}
      </div>
    `;
  }
}

function openSearchFilterModal() {
  const f = state.search.filter;
  const html = `
    <div class="modal-title">Advanced Search Filters</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
      <div><label class="field-label">Min Length</label><input id="flt-min" class="modal-input mono" type="number" min="2" max="15" value="${f.minLength ?? ''}" /></div>
      <div><label class="field-label">Max Length</label><input id="flt-max" class="modal-input mono" type="number" min="2" max="15" value="${f.maxLength ?? ''}" /></div>
    </div>
    <div><label class="field-label">Starts With</label><input id="flt-start" class="modal-input mono" type="text" value="${esc(f.startsWith)}" style="text-transform:uppercase;" /></div>
    <div><label class="field-label">Ends With</label><input id="flt-end" class="modal-input mono" type="text" value="${esc(f.endsWith)}" style="text-transform:uppercase;" /></div>
    <div><label class="field-label">Must Contain Letters</label><input id="flt-must" class="modal-input mono" type="text" value="${esc(f.mustContain)}" style="text-transform:uppercase;" /></div>
    <div class="action-row">
      <button id="flt-reset" class="big-btn dark" type="button">CLEAR</button>
      <button id="flt-apply" class="big-btn orange" type="button">APPLY</button>
    </div>
  `;
  openModal(html, (root) => {
    root.querySelector('#flt-reset').addEventListener('click', () => {
      state.search.filter = { minLength: null, maxLength: null, startsWith: '', endsWith: '', mustContain: '' };
      closeModal();
      runSearch();
      renderSearch();
    });
    root.querySelector('#flt-apply').addEventListener('click', () => {
      const minV = parseInt(root.querySelector('#flt-min').value, 10);
      const maxV = parseInt(root.querySelector('#flt-max').value, 10);
      state.search.filter = {
        minLength: Number.isNaN(minV) ? null : minV,
        maxLength: Number.isNaN(maxV) ? null : maxV,
        startsWith: root.querySelector('#flt-start').value.trim().toUpperCase(),
        endsWith: root.querySelector('#flt-end').value.trim().toUpperCase(),
        mustContain: root.querySelector('#flt-must').value.trim().toUpperCase()
      };
      closeModal();
      runSearch();
      renderSearch();
    });
  });
}

function openSortPickerModal() {
  const html = `
    <div class="modal-title">Sort Results</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${Object.entries(SORT_LABELS).map(([k, lbl]) => `
        <button class="list-option ${state.search.sort === k ? 'selected' : ''}" data-sort="${k}" type="button">
          <span style="flex:1;font-weight:800;">${esc(lbl)}</span>
          ${state.search.sort === k ? '<span style="color:var(--orange);font-weight:900;">✓</span>' : ''}
        </button>
      `).join('')}
    </div>
  `;
  openModal(html, (root) => {
    root.querySelectorAll('[data-sort]').forEach((b) => {
      b.addEventListener('click', () => {
        state.search.sort = b.dataset.sort;
        closeModal();
        runSearch();
        renderSearch();
      });
    });
  });
}

function openWordDetailModal(word) {
  const h = state.lexicon.hooks(word);
  const anas = state.lexicon.anagrams(word);
  const mastered = state.study.masteredWords.has(word);
  const savedBm = state.study.bookmarkedWords.has(word);
  const html = `
    <div style="text-align:center;">
      <div class="mono" style="font-size:32px;font-weight:900;letter-spacing:2px;">${esc(word)}</div>
      <div style="font-size:12px;color:var(--gold);font-weight:800;margin-top:2px;">
        ${word.length} Letters • Tile Value: ${tileScore(word)} • ${esc(getLexiconInfo(state.lexiconId).code)}
      </div>
    </div>
    <div class="divider"></div>
    <div>
      <div style="font-size:12px;font-weight:900;color:var(--cyan);">FRONT HOOKS: ${esc(h.front || 'None')}</div>
      ${h.frontWords.length ? `<div class="mono" style="font-size:12px;color:var(--muted);margin-top:3px;">${esc(h.frontWords.join(', '))}</div>` : ''}
    </div>
    <div>
      <div style="font-size:12px;font-weight:900;color:var(--green-light);">BACK HOOKS: ${esc(h.back || 'None')}</div>
      ${h.backWords.length ? `<div class="mono" style="font-size:12px;color:var(--muted);margin-top:3px;">${esc(h.backWords.join(', '))}</div>` : ''}
    </div>
    <div>
      <div style="font-size:12px;font-weight:900;color:var(--orange);">ANAGRAMS (${anas.length})</div>
      <div class="mono" style="font-size:13px;color:#fff;margin-top:3px;">${esc(anas.join(', '))}</div>
    </div>
    <div class="action-row">
      <button id="wd-master" class="big-btn ${mastered ? 'green' : 'dark'}" type="button">${mastered ? 'Mastered ✓' : 'Mark Mastered'}</button>
      <button id="wd-save" class="big-btn ${savedBm ? 'orange' : 'dark'}" type="button">${savedBm ? 'Saved ★' : 'Save ☆'}</button>
    </div>
    <button id="wd-close" class="big-btn dark" type="button">CLOSE</button>
  `;
  openModal(html, (root) => {
    root.querySelector('#wd-master').addEventListener('click', () => {
      toggleMastered(word);
      openWordDetailModal(word);
    });
    root.querySelector('#wd-save').addEventListener('click', () => {
      toggleBookmarked(word);
      openWordDetailModal(word);
    });
    root.querySelector('#wd-close').addEventListener('click', closeModal);
  });
}

// ============================================================
// Daily Study Screen (7 Levels, List, Cards, Hooks, Quiz, Cheat Sheets)
// ============================================================
function resetStudyDrills() {
  state.study.displayLimit = 200;
  state.study.flashcardIdx = 0;
  state.study.flashcardRevealed = false;
  state.study.hookIdx = 0;
  state.study.hookRevealed = false;
  state.study.quizQ = null;
  state.study.quizAnsweredCorrectly = null;
}

function toggleMastered(word) {
  const u = word.toUpperCase();
  if (state.study.masteredWords.has(u)) {
    state.study.masteredWords.delete(u);
  } else {
    state.study.masteredWords.add(u);
    state.study.weakWords.delete(u);
    recordStudyActivityToday();
  }
  saveState();
  if (state.screen === 'study') renderStudy();
}

function toggleBookmarked(word) {
  const u = word.toUpperCase();
  if (state.study.bookmarkedWords.has(u)) state.study.bookmarkedWords.delete(u);
  else state.study.bookmarkedWords.add(u);
  saveState();
  if (state.screen === 'study') renderStudy();
}

function markWeak(word) {
  state.study.weakWords.add(word.toUpperCase());
  saveState();
}

function clearWeak(word) {
  state.study.weakWords.delete(word.toUpperCase());
  saveState();
}

function getStudyFilteredWords(plan) {
  const st = state.study;
  let base = plan.words;
  if (st.wordFilter === 'JQXZ') base = base.filter((w) => isHighValueWord(w));
  else if (st.wordFilter === 'VOWELS') base = base.filter((w) => isVowelHeavy(w));
  else if (st.wordFilter === 'WEAK') base = base.filter((w) => st.weakWords.has(w));
  else if (st.wordFilter === 'UNLEARNED') base = base.filter((w) => !st.masteredWords.has(w));
  else if (st.wordFilter === 'SAVED') base = base.filter((w) => st.bookmarkedWords.has(w));

  const needle = st.filterText.trim().toUpperCase();
  return needle ? base.filter((w) => w.includes(needle)) : base;
}

function renderStudy() {
  updateLexiconLabels();
  const st = state.study;
  const level = getStudyLevel(st.levelId);

  document.getElementById('lb-title').textContent = `STUDY LEVEL: ${level.title.toUpperCase()}`;
  document.getElementById('lb-sub').textContent = level.subtitle;

  document.getElementById('day-prev-btn').disabled = st.day <= 1;
  document.getElementById('day-next-btn').disabled = st.day >= 365;
  document.getElementById('day-main-label').textContent = `DAY ${st.day} OF 365 📅`;

  const body = document.getElementById('study-body');
  if (state.loadingLexicon) {
    document.getElementById('day-phase-label').textContent = 'Loading lexicon...';
    body.innerHTML = '<div style="text-align:center;padding:40px;color:var(--muted);">Loading words...</div>';
    return;
  }

  const plan = state.lexicon.dayPlan(st.day, level);
  const filtered = getStudyFilteredWords(plan);

  let masteredCount = 0;
  let weakCount = 0;
  for (let i = 0; i < plan.words.length; i++) {
    if (st.masteredWords.has(plan.words[i])) masteredCount++;
    if (st.weakWords.has(plan.words[i])) weakCount++;
  }

  document.getElementById('day-phase-label').textContent = `${plan.phase.title} • ${plan.words.length.toLocaleString()} words`;
  const pct = plan.words.length ? Math.round((masteredCount / plan.words.length) * 100) : 0;
  document.getElementById('day-progress-fill').style.width = `${pct}%`;
  document.getElementById('day-stats-text').textContent = `${masteredCount}/${plan.words.length} • Streak ${st.streakCount}d • ${st.completedDays.size}/365`;

  const doneBtn = document.getElementById('day-done-btn');
  const isDone = st.completedDays.has(st.day);
  doneBtn.classList.toggle('completed', isDone);
  doneBtn.textContent = isDone ? 'Completed ✓' : 'Mark Done';

  document.querySelectorAll('#study-tabs .study-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.stab === st.tab);
  });

  if (st.tab === 'LIST') renderStudyList(body, plan, filtered, weakCount);
  else if (st.tab === 'CARDS') renderStudyCards(body, plan, filtered);
  else if (st.tab === 'HOOKS') renderStudyHooks(body, plan, filtered);
  else if (st.tab === 'QUIZ') renderStudyQuiz(body, plan, filtered);
}

function renderStudyList(body, plan, filtered, weakCount) {
  const st = state.study;
  const chips = [
    ['ALL', 'All'],
    ['JQXZ', 'JQXZ'],
    ['VOWELS', 'Vowels'],
    ['WEAK', weakCount > 0 ? `Weak (${weakCount})` : 'Weak'],
    ['UNLEARNED', 'Unlearned'],
    ['SAVED', 'Saved ★']
  ];
  const visible = filtered.slice(0, st.displayLimit);

  body.innerHTML = `
    <input id="st-filter-inp" class="study-filter-input" type="text" placeholder="Filter Day ${st.day} words..." value="${esc(st.filterText)}" />
    <div class="chip-row">
      ${chips.map(([k, lbl]) => `
        <button class="filter-chip ${k === 'WEAK' ? 'weak' : ''} ${st.wordFilter === k ? 'active' : ''}" data-wf="${k}" type="button">${esc(lbl)}</button>
      `).join('')}
    </div>
    <div class="col-headers">
      <span style="color:var(--cyan);">FRONT HOOKS</span>
      <span style="color:var(--orange);">WORD (${filtered.length.toLocaleString()})</span>
      <span style="color:var(--green-light);">BACK HOOKS</span>
    </div>
    <div id="st-word-list" class="study-list">
      ${visible.length === 0
        ? `<div style="text-align:center;color:var(--muted);padding:28px 12px;font-size:13px;">${
            st.wordFilter === 'WEAK'
              ? `No weak words on Day ${st.day} yet. Missed Flashcards, Hooks, or Quiz words appear here automatically!`
              : 'No words match this filter.'
          }</div>`
        : visible.map((w) => {
            const h = state.lexicon.hooks(w);
            const m = st.masteredWords.has(w);
            const b = st.bookmarkedWords.has(w);
            const wk = st.weakWords.has(w);
            return `
              <div class="word-row ${m ? 'mastered' : wk ? 'weak' : ''}" data-wrow="${esc(w)}">
                <button class="wr-check" data-wm="${esc(w)}" type="button" style="color:${m ? 'var(--green)' : '#777'};">${m ? '✔' : '○'}</button>
                <span class="wr-front mono" style="opacity:${h.front ? 1 : 0.35};">${esc(h.front ? h.front.toLowerCase() : '·')}</span>
                <span class="wr-word mono" style="color:${m ? '#a5d6a7' : wk ? '#ff8a80' : '#fff'};">${esc(w)}</span>
                <span class="wr-back mono" style="opacity:${h.back ? 1 : 0.35};">${esc(h.back ? h.back.toLowerCase() : '·')}</span>
                <button class="wr-star" data-wb="${esc(w)}" type="button" style="color:${b ? '#ffb300' : '#666'};">${b ? '★' : '☆'}</button>
              </div>
            `;
          }).join('')}
      ${filtered.length > st.displayLimit
        ? `<button id="st-more" class="big-btn orange" type="button">Show More (${(filtered.length - st.displayLimit).toLocaleString()} remaining)</button>`
        : ''}
    </div>
  `;

  const inp = body.querySelector('#st-filter-inp');
  inp.addEventListener('input', () => {
    st.filterText = inp.value.toUpperCase();
    st.displayLimit = 200;
    const pos = inp.selectionStart;
    renderStudy();
    const nextInp = document.getElementById('st-filter-inp');
    if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos); }
  });

  body.querySelectorAll('[data-wf]').forEach((b) => {
    b.addEventListener('click', () => {
      st.wordFilter = b.dataset.wf;
      st.displayLimit = 200;
      renderStudy();
    });
  });
  body.querySelectorAll('[data-wm]').forEach((b) => {
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleMastered(b.dataset.wm); });
  });
  body.querySelectorAll('[data-wb]').forEach((b) => {
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleBookmarked(b.dataset.wb); });
  });
  body.querySelectorAll('[data-wrow]').forEach((r) => {
    r.addEventListener('click', () => openWordDetailModal(r.dataset.wrow));
  });
  const more = body.querySelector('#st-more');
  if (more) more.addEventListener('click', () => { st.displayLimit += 200; renderStudy(); });
}

function renderStudyCards(body, plan, filtered) {
  const st = state.study;
  const pool = filtered.length ? filtered : plan.words;
  const groups = state.lexicon.groupByRack(pool, 'ALPHA_AZ');
  if (!groups.length) {
    body.innerHTML = '<div style="text-align:center;color:var(--muted);padding:32px;">No flashcards available.</div>';
    return;
  }
  const idx = st.flashcardIdx % groups.length;
  const g = groups[idx];
  const code = getLexiconInfo(state.lexiconId).code;

  body.innerHTML = `
    <div class="drill-scroll">
      <div style="font-size:12px;color:var(--muted);font-weight:800;">Card ${idx + 1} of ${groups.length}</div>
      <div id="fc-card" class="drill-card">
        <div style="font-size:11px;font-weight:800;color:var(--cyan);letter-spacing:2px;">ANAGRAM RACK</div>
        <div class="drill-big mono" style="color:var(--orange);">${esc(g.alphagram)}</div>
        <div style="font-size:13px;color:var(--muted);">${g.words.length} valid ${esc(code)} word(s)</div>
        ${st.flashcardRevealed
          ? `<div class="divider"></div>
             ${g.words.map((w) => {
               const h = state.lexicon.hooks(w);
               return `<div class="mono" style="display:flex;gap:7px;align-items:baseline;">
                 <span class="hook-f" style="font-size:12px;">${esc(h.front.toLowerCase())}</span>
                 <span style="font-size:21px;font-weight:900;">${esc(w)}</span>
                 <span class="hook-b" style="font-size:12px;">${esc(h.back.toLowerCase())}</span>
               </div>`;
             }).join('')}`
          : '<div style="font-size:13px;color:var(--muted);">Tap Reveal to see valid words &amp; hooks</div>'}
      </div>
      ${!st.flashcardRevealed
        ? '<button id="fc-rev" class="big-btn orange" style="width:100%;" type="button">REVEAL ANSWER</button>'
        : `<div class="action-row">
             <button id="fc-weak" class="big-btn red" type="button">AGAIN ↻</button>
             <button id="fc-ok" class="big-btn green" type="button">GOT IT ✓</button>
           </div>`}
    </div>
  `;

  body.querySelector('#fc-card').addEventListener('click', () => { st.flashcardRevealed = !st.flashcardRevealed; renderStudy(); });
  const rev = body.querySelector('#fc-rev');
  if (rev) rev.addEventListener('click', () => { st.flashcardRevealed = true; renderStudy(); });
  const wk = body.querySelector('#fc-weak');
  if (wk) wk.addEventListener('click', () => {
    g.words.forEach((w) => markWeak(w));
    st.flashcardRevealed = false;
    st.flashcardIdx = (idx + 1) % groups.length;
    renderStudy();
  });
  const ok = body.querySelector('#fc-ok');
  if (ok) ok.addEventListener('click', () => {
    g.words.forEach((w) => {
      clearWeak(w);
      if (!st.masteredWords.has(w)) st.masteredWords.add(w);
    });
    recordStudyActivityToday();
    saveState();
    st.flashcardRevealed = false;
    st.flashcardIdx = (idx + 1) % groups.length;
    renderStudy();
  });
}

function renderStudyHooks(body, plan, filtered) {
  const st = state.study;
  const pool = filtered.length ? filtered : plan.words;
  if (!pool.length) {
    body.innerHTML = '<div style="text-align:center;color:var(--muted);padding:32px;">No words for Hook Drill.</div>';
    return;
  }
  const idx = st.hookIdx % pool.length;
  const word = pool[idx];
  const h = state.lexicon.hooks(word);

  body.innerHTML = `
    <div class="drill-scroll">
      <div style="font-size:12px;color:var(--muted);font-weight:800;">Hook Drill ${idx + 1} of ${pool.length}</div>
      <div id="hk-card" class="drill-card cyan">
        <div style="font-size:11px;font-weight:800;color:var(--green-light);letter-spacing:1.5px;">NAME THE FRONT &amp; BACK HOOKS</div>
        <div class="drill-big mono">${esc(word)}</div>
        ${st.hookRevealed
          ? `<div class="divider"></div>
             <div style="width:100%;text-align:left;display:flex;flex-direction:column;gap:6px;">
               <div class="mono" style="color:var(--cyan);font-weight:800;font-size:14px;">Front Hooks: ${esc(h.front || 'None')}</div>
               ${h.frontWords.length ? `<div class="mono" style="color:var(--muted);font-size:12px;">${esc(h.frontWords.slice(0, 14).join(', '))}</div>` : ''}
               <div class="mono" style="color:var(--green-light);font-weight:800;font-size:14px;">Back Hooks: ${esc(h.back || 'None')}</div>
               ${h.backWords.length ? `<div class="mono" style="color:var(--muted);font-size:12px;">${esc(h.backWords.slice(0, 14).join(', '))}</div>` : ''}
             </div>`
          : `<div style="font-size:13px;color:var(--muted);">Guess valid front &amp; back hooks for ${esc(word)}, then tap Reveal.</div>`}
      </div>
      ${!st.hookRevealed
        ? '<button id="hk-rev" class="big-btn cyan" style="width:100%;" type="button">REVEAL HOOKS</button>'
        : `<div class="action-row">
             <button id="hk-miss" class="big-btn red" type="button">MISSED ↻</button>
             <button id="hk-ok" class="big-btn green" type="button">MASTERED ✓</button>
           </div>`}
    </div>
  `;

  body.querySelector('#hk-card').addEventListener('click', () => { st.hookRevealed = !st.hookRevealed; renderStudy(); });
  const rev = body.querySelector('#hk-rev');
  if (rev) rev.addEventListener('click', () => { st.hookRevealed = true; renderStudy(); });
  const miss = body.querySelector('#hk-miss');
  if (miss) miss.addEventListener('click', () => {
    markWeak(word);
    st.hookRevealed = false;
    st.hookIdx = (idx + 1) % pool.length;
    renderStudy();
  });
  const ok = body.querySelector('#hk-ok');
  if (ok) ok.addEventListener('click', () => {
    clearWeak(word);
    if (!st.masteredWords.has(word)) toggleMastered(word);
    st.hookRevealed = false;
    st.hookIdx = (idx + 1) % pool.length;
    renderStudy();
  });
}

function renderStudyQuiz(body, plan, filtered) {
  const st = state.study;
  const pool = filtered.length ? filtered : plan.words;
  if (!st.quizQ) st.quizQ = state.lexicon.makeQuizQuestion(pool);
  const q = st.quizQ;
  if (!q) {
    body.innerHTML = '<div style="text-align:center;color:var(--muted);padding:32px;">No words available for Speed Quiz.</div>';
    return;
  }

  const acc = st.quizTotal === 0 ? 100 : Math.round((st.quizCorrect * 100) / st.quizTotal);
  const code = getLexiconInfo(state.lexiconId).code;
  const cardCls = st.quizAnsweredCorrectly === true ? 'correct' : st.quizAnsweredCorrectly === false ? 'wrong' : '';
  const realHooks = st.quizAnsweredCorrectly !== null ? state.lexicon.hooks(q.baseRealWord) : null;

  body.innerHTML = `
    <div class="drill-scroll">
      <div class="scoreboard">
        <span style="color:var(--cyan);">Score: ${st.quizCorrect}/${st.quizTotal} (${acc}%)</span>
        <span style="color:var(--gold);">Combo: ${st.quizCombo}x • Best: ${st.bestQuizStreak}x</span>
      </div>
      <div class="drill-card ${cardCls}">
        <div style="font-size:11px;font-weight:800;color:var(--gold);letter-spacing:1.5px;">VALID ${esc(code)} WORD OR PHONY?</div>
        <div class="drill-big mono">${esc(q.displayedWord)}</div>
        ${st.quizAnsweredCorrectly !== null
          ? `<div class="divider"></div>
             <div style="font-size:13px;font-weight:800;color:${st.quizAnsweredCorrectly ? 'var(--green-light)' : '#ff8a80'};">
               ${st.quizAnsweredCorrectly
                 ? (q.isValid ? `CORRECT! Valid ${esc(code)} word.` : 'CORRECT! Phony detected!')
                 : (q.isValid ? 'MISSED! That IS a valid word (added to Weak).' : 'MISSED! That was a PHONY (real word added to Weak).')}
             </div>
             <div style="font-size:11px;color:var(--muted);font-weight:800;">${q.isValid ? 'Hooks:' : 'Real Word + Hooks:'}</div>
             <div class="mono" style="display:flex;gap:7px;align-items:baseline;">
               <span class="hook-f" style="font-size:13px;">${esc(realHooks.front.toLowerCase())}</span>
               <span style="font-size:21px;font-weight:900;">${esc(q.baseRealWord)}</span>
               <span class="hook-b" style="font-size:13px;">${esc(realHooks.back.toLowerCase())}</span>
             </div>`
          : ''}
      </div>
      ${st.quizAnsweredCorrectly === null
        ? `<div class="action-row">
             <button id="qz-phony" class="big-btn red" type="button">PHONY ✘</button>
             <button id="qz-valid" class="big-btn green" type="button">VALID ✔</button>
           </div>`
        : '<button id="qz-next" class="big-btn orange" style="width:100%;" type="button">NEXT WORD →</button>'}
    </div>
  `;

  const submit = (guessedValid) => {
    const correct = guessedValid === q.isValid;
    st.quizAnsweredCorrectly = correct;
    st.quizTotal++;
    if (correct) {
      st.quizCorrect++;
      st.quizCombo++;
      if (st.quizCombo > st.bestQuizStreak) st.bestQuizStreak = st.quizCombo;
      recordStudyActivityToday();
      playBeep(820, 60, 0.14);
    } else {
      st.quizCombo = 0;
      markWeak(q.baseRealWord);
      playBeep(260, 140, 0.16);
    }
    saveState();
    renderStudy();
  };

  const phonyBtn = body.querySelector('#qz-phony');
  if (phonyBtn) phonyBtn.addEventListener('click', () => submit(false));
  const validBtn = body.querySelector('#qz-valid');
  if (validBtn) validBtn.addEventListener('click', () => submit(true));
  const nextBtn = body.querySelector('#qz-next');
  if (nextBtn) nextBtn.addEventListener('click', () => {
    st.quizQ = state.lexicon.makeQuizQuestion(pool);
    st.quizAnsweredCorrectly = null;
    renderStudy();
  });
}

// ============================================================
// Study Modals: Level Picker, Day Picker, Power Cheat Sheets, Alerts
// ============================================================
function openStudyLevelPicker() {
  const html = `
    <div class="modal-title">Select Study Level</div>
    <div class="modal-sub">Same 365-day hooks &amp; drill method — starting from your chosen tournament word length.</div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${STUDY_LEVELS.map((lv) => `
        <button class="list-option ${lv.id === state.study.levelId ? 'selected' : ''}" data-lv="${lv.id}" type="button">
          <div class="len-badge mono">${lv.minWordLength}L+</div>
          <div style="flex:1;">
            <div style="font-weight:900;font-size:14px;">${esc(lv.title)}</div>
            <div style="font-size:11px;color:${lv.id === state.study.levelId ? 'var(--gold)' : 'var(--muted)'};">${esc(lv.subtitle)}</div>
          </div>
          ${lv.id === state.study.levelId ? '<span style="color:var(--orange);font-weight:900;">✓</span>' : ''}
        </button>
      `).join('')}
    </div>
    <button id="lv-close" class="big-btn dark" type="button">CLOSE</button>
  `;
  openModal(html, (root) => {
    root.querySelectorAll('[data-lv]').forEach((b) => {
      b.addEventListener('click', () => {
        state.study.levelId = b.dataset.lv;
        saveState();
        resetStudyDrills();
        closeModal();
        renderStudy();
      });
    });
    root.querySelector('#lv-close').addEventListener('click', closeModal);
  });
}

function openDayPickerModal() {
  const level = getStudyLevel(state.study.levelId);
  const html = `
    <div class="modal-title">Select Study Day (1–365)</div>
    <div class="modal-sub">Level: ${esc(level.title)} (${level.minWordLength}L+)</div>
    <div style="display:flex;gap:8px;">
      <input id="dp-inp" class="modal-input mono" type="number" min="1" max="365" placeholder="Day 1–365" value="${state.study.day}" />
      <button id="dp-go" class="big-btn orange" style="flex:0 0 80px;" type="button">GO</button>
    </div>
    <button id="dp-next" class="btn-chip" style="justify-content:center;color:var(--cyan);" type="button">Jump to Next Incomplete Day</button>
    <div class="divider"></div>
    <div style="display:flex;flex-direction:column;gap:7px;">
      ${level.phases.map((p) => {
        const end = p.startDay + p.dayCount - 1;
        let done = 0;
        for (let d = p.startDay; d <= end; d++) if (state.study.completedDays.has(d)) done++;
        return `
          <button class="list-option" data-day="${p.startDay}" type="button">
            <div style="flex:1;">
              <div style="font-weight:800;font-size:14px;">${esc(p.title)}</div>
              <div style="font-size:11px;color:var(--muted);">Days ${p.startDay}–${end}</div>
            </div>
            <span class="mono" style="font-weight:900;color:${done === p.dayCount ? 'var(--green)' : 'var(--orange)'};">${done}/${p.dayCount}</span>
          </button>
        `;
      }).join('')}
    </div>
    <button id="dp-close" class="big-btn dark" type="button">CLOSE</button>
  `;
  openModal(html, (root) => {
    const goTo = (d) => {
      state.study.day = Math.max(1, Math.min(365, d));
      saveState();
      resetStudyDrills();
      closeModal();
      renderStudy();
    };
    root.querySelector('#dp-go').addEventListener('click', () => {
      const v = parseInt(root.querySelector('#dp-inp').value, 10);
      if (!Number.isNaN(v)) goTo(v);
    });
    root.querySelector('#dp-next').addEventListener('click', () => {
      for (let d = 1; d <= 365; d++) {
        if (!state.study.completedDays.has(d)) { goTo(d); return; }
      }
      goTo(1);
    });
    root.querySelectorAll('[data-day]').forEach((b) => {
      b.addEventListener('click', () => goTo(parseInt(b.dataset.day, 10)));
    });
    root.querySelector('#dp-close').addEventListener('click', closeModal);
  });
}

function openCheatSheetsModal(kind = 'Q_NO_U', stem = TOP_BINGO_STEMS[0], limit = 120) {
  const code = getLexiconInfo(state.lexiconId).code;
  const kinds = [
    ['Q_NO_U', 'Q-no-U'],
    ['TWO_LETTER', '2-Letter'],
    ['ALL_CONSONANT', 'Consonant'],
    ['VOWEL_DUMP', 'Vowels'],
    ['STEMS', '7L Stems']
  ];
  let words = [];
  if (kind === 'Q_NO_U') words = state.lexicon.qWithoutUWords();
  else if (kind === 'TWO_LETTER') words = state.lexicon.twoLetterWords();
  else if (kind === 'ALL_CONSONANT') words = state.lexicon.allConsonantWords();
  else if (kind === 'VOWEL_DUMP') words = state.lexicon.vowelDumpWords();
  else if (kind === 'STEMS') words = state.lexicon.bingoStemMatches(stem);

  const visible = words.slice(0, limit);
  const html = `
    <div class="modal-title">⚡ Power Cheat Sheets (${esc(code)})</div>
    <div class="modal-sub">Instant tournament power lists with live front &amp; back hooks.</div>
    <div class="chip-row">
      ${kinds.map(([k, lbl]) => `
        <button class="filter-chip ${kind === k ? 'active' : ''}" data-ck="${k}" type="button">${esc(lbl)}</button>
      `).join('')}
    </div>
    ${kind === 'STEMS'
      ? `<div class="chip-row">
           ${TOP_BINGO_STEMS.map((s) => `
             <button class="filter-chip mono ${stem === s ? 'active' : ''}" data-stem="${s}" type="button">${s}+?</button>
           `).join('')}
         </div>`
      : ''}
    <div style="font-size:11px;font-weight:800;color:var(--cyan);">${words.length.toLocaleString()} words • Tap any word for details</div>
    <div style="max-height:300px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;">
      ${visible.map((w) => {
        const h = state.lexicon.hooks(w);
        return `
          <div class="word-row" data-cw="${esc(w)}" style="padding:8px 10px;">
            <span class="wr-front mono" style="opacity:${h.front ? 1 : 0.35};">${esc(h.front ? h.front.toLowerCase() : '·')}</span>
            <span class="wr-word mono" style="font-size:15px;">${esc(w)}</span>
            <span class="wr-back mono" style="opacity:${h.back ? 1 : 0.35};">${esc(h.back ? h.back.toLowerCase() : '·')}</span>
          </div>
        `;
      }).join('')}
      ${words.length > limit ? `<button id="cs-more" class="btn-chip" style="justify-content:center;color:var(--orange);" type="button">Load More (${words.length - limit} remaining)</button>` : ''}
    </div>
    <button id="cs-close" class="big-btn dark" type="button">DONE</button>
  `;
  openModal(html, (root) => {
    root.querySelectorAll('[data-ck]').forEach((b) => {
      b.addEventListener('click', () => openCheatSheetsModal(b.dataset.ck, stem, 120));
    });
    root.querySelectorAll('[data-stem]').forEach((b) => {
      b.addEventListener('click', () => openCheatSheetsModal('STEMS', b.dataset.stem, 120));
    });
    root.querySelectorAll('[data-cw]').forEach((el) => {
      el.addEventListener('click', () => openWordDetailModal(el.dataset.cw));
    });
    const more = root.querySelector('#cs-more');
    if (more) more.addEventListener('click', () => openCheatSheetsModal(kind, stem, limit + 150));
    root.querySelector('#cs-close').addEventListener('click', closeModal);
  });
}

function openDailyAlertsModal() {
  const st = state.study;
  const html = `
    <div class="modal-title">Daily Study Alerts</div>
    <div style="font-size:12px;font-weight:800;color:var(--gold);">Alert Time: ${esc(formatReminderTime(st.reminderHour, st.reminderMinute))} (Default 12:00 AM)</div>
    <div class="mono" style="font-size:11px;color:var(--cyan);">Time Zone: ${esc(localTimeZoneLabel())}</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 74px;gap:8px;align-items:end;">
      <div><label class="field-label">Hour (0–23)</label><input id="al-h" class="modal-input mono" type="number" min="0" max="23" value="${st.reminderHour}" /></div>
      <div><label class="field-label">Min (0–59)</label><input id="al-m" class="modal-input mono" type="number" min="0" max="59" value="${String(st.reminderMinute).padStart(2, '0')}" /></div>
      <button id="al-set" class="big-btn orange" style="padding:11px 6px;font-size:13px;" type="button">SET</button>
    </div>
    <button id="al-reset" class="btn-chip" style="justify-content:center;color:var(--gold);" type="button">Reset to 12:00 AM (Default)</button>
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:13px;font-weight:700;">In-App Daily Study Popup</span>
      <input id="al-pop" type="checkbox" ${st.dailyPopupEnabled ? 'checked' : ''} style="width:20px;height:20px;" />
    </div>
    <button id="al-preview" class="big-btn orange" type="button">Preview Daily Popup Now</button>
    <button id="al-close" class="big-btn dark" type="button">DONE</button>
  `;
  openModal(html, (root) => {
    root.querySelector('#al-set').addEventListener('click', () => {
      st.reminderHour = Math.max(0, Math.min(23, parseInt(root.querySelector('#al-h').value, 10) || 0));
      st.reminderMinute = Math.max(0, Math.min(59, parseInt(root.querySelector('#al-m').value, 10) || 0));
      saveState();
      openDailyAlertsModal();
    });
    root.querySelector('#al-reset').addEventListener('click', () => {
      st.reminderHour = 0;
      st.reminderMinute = 0;
      saveState();
      openDailyAlertsModal();
    });
    root.querySelector('#al-pop').addEventListener('change', (e) => {
      st.dailyPopupEnabled = e.target.checked;
      saveState();
    });
    root.querySelector('#al-preview').addEventListener('click', () => {
      closeModal();
      showDailyStudyPopup();
    });
    root.querySelector('#al-close').addEventListener('click', closeModal);
  });
}

function showDailyStudyPopup() {
  if (state.loadingLexicon || !state.lexicon.totalCount) return;
  const st = state.study;
  const level = getStudyLevel(st.levelId);
  const phase = phaseForDay(st.day, level);
  const word = state.lexicon.wordOfTheDay(st.day, level);
  const h = word ? state.lexicon.hooks(word) : null;

  const html = `
    <div style="text-align:center;">
      <div style="font-size:13px;font-weight:900;color:var(--orange);letter-spacing:1px;">🔔 DAILY STUDY REMINDER</div>
      <div style="font-size:11px;font-weight:900;color:var(--cyan);margin-top:4px;">${esc(level.shortBadge.toUpperCase())}</div>
      <div style="font-size:17px;font-weight:900;margin-top:2px;">Day ${st.day} of 365 • ${esc(phase.title)}</div>
    </div>
    ${word && h ? `
      <div style="background:#141418;border-radius:14px;padding:14px;text-align:center;">
        <div style="font-size:10px;font-weight:800;color:var(--muted);letter-spacing:1.5px;">WORD OF THE DAY + HOOKS</div>
        <div class="mono" style="margin:8px 0;display:flex;justify-content:center;gap:7px;align-items:baseline;">
          <span class="hook-f" style="font-size:15px;">${esc(h.front.toLowerCase())}</span>
          <span style="font-size:26px;font-weight:900;">${esc(word)}</span>
          <span class="hook-b" style="font-size:15px;">${esc(h.back.toLowerCase())}</span>
        </div>
        <div class="mono" style="font-size:11px;color:var(--gold);">Front: ${esc(h.front || 'None')} • Back: ${esc(h.back || 'None')}</div>
      </div>
    ` : ''}
    <div style="text-align:center;font-size:12px;color:var(--muted);">Streak: ${st.streakCount} day(s) • ${st.completedDays.size}/365 completed</div>
    <div class="action-row">
      <button id="pop-later" class="big-btn dark" type="button">LATER</button>
      <button id="pop-start" class="big-btn green" type="button">START DAY ${st.day}</button>
    </div>
  `;
  openModal(html, (root) => {
    root.querySelector('#pop-later').addEventListener('click', closeModal);
    root.querySelector('#pop-start').addEventListener('click', () => {
      closeModal();
      showScreen('study');
    });
  });
}

function checkDailyPopupNow() {
  const st = state.study;
  if (!st.dailyPopupEnabled || state.loadingLexicon || modalBackdrop.classList.contains('open')) return;
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const targetMin = st.reminderHour * 60 + st.reminderMinute;
  if (nowMin < targetMin) return;
  const today = todayDateKey(0);
  if (st.lastPopupDate !== today) {
    st.lastPopupDate = today;
    saveState();
    showDailyStudyPopup();
  }
}

// ============================================================
// Smart Install-to-Home-Screen Banner (iOS Safari + Android PWA)
// ============================================================
let deferredInstallPrompt = null;

function setupInstallBanner() {
  const banner = document.getElementById('install-banner');
  const txt = document.getElementById('install-banner-text');
  const btn = document.getElementById('install-banner-btn');
  const close = document.getElementById('install-banner-close');

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (isStandalone) return;

  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  close.addEventListener('click', () => banner.classList.add('hidden'));

  if (isIOS) {
    txt.innerHTML = '<strong>Install on iPhone (Free, No PC):</strong> Tap Safari\'s <strong>Share</strong> icon (⎋) then tap <strong>Add to Home Screen</strong>.';
    btn.textContent = 'How?';
    btn.addEventListener('click', () => {
      openModal(`
        <div class="modal-title">Install EMAMOKE-D on iPhone</div>
        <div class="modal-sub">No App Store, no PC, no 7-day expiry — works offline right from your Home Screen!</div>
        <ol style="padding-left:20px;display:flex;flex-direction:column;gap:10px;font-size:14px;">
          <li>Make sure you opened this page in <strong>Safari</strong> on your iPhone.</li>
          <li>Tap the <strong>Share</strong> icon (square with upward arrow <strong>⎋</strong>) at the bottom of Safari.</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong> in the top-right corner — the golden <strong>EMAMOKE-D</strong> icon will appear on your Home Screen!</li>
        </ol>
        <button id="ios-how-close" class="big-btn orange" type="button">GOT IT</button>
      `, (r) => r.querySelector('#ios-how-close').addEventListener('click', closeModal));
    });
    banner.classList.remove('hidden');
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    txt.innerHTML = '<strong>Install EMAMOKE-D App:</strong> Add to your Home Screen for full-screen offline use.';
    btn.textContent = 'Install App';
    btn.onclick = async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      banner.classList.add('hidden');
    };
    banner.classList.remove('hidden');
  });
}

// ============================================================
// Event Wiring & Boot
// ============================================================
function wireEvents() {
  // Menu
  document.getElementById('menu-lex-btn').addEventListener('click', openLexiconPicker);
  document.getElementById('menu-study-pill').addEventListener('click', () => showScreen('study'));
  document.getElementById('menu-spotlight').addEventListener('click', () => showScreen('study'));
  document.querySelectorAll('.mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      const target = card.dataset.go;
      if (target === 'broadcaster') {
        state.timerMode = 'broadcaster';
        showScreen('timer');
      } else if (target === 'pvp') {
        state.timerMode = 'pvp';
        showScreen('timer');
      } else {
        showScreen(target);
      }
    });
  });

  // Timer
  document.getElementById('p1-panel').addEventListener('click', () => {
    if (state.timer.paused || state.timer.activePlayer === 1) startTurn(2);
  });
  document.getElementById('p2-panel').addEventListener('click', () => {
    if (state.timer.paused || state.timer.activePlayer === 2) startTurn(1);
  });
  document.getElementById('timer-menu-btn').addEventListener('click', () => showScreen('menu'));
  document.getElementById('timer-pause-btn').addEventListener('click', () => {
    if (state.timer.paused) startTurn(state.timer.lastRunningPlayer || 1);
    else pauseTimer(true);
  });
  document.getElementById('timer-check-btn').addEventListener('click', openWordCheckerModal);
  document.getElementById('timer-set-btn').addEventListener('click', openTimerSettingsModal);
  document.getElementById('timer-flip-btn').addEventListener('click', () => {
    state.timer.flipTop = !state.timer.flipTop;
    saveState();
    renderTimer();
  });
  document.getElementById('timer-reset-btn').addEventListener('click', () => {
    openModal(`
      <div class="modal-title">Reset Match Clocks?</div>
      <div class="modal-sub">Both clocks will reset to ${formatClock(state.timer.initialSec * 1000)}.</div>
      <div class="action-row">
        <button id="rst-no" class="big-btn dark" type="button">CANCEL</button>
        <button id="rst-yes" class="big-btn red" type="button">RESET</button>
      </div>
    `, (r) => {
      r.querySelector('#rst-no').addEventListener('click', closeModal);
      r.querySelector('#rst-yes').addEventListener('click', () => { resetTimer(); closeModal(); });
    });
  });
  window.addEventListener('resize', () => { if (state.screen === 'timer') renderTimer(); });

  // Search
  document.getElementById('search-menu-btn').addEventListener('click', () => showScreen('menu'));
  document.getElementById('search-filter-btn').addEventListener('click', openSearchFilterModal);
  document.getElementById('search-sort-btn').addEventListener('click', openSortPickerModal);
  document.getElementById('search-lex-btn').addEventListener('click', openLexiconPicker);

  let searchTimer = null;
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', () => {
    state.search.query = searchInput.value.toUpperCase();
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { runSearch(); renderSearch(); }, 90);
  });
  document.getElementById('search-clear-btn').addEventListener('click', () => {
    searchInput.value = '';
    state.search.query = '';
    runSearch();
    renderSearch();
    searchInput.focus();
  });
  document.querySelectorAll('#search-mode-bar .seg-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.search.mode = b.dataset.mode;
      runSearch();
      renderSearch();
    });
  });
  document.querySelectorAll('#search-tab-bar .seg-btn').forEach((b) => {
    b.addEventListener('click', () => {
      state.search.tab = b.dataset.tab;
      renderSearch();
    });
  });

  // Daily Study
  document.getElementById('study-menu-btn').addEventListener('click', () => showScreen('menu'));
  document.getElementById('study-lex-btn').addEventListener('click', openLexiconPicker);
  document.getElementById('study-cheats-btn').addEventListener('click', () => openCheatSheetsModal());
  document.getElementById('study-alerts-btn').addEventListener('click', openDailyAlertsModal);
  document.getElementById('study-level-banner').addEventListener('click', openStudyLevelPicker);
  document.getElementById('day-picker-open').addEventListener('click', openDayPickerModal);
  document.getElementById('day-prev-btn').addEventListener('click', () => {
    if (state.study.day > 1) {
      state.study.day--;
      saveState();
      resetStudyDrills();
      renderStudy();
    }
  });
  document.getElementById('day-next-btn').addEventListener('click', () => {
    if (state.study.day < 365) {
      state.study.day++;
      saveState();
      resetStudyDrills();
      renderStudy();
    }
  });
  document.getElementById('day-done-btn').addEventListener('click', () => {
    const d = state.study.day;
    if (state.study.completedDays.has(d)) state.study.completedDays.delete(d);
    else {
      state.study.completedDays.add(d);
      recordStudyActivityToday();
    }
    saveState();
    renderStudy();
  });
  document.querySelectorAll('#study-tabs .study-tab').forEach((b) => {
    b.addEventListener('click', () => {
      state.study.tab = b.dataset.stab;
      state.study.flashcardRevealed = false;
      state.study.hookRevealed = false;
      if (state.study.tab === 'QUIZ') {
        state.study.quizQ = null;
        state.study.quizAnsweredCorrectly = null;
      }
      renderStudy();
    });
  });
}

async function boot() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* ignore */ });
  }
  wireEvents();
  setupInstallBanner();

  const splashDone = new Promise((r) => setTimeout(r, 950));
  await Promise.all([loadLexicon(state.lexiconId), splashDone]);

  showScreen('menu');
  setTimeout(checkDailyPopupNow, 600);
  setInterval(checkDailyPopupNow, 30000);
}

boot();
