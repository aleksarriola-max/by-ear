package org.byear.glasses

import android.graphics.ImageFormat
import android.graphics.Rect
import android.graphics.YuvImage
import android.util.Base64
import android.util.Log
import com.meta.wearable.dat.camera.Camera
import com.meta.wearable.dat.camera.addCamera
import com.meta.wearable.dat.camera.types.StreamConfiguration
import com.meta.wearable.dat.camera.types.VideoFrame
import com.meta.wearable.dat.camera.types.VideoQuality
import com.meta.wearable.dat.core.Wearables
import com.meta.wearable.dat.core.selectors.AutoDeviceSelector
import com.meta.wearable.dat.core.session.DeviceSession
import com.meta.wearable.dat.core.session.DeviceSessionState
import java.io.ByteArrayOutputStream
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.launch

/** Glasses that work with Meta's Wearables Device Access Toolkit. Opens the camera and keeps only the newest picture, so a slow phone never guides from an old one. */
class MetaGlasses(private val scope: CoroutineScope, private val problem: (String) -> Unit) : Glasses {
  override val pictures = Channel<String>(capacity = 1, onBufferOverflow = BufferOverflow.DROP_OLDEST)
  private var session: DeviceSession? = null
  private var camera: Camera? = null

  override val isOpen get() = session != null

  override fun open() {
    if (session != null) return
    Wearables.createSession(AutoDeviceSelector())
        .fold(
            onSuccess = { opened ->
              session = opened
              scope.launch { opened.errors.collect { problem(it.description) } }
              scope.launch {
                opened.state.collect { state ->
                  Log.i("ByEar", "session: $state")
                  if (state == DeviceSessionState.STARTED && camera == null) startCamera(opened)
                  if (state == DeviceSessionState.STOPPED && session === opened) { session = null; camera = null }
                }
              }
              opened.start()
            },
            onFailure = { error, _ -> problem(error.description) },
        )
  }

  private fun startCamera(opened: DeviceSession) {
    opened
        .addCamera(StreamConfiguration(videoQuality = VideoQuality.MEDIUM, frameRate = 15))
        .fold(
            onSuccess = { added ->
              camera = added
              scope.launch { added.stream.state.collect { Log.i("ByEar", "camera: $it") } }
              scope.launch(Dispatchers.Default) { added.stream.videoStream.collect { frame -> jpeg(frame)?.let(pictures::trySend) } }
              scope.launch { added.stream.errorStream.collect { problem(it.description) } }
              added.stream.start().onFailure { error, _ -> problem(error.description) }
            },
            onFailure = { error, _ -> problem(error.description) },
        )
  }

  override fun close() { camera?.stop(); session?.stop(); camera = null; session = null }

  /** The toolkit gives planar YUV 4:2:0. Android's JPEG writer wants the two colour planes interleaved. */
  private fun jpeg(frame: VideoFrame): String? {
    val w = frame.width; val h = frame.height; val luma = w * h; val chroma = luma / 4
    val source = frame.buffer.duplicate().apply { rewind() }
    if (frame.isCompressed || source.remaining() < luma + 2 * chroma) { Log.w("ByEar", "unexpected frame ${w}x$h ${source.remaining()}"); return null }
    val planar = ByteArray(luma + 2 * chroma).also(source::get)
    val mixed = planar.copyOf()
    for (i in 0 until chroma) { mixed[luma + 2 * i] = planar[luma + chroma + i]; mixed[luma + 2 * i + 1] = planar[luma + i] }
    val out = ByteArrayOutputStream()
    YuvImage(mixed, ImageFormat.NV21, w, h, null).compressToJpeg(Rect(0, 0, w, h), 85, out)
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
