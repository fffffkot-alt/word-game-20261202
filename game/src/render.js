// Everything the player sees: one function per screen, all DOM, no game rules here.
import { requiredStart, SPARK_EVERY } from './spark.js';

const $ = (id) => document.getElementById(id);
const SCREENS = ['screen-title', 'screen-play', 'screen-paused', 'screen-end'];

/** Show exactly one screen; the others hide. */
export function showScreen(name) {
  for (const id of SCREENS) $(id).hidden = id !== `screen-${name}`;
}

export function renderTitle(best) {
  $('title-best').textContent = String(best);
}

/** The play screen: HUD, spark letter, chain log. */
export function renderPlay(state) {
  const seconds = Math.ceil(state.timeLeft);
  const timeEl = $('hud-time');
  timeEl.textContent = String(seconds);
  timeEl.classList.toggle('low', seconds <= 15);
  $('hud-score').textContent = String(state.score);
  $('hud-combo').textContent = `×${Math.max(1, state.combo)}`;
  $('hud-words').textContent = String(state.words.length);

  $('spark-letter').textContent = state.spark.toUpperCase();
  $('spark-count').textContent = state.sparkIn === SPARK_EVERY
    ? `fresh spark — changes in ${SPARK_EVERY} words`
    : `changes in ${state.sparkIn} word${state.sparkIn === 1 ? '' : 's'}`;

  const start = requiredStart(state);
  $('need-start').innerHTML = start === null
    ? 'First word: any word with the spark'
    : `Next word must start with <span class="need-letter">“${start.toUpperCase()}”</span>`;

  const list = $('chain-list');
  list.innerHTML = '';
  const shown = state.words.slice(-8);
  for (let i = 0; i < shown.length; i += 1) {
    const entry = shown[i];
    const li = document.createElement('li');
    const num = document.createElement('span');
    num.className = 'chain-num';
    num.textContent = `${state.words.length - shown.length + i + 1}.`;
    const word = document.createElement('span');
    word.className = 'chain-word';
    word.textContent = entry.word;
    const pts = document.createElement('span');
    pts.className = 'chain-pts';
    pts.textContent = `+${entry.points}`;
    li.append(num, word, pts);
    list.appendChild(li);
  }
  $('chain-empty').hidden = state.words.length > 0;
}

/** Green for accepted, red for rejected; the message always says why. */
export function setFeedback(message, ok) {
  const el = $('feedback');
  el.textContent = message;
  el.className = `feedback ${ok ? 'good' : 'bad'}`;
}

export function clearFeedback() {
  const el = $('feedback');
  el.textContent = '';
  el.className = 'feedback';
}

export function renderEnd(state, best) {
  $('end-score').textContent = String(state.score);
  $('end-best').textContent = String(best);
  $('end-words').textContent = String(state.words.length);
  $('end-combo').textContent = String(state.bestCombo);
  $('end-longest').textContent = state.longest === '' ? '—' : state.longest;
  $('end-chain').textContent = String(state.words.length);
  const box = $('end-chain-words');
  box.innerHTML = '';
  if (state.words.length > 0) {
    const label = document.createElement('span');
    label.textContent = 'Your chain: ';
    box.appendChild(label);
    state.words.forEach((entry, i) => {
      if (i > 0) box.appendChild(document.createTextNode(' → '));
      const b = document.createElement('b');
      b.textContent = entry.word;
      box.appendChild(b);
    });
  }
}

export function renderMute(muted) {
  $('btn-mute').textContent = muted ? 'Sound: off (M)' : 'Sound: on (M)';
}

/** The typed word, lowercased, and the box cleared ready for the next word. */
export function takeInput() {
  const input = $('word-input');
  const value = input.value;
  input.value = '';
  return value;
}

export function focusInput() {
  $('word-input').focus();
}

export function announce(message) {
  $('status').textContent = message;
}
