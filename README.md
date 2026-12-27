# By Ear

![Nora's kitchen. Beside it, what her glasses see: the program has found her finger and reads 0:03 on the display.](docs/cover.jpg)

**Nora can't see the buttons. Her glasses can.** By Ear is made for camera glasses. It watches a blind person's finger on flat glass, tells it where to go, and checks the display after every press.

> "Two. Press." *(the finger slips)* "Wait. It says 0:03. Let's clear it."

**[Try it by ear](https://aleksarriola-max.github.io/by-ear/)**, in your browser. Nothing to install, no account. It talks from the first tap, and you can do all of it with your voice or with a few keys, without looking.

| Without looking | |
| --- | --- |
| Voice | "Yes" · "No" · "Again" · "What does it say?" · "Heat, 70" · "Nora" (she does it, you listen) · "Stop". While it's talking, say "By Ear" first, so it never obeys itself |
| Keys | Arrows move your finger, Space presses, Enter says yes to a question, R repeats, D reads the display, V turns on the microphone, H helps, Escape stops |

## What is real, and what stands in
| | Status |
| --- | --- |
| Finding the finger, reading digits, guiding, doubting, stopping | **Real program**, on pictures of a 3D kitchen |
| The app on Meta's simulated glasses | **Real run**, 25 December 2026: finger found in 175 of 184 pictures, wrong key noticed, microwave started |
| Nemotron on Nebius | **Not run yet.** There is no key. In the public page and in rehearsals a stand-in answers, and it is told the truth |
| Tavily, Composio | **Not run yet.** Stand-ins |
| A real machine, a real pair of glasses | **Not yet** |
| A blind or low-vision person | **Not yet.** [How we'll do it](docs/session.md). We don't simulate her answers |

Real results are saved in `docs/`, each marked `"source": "REAL"`. What a stand-in says goes to `out/`, marked `STAND-IN`, and isn't published. The code can't put one in the other's place.

Run it yourself (Node 22.9 or newer, nothing to install):
```
npm start
```

## For judges: two minutes
1. **Try it in the dark.** Set 2:30 without seeing the keys. Then do it again with By Ear.
2. **Watch Nora do it.** The card on the right is the picture from Nora's glasses. The white dots are a hand detector finding her finger in that picture. Nothing tells it where the hand is.
3. **Make her slip.** The display is read from the same picture, so By Ear notices, says what it says, and sends her to clear it.
4. **Take her hand.** Drag on the microwave's glass and tap to press. Try to get a wrong time past it.
5. **Say yes.** It never starts anything on its own.

Watch the film, two minutes: [`docs/by-ear.mp4`](docs/by-ear.mp4). The first one says what By Ear is, who it is for and why; then Nora makes dinner. Subtitles: [English](docs/subtitles/en.srt), [Spanish](docs/subtitles/es.srt). Then turn off the lights and [play it yourself](http://localhost:8080/web/game.html).

## Rehearse it for free
```
npm run rehearse     # the whole app with a stand-in where Nemotron will be: no key, no internet, no credits
```
The stand-in speaks Token Factory's language, takes as long, and can be told to fail. It can't see: the page tells it the truth, and it answers from that, a little off. So a rehearsal proves everything **around** Nemotron and says nothing about how well Nemotron reads.

**Real calls are off until you turn them on.** A key in `.env` spends nothing without `NEBIUS_LIVE=yes`. Then there is a total limit, a daily one and one per visitor. The cost is set aside before each call, survives a restart, and the same picture is never paid for twice.

With Nemotron on, the kitchen uses it twice: it finds the keys in a photo from the glasses, and before Nora is asked to start, it has to read the same time on the display that the local reader did. Two readers, two methods, one number.

## Nobody there to help
The hardest case: a machine nobody has taught By Ear, and nobody around. In the kitchen, open **Teach it a machine it has never seen** and press **Nora arrives alone**. You choose what its manual gets wrong. By Ear isn't told.

1. **The manual is a suspect.** Tavily finds its pages. Nemotron turns them into up to three ideas of how the machine works, and each has to show words that are on the page, letter by letter. Code checks.
2. **The machine decides.** Every press Nora makes is an experiment that crosses out ideas. By Ear learns only as much as she needs: if all the ideas would press the same key next, that press is the test.
3. **If no idea survives,** what really happened goes back to Nemotron, and the new idea has to agree with all of it.
4. **"It's set" means it was seen.** Every value she asked for has to have been on the display. A manual's word isn't enough.
5. **One question for one person.** Which key begins isn't something to try out. After a yes, Composio asks one person she trusts, with numbers to answer. Only that address counts, and the same question is never sent twice.
6. **Practise on the table.** By Ear has a copy that behaves the same. She rehearses with nothing real to press, and the voice says less as she learns.
7. **Something broke since last time.** Plain code tries the simplest breakages against what was seen, names one only when no other fits, and looks for another way: when Faster and Stop had changed places, it finished with Stop.
8. **A receipt for whoever runs it.** If she couldn't use it, By Ear writes down each press and the step that stopped her. After a yes it waits in her own drafts. She decides who gets it.

**Real machines are untidy.** They go back to their first screen by themselves, fall asleep, jump from the highest number to the lowest, or change one thing when you press another. By Ear expects all of that. A value it saw *before* another key was pressed isn't believed until it has seen that this key leaves it alone. When it can't look again without changing it, it says so together with the question.

| Test, on made-up machines nobody tuned it on | Visits | Set right | Stopped and said so | False "it's set" |
| --- | --- | --- | --- | --- |
| Tidy, one of three ideas is right | 1,500 | 1,479 | 21 | **0** |
| Tidy, all three are wrong | 1,500 | 1,312 | 188 | **0** |
| Tidy, only one idea, and it is wrong | 1,500 | 1,072 | 426 | 1 |
| It goes back to its first screen by itself | 700 | 687 | 13 | **0** |
| It falls asleep | 700 | 679 | 21 | **0** |
| A key quietly changes something else, and the manual doesn't say so | 541 | 518 | 23 | **0** |
| It wraps round, and the manual doesn't say so | 700 | 680 | 20 | **0** |
| A key died since last time | 300 | 169 | 131 | **0** |
| Two keys changed places | 300 | 282 | 18 | **0** |

One visit in the third row never finished. The one false answer came from a request with a number out of reach that was dropped without a word; that is fixed and has a test, and the table is from before the fix. The middle visit took 8 to 11 presses. In about one of eight, it said there was something it couldn't look at again. When a machine had changed, it never named a wrong breakage in these runs. The person and the model are pretend; when an idea has to be replaced, the stand-in may know the answer. So this measures our side: the doubting, the checking and the stopping.

**The open exam** (`npm run exam`): six levels of invented machines. After one lesson, the model has to say what 40 presses it hasn't seen will do, and code marks it. The simple way, "a key does again what it did last time", gets from 52% on the first level to 35% on the last. **Nemotron hasn't taken it yet.**

## Teach me once
Nobody can write a guide for every machine. So somebody who can see uses it once while By Ear watches, and from then on a blind person can use it alone. Open **Teach it a machine it has never seen** in the kitchen, or http://localhost:8080/web/teach.html. The machine there was made up a second ago; press *Make up another* as often as you like.

1. **The glasses** see which key was pressed and what the display said next.
2. **Nemotron** proposes how the machine works: its screens, its choices, what each key does. It writes data, never code.
3. **Plain code plays the proposal back** against every press that was seen. The first one that doesn't fit goes back to Nemotron, up to four times.
4. **It asks for what it hasn't seen:** "Now press Mode." A key nobody showed it is a key it won't use, and it keeps going until a list of choices comes round.
5. **Then it can plan.** "Heat, 65" becomes the shortest way there from wherever the machine was left. It can say what a key does, name the wrong key you hit, and find the way back. Start always waits for a yes.
6. **The shelf** (`shelf/`): what one person taught, the next can use. Six machines are there: an air conditioner, a ticket machine, a copier, a coffee machine, a washing machine and an air purifier, all drawn by us. A borrowed lesson has to agree with itself, and every press is still checked on the machine in front of you.

| Test, no model involved | Result |
| --- | --- |
| 6,000 made-up machines, used by a pretend person who hits the wrong key 6% of the time, with 4% bad readings | 5,956 set right, 43 stopped and said so, 1 never finished, **0 false "it's set"** |
| 1,982 wrong ideas about how a machine works (`npm run twins`) | 1,758 caught in the lesson. The other 224, used anyway: 149 set right, 68 stopped, 7 never finished, **0 false "it's set"** |
| The whole lesson in the 3D kitchen, then used by ear (`test/teach_check.py`) | Two made-up machines, 39 of 39 presses recognised from the picture, set right in 18 and 21 s |
| In the dark, with a machine from the shelf (`test/taught_dark_check.py`) | Ticket machine set right in 20 s by a scripted hand that only does what the voice says |

**Not known yet:** how good Nemotron's proposals are. In a rehearsal a stand-in proposes, and its first idea is wrong on purpose. `npm run limits` will teach the real one harder and harder machines until it stops learning. The made-up machines are still simpler than real ones.

**Who came before us.** Guiding a blind person's finger on flat panels isn't new: [VizLens](https://doi.org/10.1145/2984511.2984518) (2016) did it, [StateLens](https://arxiv.org/abs/1908.07144) (2019) built a machine's screens from videos with the help of crowd workers, [Poros](https://doi.org/10.1109/TVCG.2026.3747537) (2026) starts from the manual, and [Fingertip](https://github.com/Shivani-Radhakrishnan/fingertip) (2026) guides a finger with a phone. What we add is the doubt: a model's idea of a machine is played back against what was really seen, sent back when it is wrong, and checked again at every press.

## Read me this
A phone already reads its own screen to a blind person. Nobody reads them the newspaper on the counter, the television in a waiting room or the headline a friend is holding. Press **Read her the paper** in the kitchen (`npm run rehearse`; the paper and its story are invented).

1. **Nemotron** reads the headline in the glasses' picture. If a word is cut off, it asks to look again.
2. **Tavily** searches the news, then opens up to five pages about that story, one per site. Code notices when several carry the same text, and counts them as one voice.
3. **Nemotron** tells it in a few lines. Each line carries the exact words it rests on. Code throws a line out if those words aren't on the page, if a number or a name isn't there, or if a "not" got lost. If too much is thrown out, it goes back once with the reasons.
4. If two papers can't both be right, By Ear says so and reads both.
5. "What else is in this paper?" makes **Tavily** walk through the paper's own website and bring back today's stories to choose from.

## Looking after the glasses
Dirty lenses are why a guide goes quiet. `src/lens.js` runs on the phone, with no internet and in about a millisecond a picture.
- **A smudge:** when the head turns, the world moves across the lens and a smudge doesn't. By Ear compares the same thing seen through two places of the lens, so a plain table isn't taken for dirt. In the 3D kitchen it found four smudges in 1.1 to 1.4 seconds and raised no alarm in 18 seconds with a clean lens. It needs the head to move, and it hasn't seen a real smudge yet.
- **Covered, or gone:** no picture for 2.5 seconds and the phone says "I lost your glasses. Don't press anything."
- If that doesn't help, she can have **Composio** write to one person, after a yes.

## When the machine breaks
A display says H97. A blind person can't read the code, the label inside the door, or the manual. By Ear does all three in one go. Press **What if the microwave breaks?** in the kitchen (`npm run rehearse` shows it without any key).

1. **Nemotron** reads the code and the model number from two pictures. If it isn't sure of a character, everything stops there.
2. **Tavily** looks for pages about that machine. Plain code keeps a page only if it names the code and either the model or is the maker's own.
3. **Nemotron** picks one line from those pages. The line has to be there letter by letter, or it isn't said.
4. By Ear says it with its source. **What to do never comes from the web:** it comes from six sentences of ours. A page that talks about opening the machine isn't read aloud, and Nora is told to leave it to somebody who repairs them.
5. After a yes, **Composio** emails one person, whose address only you can set. Each letter carries a number. If the answer gets lost, By Ear looks for that number in the sent mail before it sends anything again, so one yes is one email.

## Finding the limits
`npm run limits` makes each thing harder one step at a time and stops where it breaks: displays smaller, tilted, turned, blurred and darker; whole panels smaller; the same question 20 times; 1 to 32 people at once; machines that don't exist; 50 yeses at the same moment. `npm run limits -- --rehearse` checks the ladders themselves for free. **No real run yet:** the numbers go here when the keys are in.

## Is this really running on glasses?
On simulated ones, yes. We don't own a pair, so this is what we could prove without one.

| Piece | Status |
| --- | --- |
| The kitchen, Nora and the light | Modelled in code in Blender (`blender/`) |
| Finding the finger, following the panel, reading the digits, guiding, noticing the slip | **Real program**, working from the glasses' picture only |
| Where the keys are | From the scene, standing in for Nemotron until the Nebius key arrives |
| Android app for camera glasses (`android/`), built on Meta's Wearables Device Access Toolkit 1.2.0 | **Passed on the toolkit's own simulated glasses** on 24 December 2026, with a video of the 3D kitchen as their camera. In the latest run it found the finger in 75 of 76 pictures, caught the wrong key, and got the right time running. [What it said, second by second](docs/glasses-run.txt) |
| The page inside that app | **Finished the dinner** from a recorded video of what the glasses see, played in real time in a desktop browser: it caught the slip, and found the finger in 911 of 960 pictures. `python3 tools/glasses_check.py` |
| A real pair, a real microwave, a blind person | **Not yet** |

The simulator is slow (about one picture a second) and has no speaker, so the test checks what By Ear decided to say, not the sound. On a phone the voice goes to the connected Bluetooth speaker, which should be the glasses. We haven't heard that yet.

By Ear is a free app for glasses people already own, and it isn't tied to one brand: [which glasses?](docs/any-glasses.md) It is not made, sponsored or endorsed by Meta. The MIT license covers our code only. More in the [judge's guide](JUDGE.md).

## What it can do
| Use | You say | What is different about it |
| --- | --- | --- |
| Microwave | "Two minutes thirty" | Types the time, digit by digit |
| **Café kiosk** | "Large coffee, no sugar" | Every touch brings a new screen. It undoes wrong touches, turns down the cookie, reads the order back and names anything you did not ask for |
| Thermostat, office printer | "Seventy two", "Twelve" | "Warmer. Press. Five times." Then it reads the number and corrects |
| Washing machine | "Delicate" | Presses one key until the cycle comes up, and reads each one aloud |
| Dryer with lights | "Towels" | No words on a display, only which light is on |
| Dishwasher, coffee machine | "Quick", "Espresso" | Finds that choice's own key |
| Washer in Japanese | "Delicate" | Says what each key means. Useful to people who can see, too |
| Just read it | | Reads a scale, a meter or an error code aloud, only if two readings agree. No advice |

The voice speaks English or Spanish, and understands both.

**What it refuses or leaves to you.** Ovens and stoves: one missed slip can burn someone. Paying: it stops at "Tap or insert your card" and stops looking. It never asks for a PIN. Medicine doses and pumps are out.

## Try it
You need Node 22.9 or newer. There is nothing to install.

```
npm start
```

| Open | What it is |
| --- | --- |
| http://localhost:8080 | Nora's kitchen in 3D |
| http://localhost:8080/web/game.html | The game, and **Hear how it works**: a two-minute spoken tour where you can attack the safety checks. No camera, no key. |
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
| One wrong reading, or two | Ignores it. Bad news needs three equal readings |
| The clock shows the very time you want | Knows the difference |
| The finger bounces, or hits Start too soon | Says what the display shows and sends you to clear it |
| The internet drops | Says so out loud and stops giving directions |
| You change the time halfway | Clears first, then starts over |
| Someone says "yes, but not yet" | Not a yes. Only a clear yes counts |
| **The model is wrong twice in a row and sounds sure** | **Gets through.** This is why the exam counts sure, wrong answers apart |

## What we measured
`npm run score` uses the app and gives it a mark. Today: **74 of 100**. The missing points are the last two rows.

| What | Points | Measured |
| --- | --- | --- |
| Sets the right time | 15 of 15 | 999 of 1000 |
| Never starts or claims a wrong time | 15 of 15 | 0 in 1000 |
| Refuses a mixed-up map | 5 of 5 | 240 of 240 |
| Does other machines too | 5 of 5 | 1400 of 1400 on seven other machines |
| Orders at a kiosk | 5 of 5 | 599 of 600, 0 wrong orders paid |
| Works on a panel it never saw | 5 of 5 | 60 of 60 made-up panels |
| Quick, with 2-second readings | 9.2 of 10 | 32 s, middle |
| Keeps up when the camera moves | 10 of 10 | 100% of pictures on target |
| Understands what you say | 5 of 5 | 100 of 100 sentences, as text |
| Nemotron reads the display | 0 of 15 | not run: needs the Nebius key |
| Cooks on a real microwave | 0 of 10 | not tried |

Rows 1, 2, 4, 5, 6 and 7 use a pretend person and a pretend 2-second reader that gets 5% of readings wrong, on 60 made-up microwaves, our own three, and one each of the other machines. No real kitchen, no real microphone.

| Other tests | Result | What it is not |
| --- | --- | --- |
| Camera page, camera moving | Finished in 31 s | A drawn panel and a photo of one hand moved by a script |
| The same, with a stand-in for Nemotron that takes 2 s | Finished in 60 s; 112 s when the finger bounced on the 3 | Tests our side only. The stand-in knows the answers |
| Thermostat, washer, dishwasher, washer in Japanese, coffee machine, camera moving, stand-in at 2 s | Finished in 21 to 36 s | Same |
| Office printer, camera still, and dryer with lights, camera moving | 44 s and 94 s | Same |
| **Café kiosk**, stand-in at 2 s | Right order in 84 and 90 s with the camera still, 129 s with a little movement. **Did not finish** in 170 s when the camera moved a lot | Same |
| The stand-in mixes up Stop and Start | Refused before anyone was guided | Same |
| Tesseract, untuned, on 96 readable displays | 12 right, 3 wrong, 81 unsure | The simple thing to beat, on drawn pictures |
| **Nemotron on the exam** | **Not run yet** | |

Without looking: `python3 test/ear_check.py` finishes the public demo three ways, only with keys, only with sentences, and with the microphone refused. The person is a script, the sentences come from a stand-in for the browser's speech recognition, and no screen reader was running.

Repeat them: `npm test`, `npm run stress`, `npm run bench -- --baselines`. The camera check is `test/camera_check.py` and needs your own hand photo.

## What is not proven
- No blind person has used it. That comes before any claim that it helps.
- It has not run on a real microwave or on smart glasses. For glasses, the plan is a phone app that takes the picture and the sound through the maker's developer kit.
- The camera can move a little, as in the test. Turning away and back at a very different angle needs the keys to be found again.
- Only drawn machines and a drawn kiosk have been tried. Whether Nemotron can tell which small light is on, or name an icon, is not known yet.
- The kiosk needs a fairly steady camera. Its screens have little to hold on to while they change.
- The Spanish voice and commands were written by us and have not been tried by many speakers.
- Ovens and stoves are refused on purpose.

MIT license. Other people's files are listed in `THIRD_PARTY.md`.
