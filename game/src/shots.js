// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh game with a seeded random, picking the first list word that fits the chain and
// the spark, so the frame is what a real game looks like and the same seed always gives the
// same frame. No words are invented for the screenshots: every staged word passed submitWord.
import { createGame, requiredStart, submitWord } from './spark.js';
import { WORDS } from './words.js';

/** First list word that fits the chain and the spark, preferring a 5–8 letter word. */
function findWord(state) {
  const start = requiredStart(state);
  let fallback = null;
  for (const word of WORDS) {
    if (state.used.has(word)) continue;
    if (start !== null && word[0] !== start) continue;
    if (!word.includes(state.spark)) continue;
    if (word.length >= 5 && word.length <= 8) return word;
    if (fallback === null) fallback = word;
  }
  return fallback;
}

/** Play `count` valid words; returns the last result's message, or '' when none fit. */
function playWords(state, count) {
  let last = '';
  for (let i = 0; i < count; i += 1) {
    const word = findWord(state);
    if (word === null) break;
    last = submitWord(state, word).message;
  }
  return last;
}

/**
 * Stage the named scene and return what the renderer needs: the screen, the game state,
 * the best score to show, and the feedback line (play scene only).
 */
export function stageShot(name, rng) {
  if (name === 'play') {
    const state = createGame(rng);
    const feedback = playWords(state, 4);
    state.timeLeft = 62;
    return { screen: 'play', state, best: 0, feedback: { message: feedback, ok: true } };
  }
  if (name === 'end') {
    const state = createGame(rng);
    playWords(state, 8);
    state.timeLeft = 0;
    state.over = true;
    return { screen: 'end', state, best: state.score, feedback: null };
  }
  return { screen: 'title', state: null, best: 0, feedback: null };
}
