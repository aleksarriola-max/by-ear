package org.byear.glasses

import kotlinx.coroutines.channels.ReceiveChannel

/**
 * All that By Ear asks of a pair of glasses: one picture after another. The voice needs nothing from the maker,
 * because the phone plays it on whatever Bluetooth speaker is connected. A new brand is one class with these four.
 */
interface Glasses {
  /** The newest picture as a base64 JPEG. Older ones may be dropped, never queued. */
  val pictures: ReceiveChannel<String>
  val isOpen: Boolean
  /** Safe to call again and again: the app does, until somebody puts the glasses on. */
  fun open()
  fun close()
}
