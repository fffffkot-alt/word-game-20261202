// SPARKCHAIN rules, as pure logic with no DOM: a word must chain from the last letter of the
// previous word AND contain the current spark letter. The spark letter changes every
// SPARK_EVERY words. Longer words score more and add seconds to the clock.
import { WORDS, WORD_SET } from './words.js';
import { pick } from './random.js';

export const START_SECONDS = 90;
export const MIN_LEN = 3;
export const SPARK_EVERY = 3;

/** Common letters appear more often, so the spark is usually findable; rare letters appear once. */
const SPARK_POOL = 'etaoinshrdluetaoinshrdluetaoinshrdlucmwfgypbvkjxqz';

/** Words grouped by first letter, for checking whether a spark letter is playable. */
const BY_FIRST = new Map();
for (const word of WORDS) {
  const first = word[0];
  if (!BY_FIRST.has(first)) BY_FIRST.set(first, []);
  BY_FIRST.get(first).push(word);
}

/** How many words starting with `start` also contain `letter` (0 when start is null: any word). */
function countPlayable(letter, start) {
  const pool = start === null ? WORDS : (BY_FIRST.get(start) ?? []);
  let count = 0;
  for (const word of pool) if (word.includes(letter)) count += 1;
  return count;
}

/**
 * Choose a spark letter that a player can actually use: it must appear in plenty of words
 * starting with `requiredStart` (the last letter of the chain so far, or null for the first word).
 * Tries pool letters in seeded order and falls back to 'e'.
 */
export function chooseSpark(rng, requiredStart) {
  const need = requiredStart === null ? 200 : 6;
  for (let tries = 0; tries < 12; tries += 1) {
    const letter = pick(rng, SPARK_POOL.split(''));
    if (countPlayable(letter, requiredStart) >= need) return letter;
  }
  return 'e';
}

/** Is there any unused word that fits the chain and the current spark? */
export function hasPlayableWord(state) {
  const start = requiredStart(state);
  for (const word of WORDS) {
    if (state.used.has(word)) continue;
    if (start !== null && word[0] !== start) continue;
    if (!word.includes(state.spark)) continue;
    return true;
  }
  return false;
}

/**
 * If the chain has landed on a letter where nothing fits the current spark, jump the spark to
 * the first letter that does fit, so the game can never stall. Returns the jumped-to letter,
 * or null when no jump was needed (or when no letter fits at all — the word pool for that
 * starting letter is exhausted, which a 90-second game cannot reach).
 */
function jumpSparkIfStuck(state) {
  if (hasPlayableWord(state)) return null;
  const old = state.spark;
  for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
    if (letter === old) continue;
    state.spark = letter;
    if (hasPlayableWord(state)) {
      state.sparkIn = SPARK_EVERY;
      return letter;
    }
  }
  state.spark = old;
  return null;
}

/** A fresh game: 90 seconds, no words yet, first spark letter drawn from the seeded random. */
export function createGame(rng) {
  return {
    rng,
    timeLeft: START_SECONDS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    words: [], // { word, points } in play order
    used: new Set(),
    spark: chooseSpark(rng, null),
    sparkIn: SPARK_EVERY, // words left before the spark letter changes
    longest: '',
    over: false,
  };
}

/** The last letter the next word must start with, or null before the first word. */
export function requiredStart(state) {
  if (state.words.length === 0) return null;
  const last = state.words[state.words.length - 1].word;
  return last[last.length - 1];
}

/**
 * Play `raw` as the next word. Returns { ok, reason, points, timeBonus, message }.
 * `reason` is one of: too-short | not-a-word | already-used | wrong-start | missing-spark | ok.
 * A rejected word breaks the combo; an accepted one scores, may add time, and may change the spark.
 */
export function submitWord(state, raw) {
  const word = String(raw ?? '').toLowerCase().replace(/[^a-z]/g, '');
  const start = requiredStart(state);

  if (word.length < MIN_LEN) {
    state.combo = 0;
    return { ok: false, reason: 'too-short', points: 0, timeBonus: 0, message: `Too short — words need at least ${MIN_LEN} letters.` };
  }
  if (!WORD_SET.has(word)) {
    state.combo = 0;
    return { ok: false, reason: 'not-a-word', points: 0, timeBonus: 0, message: `“${word}” is not in the word list — try a real English word.` };
  }
  if (state.used.has(word)) {
    state.combo = 0;
    return { ok: false, reason: 'already-used', points: 0, timeBonus: 0, message: `“${word}” is already in your chain — use a new word.` };
  }
  if (start !== null && word[0] !== start) {
    state.combo = 0;
    return { ok: false, reason: 'wrong-start', points: 0, timeBonus: 0, message: `Wrong start — your word must begin with “${start}”, the last letter of “${state.words[state.words.length - 1].word}”.` };
  }
  if (!word.includes(state.spark)) {
    state.combo = 0;
    return { ok: false, reason: 'missing-spark', points: 0, timeBonus: 0, message: `Missing the spark — every word must contain “${state.spark.toUpperCase()}”.` };
  }

  state.combo += 1;
  if (state.combo > state.bestCombo) state.bestCombo = state.combo;
  const points = word.length * 10 + state.combo * 5;
  const timeBonus = word.length >= 8 ? 3 : word.length >= 6 ? 2 : 0;
  state.score += points;
  state.timeLeft += timeBonus;
  state.used.add(word);
  state.words.push({ word, points });
  if (word.length > state.longest.length) state.longest = word;

  let sparkChanged = false;
  state.sparkIn -= 1;
  if (state.sparkIn <= 0) {
    state.spark = chooseSpark(state.rng, requiredStart(state));
    state.sparkIn = SPARK_EVERY;
    sparkChanged = true;
  }
  const jumped = jumpSparkIfStuck(state);
  const bonusText = timeBonus > 0 ? ` · +${timeBonus}s` : '';
  const sparkText = sparkChanged ? ` · new spark “${state.spark.toUpperCase()}”!` : '';
  const jumpText = jumped !== null ? ` · nothing fit — the spark jumps to “${jumped.toUpperCase()}”!` : '';
  return {
    ok: true, reason: 'ok', points, timeBonus,
    message: `+${points} — “${word}”${bonusText}${sparkText}${jumpText}`,
  };
}

/** Advance the clock by `dt` seconds; returns true the moment the game ends. */
export function tick(state, dt) {
  if (state.over) return true;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.over = true;
    return true;
  }
  return false;
}
