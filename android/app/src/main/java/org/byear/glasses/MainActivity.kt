package org.byear.glasses

import android.Manifest.permission.BLUETOOTH_CONNECT
import android.annotation.SuppressLint
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import androidx.activity.ComponentActivity
import androidx.activity.result.contract.ActivityResultContracts.RequestMultiplePermissions
import androidx.lifecycle.lifecycleScope
import androidx.webkit.WebViewAssetLoader
import androidx.webkit.WebViewClientCompat
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.types.Permission
import com.meta.wearable.dat.core.types.PermissionStatus
import com.meta.wearable.dat.core.types.RegistrationState
import java.util.concurrent.CopyOnWriteArrayList
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

/**
 * By Ear on camera glasses. The glasses send pictures, the page in web/glasses.html decides what to say, and the
 * phone plays it through the connected Bluetooth speaker, which is the pair of glasses.
 */
class MainActivity : ComponentActivity() {
  /** Everything the guide has said, for the test. */
  val said = CopyOnWriteArrayList<String>()
  lateinit var page: WebView
  private val asked = Channel<Unit>(Channel.CONFLATED)
  private val glasses: Glasses by lazy { MetaGlasses(lifecycleScope) { Log.w("ByEar", it) } }

  private val phonePermission = registerForActivityResult(RequestMultiplePermissions()) { answer ->
    if (answer[BLUETOOTH_CONNECT] != false) { Wearables.initialize(this); connect() }
  }
  private val cameraPermission = registerForActivityResult(Wearables.RequestPermissionContract()) { answer ->
    answer.onSuccess { if (it == PermissionStatus.Granted) glasses.open() }
  }

  @SuppressLint("SetJavaScriptEnabled")
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
    val files = WebViewAssetLoader.Builder().addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this)).build()
    page = WebView(this).apply {
      settings.javaScriptEnabled = true
      settings.mediaPlaybackRequiresUserGesture = false // the first words come before any tap
      webViewClient = object : WebViewClientCompat() {
        override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = files.shouldInterceptRequest(request.url)
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = request.url.host != "appassets.androidplatform.net"
      }
      addJavascriptInterface(Bridge(), "Android")
    }
    setContentView(page)
    page.loadUrl("https://appassets.androidplatform.net/web/glasses.html?server=" + Uri.encode(BuildConfig.SERVER) + if (intent.getBooleanExtra("cpu", false)) "&cpu" else "") // a phone without a graphics chip
    // One picture at a time: the next goes in when the page says it has finished with the last.
    lifecycleScope.launch { while (true) { asked.receive(); val picture = glasses.pictures.receive(); page.evaluateJavascript("frame('$picture')", null) } }
    phonePermission.launch(arrayOf(BLUETOOTH_CONNECT))
  }

  private fun connect() {
    lifecycleScope.launch {
      Wearables.registrationState.collect { state -> Log.i("ByEar", "glasses: $state"); if (state == RegistrationState.REGISTERED) openCamera() }
    }
    if (Wearables.registrationState.value != RegistrationState.REGISTERED) Wearables.startRegistration(this)
  }

  private var looking = false
  private var cameraAsked = false

  /** The glasses can be put on after the app opens, or folded and opened again, so this keeps looking. */
  private fun openCamera() {
    if (looking) return
    looking = true
    lifecycleScope.launch {
      while (isActive) {
        if (!glasses.isOpen) {
          Wearables.checkPermissionStatus(Permission.CAMERA)
              .onSuccess {
                Log.i("ByEar", "camera permission: $it")
                if (it == PermissionStatus.Granted) glasses.open()
                else if (!cameraAsked) { cameraAsked = true; cameraPermission.launch(Permission.CAMERA) }
              }
              .onFailure { error, _ -> Log.i("ByEar", "no glasses yet: ${error.description}") }
        }
        delay(1500)
      }
    }
  }

  override fun onDestroy() { glasses.close(); page.destroy(); super.onDestroy() }

  inner class Bridge {
    @JavascriptInterface fun ready() { asked.trySend(Unit) }
    @JavascriptInterface fun said(what: String) { said += what; Log.i("ByEar", "said $what") }
  }
}
