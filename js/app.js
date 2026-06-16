// ──────────────────────────────────────────────
//  CONSTANTS
// ──────────────────────────────────────────────
const SARCASTIC = [
  "Two days in a row? Impressive commitment to doing nothing.",
  "The habit isn't going to do itself — unfortunately.",
  "Sure, you had a good reason. You always do.",
  "Should we move this to the archive with your other dreams?",
  "Maybe tomorrow? We said that yesterday too, but sure.",
  "Netflix watched itself though, didn't it.",
  "Skipped again. Your streak counter is in therapy.",
  "This app still believes in you. Barely. But it does."
];

const PRAISE = [
  "You actually did it. We're as surprised as you are. ✨",
  "Streak growing. Future self says thank you.",
  "Consistency is a personality trait now. Wear it.",
  "One more day won. The compound effect is real.",
  "Look at you, showing up. Genuinely impressive.",
  "That's the discipline. Keep that energy.",
  "The habit is becoming you. That's the whole point."
];

const EMOJIS = ["📚","🏃","💧","🧘","✍️","🎯","💪","🌙","🥗","🎨","🧠","🎸","🏋️","🚴","🌿"];

// ──────────────────────────────────────────────
//  UTILS
// ──────────────────────────────────────────────
function rand(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function todayKey() { return new Date().toISOString().slice(0, 10); }
function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ──────────────────────────────────────────────
//  DATA
// ──────────────────────────────────────────────
function loadData() {
  try {
    const raw = localStorage.getItem('habitly2');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return {
    habits: [
      { id: 1, name: "Study for 30 minutes",      emoji: "📚", freq: "daily", days: [], streak: 3, best: 5, totalDone: 12, history: {} },
      { id: 2, name: "Drink 8 glasses of water",  emoji: "💧", freq: "daily", days: [], streak: 7, best: 7, totalDone: 21, history: {} },
      { id: 3, name: "Walk for 20 minutes",        emoji: "🏃", freq: "daily", days: [], streak: 0, best: 4, totalDone: 8,  history: {} }
    ],
    todayState: {},
    settings: { name: "", sarcastic: true, praise: true, time: "09:00" },
    log: {}
  };
}

let DB = loadData();

function save() {
  try { localStorage.setItem('habitly2', JSON.stringify(DB)); } catch (e) {}
}

// ──────────────────────────────────────────────
//  NAV
// ──────────────────────────────────────────────
function goTo(page, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  if (btn) btn.classList.add('active');
  if (page === 'dashboard') renderDash();
  if (page === 'manage')    renderManage();
  if (page === 'progress')  renderProgress();
  if (page === 'settings')  renderSettings();
}

// ──────────────────────────────────────────────
//  DASHBOARD
// ──────────────────────────────────────────────
function renderDash() {
  const now = new Date();
  const hr = now.getHours();
  const greet = hr < 12 ? "Good morning ☀️" : hr < 17 ? "Good afternoon 🌤️" : "Good evening 🌙";
  const name = DB.settings.name;

  document.getElementById('dash-greeting').textContent = greet + (name ? ", " + name : "") + "!";
  document.getElementById('dash-date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('day-label').textContent = now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  const ts = DB.todayState;
  const active = DB.habits.filter(h => isActiveToday(h));

  document.getElementById('s-total').textContent = active.length;
  document.getElementById('s-done').textContent  = active.filter(h => ts[h.id] === 'done').length;
  document.getElementById('s-skip').textContent  = active.filter(h => ts[h.id] === 'skip').length;

  const list = document.getElementById('dash-list');
  if (!active.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">🌱</div>
        <div class="empty-t">No habits for today</div>
        <div class="empty-s">Add your first habit using the input above.</div>
      </div>`;
    return;
  }

  list.innerHTML = active.map(h => {
    const state = ts[h.id] || '';
    const done  = state === 'done';
    const skip  = state === 'skip';
    const dis   = done || skip ? 'disabled' : '';
    const cardCls   = done ? 'done' : skip ? 'skipped' : '';
    const streakCls = h.streak > 0 ? 'hot' : 'zero';
    const streakTxt = h.streak > 0 ? `🔥 ${h.streak}-day streak` : 'No streak yet';
    const fb = h._msg || '';
    return `
      <div class="hcard ${cardCls}" id="hcard-${h.id}">
        <div class="hcard-main">
          <div class="hemoji">${h.emoji}</div>
          <div class="hinfo">
            <div class="hname">${esc(h.name)}</div>
            <div class="hmeta">
              <span class="streak ${streakCls}">${streakTxt}</span>
              <span class="hfreq">${h.freq === 'daily' ? 'Daily' : daysLabel(h.days)}</span>
            </div>
          </div>
          <div class="hactions">
            <button class="btn-a btn-done" onclick="markDone(${h.id})" ${dis}>✓ Done</button>
            <button class="btn-a btn-skip" onclick="markSkip(${h.id})" ${dis}>✕ Skip</button>
            <button class="btn-a btn-del"  onclick="confirmDelete(${h.id})" title="Delete">🗑</button>
          </div>
        </div>
        <div class="feedback sarcastic ${skip && fb ? 'show' : ''}">${esc(fb)}</div>
        <div class="feedback praise    ${done && fb ? 'show' : ''}">${esc(fb)}</div>
      </div>`;
  }).join('');
}

function isActiveToday(h) {
  if (h.freq === 'daily') return true;
  return h.days.includes(new Date().getDay());
}

function daysLabel(days) {
  const names = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return days.map(d => names[d]).join(', ') || 'No days set';
}

function markDone(id) {
  const h = DB.habits.find(x => x.id === id);
  if (!h || DB.todayState[id]) return;
  DB.todayState[id] = 'done';
  h.streak = (h.streak || 0) + 1;
  h.best   = Math.max(h.best || 0, h.streak);
  h.totalDone = (h.totalDone || 0) + 1;
  const today = todayKey();
  h.history = h.history || {};
  h.history[today] = 'done';
  DB.log = DB.log || {};
  DB.log[today] = (DB.log[today] || 0) + 1;
  h._msg = DB.settings.praise ? rand(PRAISE) : '';
  save(); renderDash();
}

function markSkip(id) {
  const h = DB.habits.find(x => x.id === id);
  if (!h || DB.todayState[id]) return;
  DB.todayState[id] = 'skip';
  h.streak = 0;
  const today = todayKey();
  h.history = h.history || {};
  h.history[today] = 'skip';
  h._msg = DB.settings.sarcastic ? rand(SARCASTIC) : '';
  save(); renderDash();
}

function quickAdd() {
  const inp  = document.getElementById('quick-add');
  const name = inp.value.trim();
  if (!name) return;
  DB.habits.push({ id: Date.now(), name, emoji: rand(EMOJIS), freq: 'daily', days: [], streak: 0, best: 0, totalDone: 0, history: {} });
  inp.value = '';
  save(); renderDash(); showToast('Habit added!');
}

document.getElementById('quick-add').addEventListener('keydown', e => {
  if (e.key === 'Enter') quickAdd();
});

function confirmReset() {
  openModal(
    'Reset today?',
    "This clears all done/skip states for today. Streaks won't change.",
    () => {
      DB.todayState = {};
      DB.habits.forEach(h => delete h._msg);
      save(); renderDash();
    },
    'Reset', 'var(--amber)'
  );
}

// ──────────────────────────────────────────────
//  MANAGE
// ──────────────────────────────────────────────
let editingId    = null;
let selectedDays = [];

function toggleDays() {
  const v = document.getElementById('f-freq').value;
  document.getElementById('days-wrap').style.display = v === 'custom' ? 'block' : 'none';
}

document.querySelectorAll('.day-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    const d = +btn.dataset.d;
    if (selectedDays.includes(d)) {
      selectedDays = selectedDays.filter(x => x !== d);
      btn.classList.remove('on');
    } else {
      selectedDays.push(d);
      btn.classList.add('on');
    }
  });
});

function saveHabit() {
  const name  = document.getElementById('f-name').value.trim();
  const emoji = document.getElementById('f-emoji').value.trim() || rand(EMOJIS);
  const freq  = document.getElementById('f-freq').value;
  const days  = [...selectedDays];
  if (!name) { document.getElementById('f-name').focus(); return; }

  if (editingId) {
    const h = DB.habits.find(x => x.id === editingId);
    if (h) { h.name = name; h.emoji = emoji; h.freq = freq; h.days = days; }
    cancelEdit();
    showToast('Habit updated!');
  } else {
    DB.habits.push({ id: Date.now(), name, emoji, freq, days, streak: 0, best: 0, totalDone: 0, history: {} });
    showToast('Habit added!');
  }
  save(); renderManage(); clearForm();
}

function clearForm() {
  document.getElementById('f-name').value  = '';
  document.getElementById('f-emoji').value = '';
  document.getElementById('f-freq').value  = 'daily';
  document.getElementById('days-wrap').style.display = 'none';
  selectedDays = [];
  document.querySelectorAll('.day-chip').forEach(b => b.classList.remove('on'));
}

function editHabit(id) {
  const h = DB.habits.find(x => x.id === id);
  if (!h) return;
  editingId = id;
  document.getElementById('f-name').value  = h.name;
  document.getElementById('f-emoji').value = h.emoji;
  document.getElementById('f-freq').value  = h.freq;
  selectedDays = [...h.days];
  document.querySelectorAll('.day-chip').forEach(b => {
    b.classList.toggle('on', selectedDays.includes(+b.dataset.d));
  });
  toggleDays();
  document.getElementById('form-mode-title').textContent      = 'Edit habit';
  document.getElementById('btn-cancel-edit').style.display    = '';
  document.getElementById('f-name').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelEdit() {
  editingId = null;
  document.getElementById('form-mode-title').textContent   = 'Add new habit';
  document.getElementById('btn-cancel-edit').style.display = 'none';
  clearForm();
}

function confirmDelete(id) {
  const h = DB.habits.find(x => x.id === id);
  openModal(
    'Delete habit?',
    `"${h ? h.name : 'this habit'}" will be removed permanently.`,
    () => {
      DB.habits = DB.habits.filter(x => x.id !== id);
      delete DB.todayState[id];
      save(); renderDash(); renderManage();
      showToast('Habit deleted.');
    }
  );
}

function renderManage() {
  document.getElementById('manage-count').textContent = DB.habits.length;
  const list = document.getElementById('manage-list');
  if (!DB.habits.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">✏️</div>
        <div class="empty-t">No habits yet</div>
        <div class="empty-s">Use the form above to add your first habit.</div>
      </div>`;
    return;
  }
  list.innerHTML = DB.habits.map(h => `
    <div class="mcard">
      <div class="mcard-emoji">${h.emoji}</div>
      <div class="mcard-info">
        <div class="mcard-name">${esc(h.name)}</div>
        <div class="mcard-freq">${h.freq === 'daily' ? 'Every day' : daysLabel(h.days)} · 🔥 ${h.streak} streak</div>
      </div>
      <div class="mcard-actions">
        <button class="btn-a btn-edit" onclick="editHabit(${h.id})" title="Edit">✏️</button>
        <button class="btn-a btn-del"  onclick="confirmDelete(${h.id})" title="Delete">🗑</button>
      </div>
    </div>`).join('');
}

// ──────────────────────────────────────────────
//  PROGRESS
// ──────────────────────────────────────────────
let chartW = null;
let chartM = null;

const chartDefaults = {
  plugins: {
    legend: { labels: { color: '#8a8a96', font: { family: 'Inter', size: 12 } } }
  },
  scales: {
    x: { ticks: { color: '#44444e', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
    y: { ticks: { color: '#44444e', font: { size: 11 } }, grid: { color: 'rgba(255,255,255,0.04)' }, beginAtZero: true }
  }
};

function last7Days() {
  const arr = []; const d = new Date();
  for (let i = 6; i >= 0; i--) { const t = new Date(d); t.setDate(d.getDate() - i); arr.push(t.toISOString().slice(0, 10)); }
  return arr;
}

function last30Days() {
  const arr = []; const d = new Date();
  for (let i = 29; i >= 0; i--) { const t = new Date(d); t.setDate(d.getDate() - i); arr.push(t.toISOString().slice(0, 10)); }
  return arr;
}

function renderProgress() {
  const best  = Math.max(0, ...DB.habits.map(h => h.best || 0));
  const total = DB.habits.reduce((s, h) => s + (h.totalDone || 0), 0);
  document.getElementById('p-best').textContent  = best + ' days';
  document.getElementById('p-total').textContent = total;

  const days7    = last7Days();
  const expected = days7.length * DB.habits.length;
  const actual   = days7.reduce((s, d) => s + DB.habits.filter(h => h.history && h.history[d] === 'done').length, 0);
  document.getElementById('p-rate').textContent = expected ? Math.round(actual / expected * 100) + '%' : '0%';

  buildWeekChart();
  buildMonthChart();
  buildHeatmap();
  buildStreakTable();
}

function buildWeekChart() {
  const days   = last7Days();
  const labels = days.map(d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' }));
  const data   = days.map(d => DB.habits.filter(h => h.history && h.history[d] === 'done').length);
  const ctx    = document.getElementById('chart-week').getContext('2d');
  if (chartW) chartW.destroy();
  chartW = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Completed', data, backgroundColor: 'rgba(124,111,224,0.55)', borderColor: '#7c6fe0', borderWidth: 1.5, borderRadius: 6 }] },
    options: { ...chartDefaults, responsive: true, maintainAspectRatio: false }
  });
}

function buildMonthChart() {
  const days   = last30Days();
  const labels = days.map((d, i) => i % 5 === 0 ? new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
  const data   = days.map(d => DB.habits.filter(h => h.history && h.history[d] === 'done').length);
  const ctx    = document.getElementById('chart-month').getContext('2d');
  if (chartM) chartM.destroy();
  chartM = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Completed', data, borderColor: '#34c47c', backgroundColor: 'rgba(52,196,124,0.1)', borderWidth: 2, pointRadius: 3, pointBackgroundColor: '#34c47c', tension: 0.35, fill: true }] },
    options: { ...chartDefaults, responsive: true, maintainAspectRatio: false }
  });
}

function buildHeatmap() {
  const grid  = document.getElementById('heatmap');
  grid.innerHTML = '';
  const today = new Date();
  for (let i = 83; i >= 0; i--) {
    const d     = new Date(today); d.setDate(today.getDate() - i);
    const key   = d.toISOString().slice(0, 10);
    const count = DB.habits.filter(h => h.history && h.history[key] === 'done').length;
    const ratio = count / (DB.habits.length || 1);
    const lvl   = ratio === 0 ? '' : ratio < 0.25 ? 'l1' : ratio < 0.5 ? 'l2' : ratio < 0.75 ? 'l3' : 'l4';
    const cell  = document.createElement('div');
    cell.className = 'hm-cell ' + (lvl || '');
    cell.title = `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${count} done`;
    grid.appendChild(cell);
  }
}

function buildStreakTable() {
  const tbody = document.getElementById('streak-tbody');
  if (!DB.habits.length) {
    tbody.innerHTML = '<tr><td colspan="3" style="color:var(--dim);text-align:center;padding:20px">No habits yet</td></tr>';
    return;
  }
  tbody.innerHTML = DB.habits.map(h => `
    <tr>
      <td>${h.emoji} ${esc(h.name)}</td>
      <td><span class="streak ${h.streak > 0 ? 'hot' : 'zero'}">${h.streak > 0 ? '🔥 ' + h.streak + ' days' : '0'}</span></td>
      <td style="color:var(--muted)">${h.best || 0} days</td>
    </tr>`).join('');
}

// ──────────────────────────────────────────────
//  SETTINGS
// ──────────────────────────────────────────────
function renderSettings() {
  const s = DB.settings;
  document.getElementById('set-name').value = s.name || '';
  document.getElementById('set-time').value = s.time || '09:00';
  document.getElementById('set-sarcastic').checked = s.sarcastic !== false;
  document.getElementById('set-praise').checked    = s.praise    !== false;
}

function saveSettings() {
  DB.settings = {
    name:      document.getElementById('set-name').value.trim(),
    time:      document.getElementById('set-time').value,
    sarcastic: document.getElementById('set-sarcastic').checked,
    praise:    document.getElementById('set-praise').checked
  };
  save();
}

function confirmNuke() {
  openModal(
    'Reset everything?',
    'All habits, streaks, and history will be permanently deleted. This cannot be undone.',
    () => {
      DB = { habits: [], todayState: {}, settings: DB.settings, log: {} };
      save(); showToast('All data cleared.'); renderDash(); renderManage();
    }
  );
}

// ──────────────────────────────────────────────
//  MODAL
// ──────────────────────────────────────────────
let modalCb = null;

function openModal(title, msg, cb, confirmTxt = 'Delete', confirmColor = 'var(--red)') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-msg').textContent   = msg;
  const btn = document.getElementById('modal-confirm-btn');
  btn.textContent       = confirmTxt;
  btn.style.background  = confirmColor;
  modalCb = cb;
  document.getElementById('modal').classList.add('open');
}

function closeModal() {
  document.getElementById('modal').classList.remove('open');
  modalCb = null;
}

document.getElementById('modal-confirm-btn').addEventListener('click', () => {
  if (modalCb) modalCb();
  closeModal();
});

document.getElementById('modal').addEventListener('click', e => {
  if (e.target === document.getElementById('modal')) closeModal();
});

// ──────────────────────────────────────────────
//  TOAST
// ──────────────────────────────────────────────
let toastTimer = null;

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ──────────────────────────────────────────────
//  INIT
// ──────────────────────────────────────────────
renderDash();