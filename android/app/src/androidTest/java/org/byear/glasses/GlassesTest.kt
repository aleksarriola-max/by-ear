package org.byear.glasses

import android.content.Intent
import android.net.Uri
import android.util.Log
import androidx.test.core.app.ActivityScenario
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.meta.wearable.dat.mockdevice.MockDeviceKit
import com.meta.wearable.dat.mockdevice.api.GlassesModel
import com.meta.wearable.dat.mockdevice.api.MockGlasses
import java.io.File
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

/** Simulated glasses from the toolkit play what Nora's glasses saw in the 3D kitchen. The app has to say the right things. */
@RunWith(AndroidJUnit4::class)
class GlassesTest {
  private val tools = InstrumentationRegistry.getInstrumentation()
  private val app = tools.targetContext

  private fun file(name: String): File = File(app.cacheDir, name).also { out -> tools.context.assets.open(name).use { from -> out.outputStream().use(from::copyTo) } }

  private lateinit var glasses: MockGlasses

  @Before fun buyGlasses() {
    tools.uiAutomation.grantRuntimePermission(app.packageName, "android.permission.BLUETOOTH_CONNECT")
    val kit = MockDeviceKit.getInstance(app); kit.enable()
    glasses = kit.pairGlasses(GlassesModel.RAYBAN_META).getOrThrow()
    glasses.services.camera.setCameraFeed(Uri.fromFile(file("glasses.mp4")))
  }

  @After fun takeThemOff() = MockDeviceKit.getInstance(app).disable()

  private fun js(activity: ActivityScenario<MainActivity>, code: String): String {
    val done = CountDownLatch(1); var answer = ""
    activity.onActivity { it.page.evaluateJavascript(code) { value -> answer = value; done.countDown() } }
    assertTrue("the page did not answer", done.await(60, TimeUnit.SECONDS)); return answer
  }

  private fun waitFor(what: String, seconds: Int, test: () -> Boolean) {
    val end = System.currentTimeMillis() + seconds * 1000L
    while (!test()) { assertTrue("waited $seconds s for $what", System.currentTimeMillis() < end); Thread.sleep(500) }
    Log.i("ByEar", "got $what")
  }

  @Test fun itGuidesFromWhatTheGlassesSee() {
    val scene = file("glasses.json").readText()
    ActivityScenario.launch<MainActivity>(Intent(app, MainActivity::class.java).putExtra("cpu", true)).use { activity ->
      waitFor("the page", 90) { js(activity, "!!(window.st && st.ready)") == "true" }
      js(activity, "st.rehearse($scene, 504); setInterval(() => { const b = document.getElementById('yes'); if (!b.hidden) b.click(); }, 300)")
      glasses.powerOn(); glasses.unfold(); glasses.don() // only now does the video start
      waitFor("pictures from the glasses", 60) { js(activity, "st.frames > 2") == "true" }
      var said = emptyList<String>()
      waitFor("the finger", 60) { js(activity, "st.found > 5") == "true" }
      waitFor("the right time on the display", 240) { activity.onActivity { said = it.said.toList() }; "confirm" in said }
      waitFor("the microwave to start", 60) { activity.onActivity { said = it.said.toList() }; said.any { it.startsWith("running") } }
      Log.i("ByEar", "RESULT frames ${js(activity, "st.frames")} finger ${js(activity, "st.found")} readings ${js(activity, "st.reads")} said $said")
      assertTrue("it led the finger", said.any { it.startsWith("move") })
      assertTrue("it caught the wrong key", "wrong" in said)
      assertEquals("it never lost the panel", 0, said.count { it == "remap" })
    }
  }
}
