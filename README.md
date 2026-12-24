# By Ear

**Cook on a flat-glass microwave you cannot see.** A camera watches your finger, a voice moves it to the right key, and after every press By Ear looks at the display to check what the microwave really did.

Flat glass has no edges to feel. Other tools help you find a key. By Ear also catches the moment the wrong time went in:

> "Three. Press." *(the finger bounces)* "Wait. It says 2:33. Let's clear it."

## Try it
You need Node 22.9 or newer. There is nothing to install.

```
npm start
```

| Open | What it is |
| --- | --- |
| http://localhost:8080 | The game: the screen goes dark and you cook by ear. No camera, no key. |
| http://localhost:8080/panel | A practice microwave that works, for a second screen |
| http://localhost:8080/camera | Camera mode: point your webcam at the practice microwave |

Without a Nebius key, camera mode is a rehearsal: you click the four corners of the panel and a small reader reads our own digits.

## Connect Nebius
1. Copy `.env.example` to `.env`.
2. Paste your Token Factory key after `NEBIUS_API_KEY=`.
3. Run `npm run first-contact`. It makes five small calls and says what worked.
4. Run `npm run bench` for the whole exam.

The key stays on the server and `.env` is ignored by git. The program stops at `MAX_USD`.

## How it works
1. **Nemotron 3.5 Super VL, called directly on Nebius Token Factory,** reads a panel it has never seen: where each key is, and which ones start and clear.
2. **MediaPipe, on your device,** follows the fingertip many times a second. A cloud model is too slow for that.
3. **Plain code** turns the two into short spoken directions.
4. **Nemotron reads the display after each press.** The guide needs two equal readings, never assumes a press worked, and asks before pressing Start.

Every model answer is checked by `src/read.js`: a missing digit key, two keys in one place or an unsure display is refused.

## What we measured
| Test | Result | What it is not |
| --- | --- | --- |
| Camera loop on 3 practice panels | 3 of 3 finished, 22 to 29 s | Drawn panels and a photo of one hand moved by a script. No live person, no Nemotron |
| Same loop, the finger bounces on the 3 | Heard "it says 2:33", cleared it and ended at 2:30, in 48 s | One run of one slip |
| Simulated cook, 1,000 runs, display misread 5% of the time | 999 ended at the right time | A simulated hand with invented error rates |
| Same runs, finger slipped onto Start | 30 of 31 noticed | Same |
| Tesseract, untuned, on 96 readable displays | 12 right, 3 wrong, 81 unsure | The simple thing to beat, on drawn pictures |
| **Nemotron on the exam** | **Not run yet** | |

Repeat them: `npm test`, `npm run stress`, `npm run bench -- --baselines`. The camera check is `test/camera_check.py` and needs your own hand photo.

## What is not proven
- No blind person has used it. That comes before any claim that it helps.
- It has not run on a real microwave or on smart glasses. For glasses, the plan is a phone app that takes the picture and the sound through the maker's developer kit.
- It is for microwaves only. A stove or an oven can burn someone, and one missed slip is too many there.

MIT license. Other people's files are listed in `THIRD_PARTY.md`.
