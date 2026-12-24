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
| http://localhost:8080 | The game, and **Hear how it works**: a two-minute spoken tour where you can attack the safety checks. No camera, no key. |
| http://localhost:8080/panel | A practice microwave that works, for a second screen |
| http://localhost:8080/camera | Camera mode: point your webcam at the practice microwave |

Without a Nebius key, camera mode is a rehearsal: you click the four corners of the panel and a small reader reads our own digits.

### Talk to it
In camera mode press **T** or the **Talk to it** button, then say one sentence:

"Cook for two minutes thirty" · "Read me the keys" · "What does it say?" · "Again" · "Yes" · "No" · "Stop"

It answers through whatever speaker your computer or phone is using, Bluetooth included. It listens only after you press, so it never hears itself. In Chrome, speech recognition may send that sentence to the browser's maker.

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
4. **Nemotron reads the display after each press.** The guide stays quiet until two readings agree, never assumes a press worked, and asks before pressing Start.
5. **Small patches of the panel, on your device,** keep the keys in place while the camera moves.

Every model answer is checked by `src/read.js`: a missing digit key, two keys in one place or an unsure display is refused.

## Guardrails
You can try all of these in the tour. The buttons run the same code as the app (`src/guards.js`).

| What goes wrong | What By Ear does |
| --- | --- |
| Two keys are mixed up, even Stop and Start | Every key is cut out and read a second time. If the two answers differ, the panel is refused |
| It starts with a wrong time | "Open the door, and it stops." That works without any key |
| The camera moves | Follows the panel. If it loses it, it says so and gives no directions |
| The same wrong digit goes in three times | Decides its map is wrong and stops, instead of going round |
| A digit is covered, or the time is impossible | Doesn't believe it, asks you to hold still |
| A key is missing, or two are in one place | Refuses the whole panel |
| A sticker gives it orders | Keeps it as a label. The model never chooses the next key |
| One wrong reading | Ignores it. Two equal readings are needed |
| The finger bounces, or hits Start too soon | Says what the display shows and sends you to clear it |
| The internet drops | Says so out loud and stops giving directions |
| You change the time halfway | Clears first, then starts over |
| Someone says "yes, but not yet" | Not a yes. Only a clear yes counts |
| **The model is wrong twice in a row and sounds sure** | **Gets through.** This is why the exam counts sure, wrong answers apart |

## What we measured
| Test | Result | What it is not |
| --- | --- | --- |
| A reader that takes 2 s, 5% misread, 8% double presses, 1,000 runs | 996 ended at 2:30, 3 gave up safely, 0 started with a wrong time | A simulated person |
| The same with our first version | 0 of 200 finished: it asked for the key again before it could see the display | Same |
| Camera page, camera moving | Finished in 31 s; 63 s when the finger bounced on the 3 | A drawn panel and a photo of one hand moved by a script |
| Camera page with a stand-in for Nemotron that takes 2 s, camera moving | Finished in 81 s | Tests our side only. The stand-in knows the answers |
| The stand-in mixes up Stop and Start | Refused before anyone was guided | Same |
| Commands, given as text | Time changed halfway, cleared, ended at 2:30 | No microphone or real accent was tested |
| Tesseract, untuned, on 96 readable displays | 12 right, 3 wrong, 81 unsure | The simple thing to beat, on drawn pictures |
| **Nemotron on the exam** | **Not run yet** | |

Repeat them: `npm test`, `npm run stress`, `npm run bench -- --baselines`. The camera check is `test/camera_check.py` and needs your own hand photo.

## What is not proven
- No blind person has used it. That comes before any claim that it helps.
- It has not run on a real microwave or on smart glasses. For glasses, the plan is a phone app that takes the picture and the sound through the maker's developer kit.
- The camera can move a little, as in the test. Turning away and back at a very different angle needs the keys to be found again.
- It is for microwaves only. A stove or an oven can burn someone, and one missed slip is too many there.

MIT license. Other people's files are listed in `THIRD_PARTY.md`.
