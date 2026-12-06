// Boot and the one loop: the title, play, paused and game-over screens, the 90-second clock
// ticking in real time, Enter/click to submit a word, M to mute, Esc to pause.
//
// ?seed=N fixes the spark letters. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, submitWord, tick } from './spark.js';
import { playAccept, playClick, playEnd, playReject, playTick, toggleMute, isMuted } from './sound.js';
import { stageShot } from './shots.js';
import {
  announce, clearFeedback, focusInput, renderEnd, renderMute, renderPlay,
  renderTitle, setFeedback, showScreen, takeInput,
} from './render.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, createRandom(seed));
  let painted = 0;
  function paint() {
    if (scene.screen === 'play') {
      showScreen('play');
      renderPlay(scene.state);
      if (scene.feedback !== null) setFeedback(scene.feedback.message, scene.feedback.ok);
    } else if (scene.screen === 'end') {
      showScreen('end');
      renderEnd(scene.state, scene.best);
    } else {
      showScreen('title');
      renderTitle(scene.best);
    }
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = 'title';
  let state = createGame(createRandom(seed));
  let best = readBest();
  let last = performance.now();
  let lastWholeSecond = -1;

  function startGame() {
    state = createGame(createRandom(Math.floor(Math.random() * 4294967296)));
    lastWholeSecond = -1;
    last = performance.now();
    screen = 'play';
    showScreen('play');
    clearFeedback();
    renderPlay(state);
    focusInput();
    announce('Playing. 90 seconds. Type a word with the spark letter and press Enter.');
  }

  function endGame() {
    screen = 'end';
    if (state.score > best) {
      best = state.score;
      saveBest(best);
    }
    playEnd();
    showScreen('end');
    renderEnd(state, best);
    announce(`Time's up. Final score ${state.score}. Best ${best}.`);
  }

  function submit() {
    if (screen !== 'play') return;
    const raw = takeInput();
    if (raw.trim() === '') return;
    const result = submitWord(state, raw);
    setFeedback(result.message, result.ok);
    if (result.ok) playAccept(result.message.includes('new spark'));
    else playReject();
    renderPlay(state);
    focusInput();
    announce(result.message);
  }

  function pauseGame() {
    if (screen !== 'play') return;
    screen = 'paused';
    showScreen('paused');
    announce('Paused.');
  }

  function resumeGame() {
    if (screen !== 'paused') return;
    screen = 'play';
    last = performance.now();
    showScreen('play');
    renderPlay(state);
    focusInput();
    announce('Playing.');
  }

  function quitToTitle() {
    screen = 'title';
    showScreen('title');
    renderTitle(best);
    announce('SPARKCHAIN. Press Enter or click Start to play.');
  }

  function mute() {
    renderMute(toggleMute());
  }

  document.getElementById('btn-start').addEventListener('click', () => { playClick(); startGame(); });
  document.getElementById('btn-again').addEventListener('click', () => { playClick(); startGame(); });
  document.getElementById('btn-title').addEventListener('click', () => { playClick(); quitToTitle(); });
  document.getElementById('btn-submit').addEventListener('click', submit);
  document.getElementById('btn-pause').addEventListener('click', pauseGame);
  document.getElementById('btn-resume').addEventListener('click', resumeGame);
  document.getElementById('btn-quit').addEventListener('click', quitToTitle);
  document.getElementById('btn-quit2').addEventListener('click', quitToTitle);
  document.getElementById('btn-mute').addEventListener('click', mute);
  document.getElementById('word-input').addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'm' || event.key === 'M') { mute(); return; }
    if (event.key === 'Escape') {
      if (screen === 'play') pauseGame();
      else if (screen === 'paused') resumeGame();
      return;
    }
    if (event.key === 'Enter' && (screen === 'title' || screen === 'end')) startGame();
  });

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') pauseGame();
  });

  renderMute(isMuted());
  showScreen('title');
  renderTitle(best);
  announce('SPARKCHAIN. Press Enter or click Start to play.');

  function frame(now) {
    requestAnimationFrame(frame);
    if (screen !== 'play') {
      last = now;
      return;
    }
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (tick(state, dt)) {
      renderPlay(state);
      endGame();
      return;
    }
    const whole = Math.ceil(state.timeLeft);
    if (state.timeLeft <= 15 && whole !== lastWholeSecond) {
      lastWholeSecond = whole;
      playTick();
    }
    renderPlay(state);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
