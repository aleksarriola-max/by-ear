# Judge's guide

**Only 90 seconds?** Open https://aleksarriola-max.github.io/by-ear/ and press **Try it by ear**. Close your eyes: it talks, and Enter says yes. Nothing to install.

**On your own computer:** `npm start`, open http://localhost:8080, press **Turn off the lights and try it**. Try to set 2:30 without seeing the keys. Then press **Now with By Ear**. No account, no key, nothing to install.

**The centre of it** (90 seconds). In *Teach it a machine it has never seen*, press *Nora arrives alone* and choose what the manual gets wrong. Watch the ideas get crossed out. Then press *Come back when something broke*.

**Or teach it yourself** (2 minutes). Open *Teach it a machine it has never seen*. The machine was just made up. Press its keys, press *That's how it works*, answer what it asks, then turn off the lights and use it by ear. In a rehearsal a stand-in proposes instead of Nemotron; the checking, the finger and the guiding are real.

**Four minutes**
1. **Break it for her** (30 seconds). Press *Watch Nora do it*. While she is typing, press *Make her press the wrong key*. By Ear reads the display in the glasses' picture and says what went in.
2. **Take her hand** (60 seconds). Drag on the microwave's glass and tap to press. Try to start it with a wrong time.
3. **Do it blind** (90 seconds). Open *Play it in the dark*, close your eyes, and make dinner by voice.
4. **Attack the guardrails** (60 seconds). In the game, *Hear how it works* ends with ten attacks. Nine are caught. One gets through, and we show you which.

## Questions you might have
**Is the voice scripted?** No. The hand only follows what the voice says, and the voice only knows what is in the picture from the glasses.

**What is faked?** Where the keys are. Here the 3D scene says so, standing in for Nemotron. The finger and the display are read from pixels.

**Does it run on real glasses?** It ran on Meta's simulated ones: [the log](docs/glasses-run.txt), [the test](android/app/src/androidTest/java/org/byear/glasses/GlassesTest.kt). We don't own a real pair.

**Has a blind person used it?** Not yet. We don't claim it helps until one has.

**Why not ovens or medicine?** One missed slip can hurt someone. By Ear refuses them.

**How often is it wrong?** `npm run score` runs every measurement and prints the table in the [README](README.md#what-we-measured), including the two rows at zero.
