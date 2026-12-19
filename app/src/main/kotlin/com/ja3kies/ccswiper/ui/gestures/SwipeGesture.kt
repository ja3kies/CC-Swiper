package com.klyro.ccmanager.ui.gestures

import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.changedToUp
import androidx.compose.ui.input.pointer.pointerInput

private const val SWIPE_THRESHOLD = 100f

/**
 * Detects horizontal swipe gestures on the node it is applied to.
 *
 * The callback receives 1 when the user swipes right (like) and -1 when the
 * user swipes left (dislike).
 */
fun Modifier.swipeDetector(onSwipe: (Int) -> Unit): Modifier {
    return this.pointerInput(Unit) {
        var total = 0f
        var lastX = 0f
        var active = true
        awaitPointerEventScope {
            val down = awaitFirstDown(requireUnconsumed = false)
            lastX = down.position.x
            while (active) {
                val event = awaitPointerEvent()
                var up = false
                for (change in event.changes) {
                    if (change.pressed) {
                        total += change.position.x - lastX
                        lastX = change.position.x
                    }
                    if (change.changedToUp()) up = true
                }
                if (up) active = false
            }
        }
        if (total > SWIPE_THRESHOLD) onSwipe(1) else if (total < -SWIPE_THRESHOLD) onSwipe(-1)
    }
}
