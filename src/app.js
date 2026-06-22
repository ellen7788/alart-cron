import {
  BREAKS,
  createBreakMessage,
  formatDuration,
  getUpcomingBreaks,
} from './schedule.js';
import { showBrowserNotification } from './notifications.js';

const elements = {
  startButton: document.querySelector('#start-button'),
  pauseButton: document.querySelector('#pause-button'),
  resetButton: document.querySelector('#reset-button'),
  notifyButton: document.querySelector('#notify-button'),
  completeButton: document.querySelector('#complete-button'),
  sessionState: document.querySelector('#session-state'),
  nextLabel: document.querySelector('#next-label'),
  nextCountdown: document.querySelector('#next-countdown'),
  upcomingList: document.querySelector('#upcoming-list'),
  activeBreak: document.querySelector('#active-break'),
  activeType: document.querySelector('#active-type'),
  activeTitle: document.querySelector('#active-title'),
  activeBody: document.querySelector('#active-body'),
  activeCountdown: document.querySelector('#active-countdown'),
};

const state = {
  startedAt: null,
  pausedAt: null,
  running: false,
  firedKeys: new Set(),
  activeBreak: null,
  activeBreakEndsAt: null,
  tickId: null,
};

elements.startButton.addEventListener('click', startTimer);
elements.pauseButton.addEventListener('click', pauseTimer);
elements.resetButton.addEventListener('click', resetTimer);
elements.notifyButton.addEventListener('click', requestNotifications);
elements.completeButton.addEventListener('click', completeBreak);

render();

function startTimer() {
  const now = Date.now();

  if (state.startedAt === null) {
    state.startedAt = now;
  }

  if (state.pausedAt !== null) {
    state.startedAt += now - state.pausedAt;
    state.pausedAt = null;
  }

  state.running = true;
  ensureTicker();
  render();
}

function pauseTimer() {
  if (!state.running) return;

  state.running = false;
  state.pausedAt = Date.now();
  clearTicker();
  render();
}

function resetTimer() {
  state.startedAt = null;
  state.pausedAt = null;
  state.running = false;
  state.firedKeys.clear();
  completeBreak();
  clearTicker();
  render();
}

async function requestNotifications() {
  if (!('Notification' in window)) {
    announceInPage('このブラウザはデスクトップ通知に対応していません。');
    return;
  }

  const permission = await Notification.requestPermission();
  announceInPage(permission === 'granted' ? '通知が有効になりました。' : '画面内通知でお知らせします。');
  render();
}

function ensureTicker() {
  if (state.tickId !== null) return;
  state.tickId = window.setInterval(tick, 250);
}

function clearTicker() {
  if (state.tickId === null) return;
  window.clearInterval(state.tickId);
  state.tickId = null;
}

function tick() {
  if (!state.running || state.startedAt === null) return;

  const now = Date.now();
  const dueBreaks = Object.values(BREAKS)
    .map((item) => {
      const elapsed = now - state.startedAt;
      const occurrence = Math.floor(elapsed / item.intervalMs);
      return { ...item, occurrence, dueAt: state.startedAt + occurrence * item.intervalMs };
    })
    .filter((item) => item.occurrence > 0 && now >= item.dueAt)
    .sort((a, b) => a.priority - b.priority);

  for (const item of dueBreaks) {
    const key = `${item.type}:${item.occurrence}`;
    if (!state.firedKeys.has(key)) {
      state.firedKeys.add(key);
      beginBreak(item);
    }
  }

  if (state.activeBreak && now >= state.activeBreakEndsAt) {
    completeBreak();
  }

  render();
}

function beginBreak(item) {
  const message = createBreakMessage(item.type);
  state.activeBreak = item;
  state.activeBreakEndsAt = Date.now() + item.durationMs;

  showNotification(message);
  playChime();
}

function completeBreak() {
  state.activeBreak = null;
  state.activeBreakEndsAt = null;
  render();
}

function showNotification(message) {
  showBrowserNotification(message);
  announceInPage(`${message.title} ${message.body}`);
}

function announceInPage(text) {
  elements.activeBody.textContent = text;
}

function playChime() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  const context = new AudioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.value = 740;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.35);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.4);
}

function render() {
  const now = Date.now();
  const isReady = state.startedAt !== null;
  const upcoming = isReady ? getUpcomingBreaks({ startedAt: state.startedAt, now, count: 4 }) : [];
  const next = upcoming[0];

  elements.startButton.disabled = state.running;
  elements.pauseButton.disabled = !state.running;
  elements.sessionState.textContent = state.running ? '実行中' : isReady ? '一時停止中' : '停止中';
  elements.sessionState.dataset.state = state.running ? 'running' : 'stopped';
  elements.notifyButton.textContent = notificationButtonText();

  elements.nextLabel.textContent = next ? next.label : '開始待ち';
  elements.nextCountdown.textContent = next ? formatDuration(next.dueAt - now) : '--:--';

  elements.upcomingList.replaceChildren(
    ...upcoming.map((item) => {
      const li = document.createElement('li');
      const time = new Date(item.dueAt).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
      li.innerHTML = `<span>${item.label}</span><strong>${formatDuration(item.dueAt - now)}</strong><small>${time}</small>`;
      return li;
    }),
  );

  renderActiveBreak(now);
}

function renderActiveBreak(now) {
  if (!state.activeBreak) {
    elements.activeBreak.classList.add('hidden');
    elements.activeCountdown.textContent = '0:00';
    return;
  }

  const message = createBreakMessage(state.activeBreak.type);
  elements.activeBreak.classList.remove('hidden');
  elements.activeType.textContent = state.activeBreak.label;
  elements.activeTitle.textContent = message.title;
  elements.activeBody.textContent = message.body;
  elements.activeCountdown.textContent = formatDuration(state.activeBreakEndsAt - now);
}

function notificationButtonText() {
  if (!('Notification' in window)) return '通知非対応';
  if (Notification.permission === 'granted') return '通知許可済み';
  if (Notification.permission === 'denied') return '通知ブロック中';
  return '通知を許可';
}
