# Which glasses?

By Ear is a free phone app for glasses you already own. It isn't made or endorsed by any glasses maker.

It needs two things from a pair: a camera an app may use, and a speaker that works over Bluetooth. Everything else runs on the phone. In the code, a brand is one small class ([`Glasses.kt`](../android/app/src/main/java/org/byear/glasses/Glasses.kt)): give the newest picture, open, close.

| Glasses | Where we are |
| --- | --- |
| Those that work with Meta's Wearables Device Access Toolkit | Built. Passed on the toolkit's simulated glasses ([log](glasses-run.txt)). Not tried on a real pair |
| Others that let apps use the camera, such as Mentra Live or Brilliant Labs | Not built. Each needs its own class and its own test |
| Glasses with no camera, or a camera closed to apps | Can't work |
| No glasses | The camera page works with a phone on a stand (`/camera`) |

To add one: write the class, feed it `android/app/src/androidTest/assets/glasses.mp4` through that maker's simulator or a real pair, and get `GlassesTest` to pass.
