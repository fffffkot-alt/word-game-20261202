# SPARKCHAIN

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/fffffkot-alt/word-game-20261202/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/fffffkot-alt/word-game-20261202/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A 90-second word game with two rules at once. Serve `game/` with any static server and open `index.html` in desktop Chrome — no install, no network.

## The wordplay

**Chain it, then catch the spark.** Every word you play must start with the last letter of the word before it (`apple → elephant → tiger`), *and* it must contain the big **spark letter** on screen. The spark letter changes every 3 words you play, so the word you need keeps changing shape: the chain tells you the first letter, the spark tells you a letter you must hide inside, and finding a word that does both is the game. If no word can fit both at once, the spark jumps to a new letter so the game never stalls.

## Rules

- You start with **90 seconds**. Longer words score more points — and add seconds back to the clock (6+ letters: +2s, 8+ letters: +3s).
- Every word in a row without a miss raises your **combo** and your points. A wrong word breaks the combo.
- A word must be a real English word (checked against a built-in list of ~2,700 common words), at least 3 letters, not already used in your chain.
- Wrong words are rejected with the reason: wrong start letter, missing spark letter, not a word, or already used.
- When the clock hits zero you get your final score, best combo, longest word and full chain.

## Controls

- Type a word, press **Enter** or click **Submit**.
- **M** mutes the sound (WebAudio bleeps generated in code, no sound files). **Esc** pauses.

## Files

- `game/index.html` — the page; `game/style.css` — the look
- `game/src/spark.js` — the rules: chain, spark letter, scoring, clock
- `game/src/words.js` — the built-in word list (~2,700 common English words)
- `game/src/render.js` — the screens (title, play, paused, game over)
- `game/src/sound.js` — WebAudio bleeps; `game/src/random.js` — seeded random
- `game/src/shots.js` — the deterministic title / mid-play / game-over scenes behind `?shot=start|play|end&seed=1`
- `game/src/main.js` — boot and the game loop; `game/src/config.js` — shared constants
- `main.ts` — hands the game in (copies `game/` and `screenshots/`, writes `dossier.json`)
- `screenshots/` — title, mid-play and game-over renders of the game itself
