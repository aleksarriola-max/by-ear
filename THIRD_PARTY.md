# Third-party files in this repository
- `vendor/vision/`: MediaPipe Tasks Vision 1.5.0 and the hand landmarker model, by Google. Apache-2.0, see `vendor/vision/LICENSE`. Unchanged.
- `web/fonts/`: Atkinson Hyperlegible, by the Braille Institute. SIL Open Font License.
- `web/voice.json`, `web/voice-es.json` and `web/tour.json`: spoken with the Kokoro text-to-speech model (Apache-2.0). They are synthetic voices.
- `vendor/three/`: three.js 0.170 with its GLTF loader. MIT, see `vendor/three/LICENSE`. Only the import paths were changed.
- `vendor/hand/right.glb`: the generic hand from the WebXR Input Profiles project. MIT, see `vendor/hand/LICENSE`. Unchanged; it is posed and coloured when it loads.
- `android/` downloads the Meta Wearables Device Access Toolkit when it is built. It is not in this repository and has its own terms: https://wearables.developer.meta.com/terms
