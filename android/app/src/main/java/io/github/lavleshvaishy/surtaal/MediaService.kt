package io.github.lavleshvaishy.surtaal

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat

/** Audius gaana background me chal raha ho tab ka foreground service + notification
 *  ("SurTaal chal raha hai", Play/Pause/Next). YouTube ke liye kabhi start nahi hota. */
class MediaService : Service() {

    companion object {
        private const val CH = "surtaal_playback"
        private const val NID = 1107
        const val ACTION_SHOW = "io.github.lavleshvaishy.surtaal.SHOW"
        const val ACTION_TOGGLE = "io.github.lavleshvaishy.surtaal.TOGGLE"
        const val ACTION_NEXT = "io.github.lavleshvaishy.surtaal.NEXT"
        const val ACTION_PREV = "io.github.lavleshvaishy.surtaal.PREV"
        const val ACTION_STOP = "io.github.lavleshvaishy.surtaal.STOP"
        @Volatile var running = false

        fun show(ctx: Context, playing: Boolean, title: String, artist: String) {
            val i = Intent(ctx, MediaService::class.java).setAction(ACTION_SHOW)
                .putExtra("playing", playing).putExtra("title", title).putExtra("artist", artist)
            try {
                if (running) ctx.startService(i) // pehle se chal raha: sirf update
                else if (playing) ContextCompat.startForegroundService(ctx, i)
            } catch (e: Exception) { /* background start restriction: chupchap chhod do */ }
        }

        fun stop(ctx: Context) {
            if (running) try { ctx.stopService(Intent(ctx, MediaService::class.java)) } catch (e: Exception) { }
        }
    }

    private var wake: PowerManager.WakeLock? = null
    private var title = ""
    private var artist = ""

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        running = true
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(CH, "Music playback", NotificationManager.IMPORTANCE_LOW)
            ch.description = "Audius gaana background me chal raha ho tab"
            ch.setShowBadge(false)
            getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_TOGGLE -> forward("toggle")
            ACTION_NEXT -> forward("next")
            ACTION_PREV -> forward("prev")
            ACTION_STOP -> { forward("pause"); stopSelf(); return START_NOT_STICKY }
            else -> {
                val playing = intent?.getBooleanExtra("playing", false) ?: false
                title = intent?.getStringExtra("title") ?: title
                artist = intent?.getStringExtra("artist") ?: artist
                val n = build(playing)
                if (playing) {
                    try {
                        if (Build.VERSION.SDK_INT >= 29) startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
                        else startForeground(NID, n)
                        acquireWake()
                    } catch (e: Exception) {
                        // Android 12+: background se foreground start allowed nahi — notification update kar do
                        try { getSystemService(NotificationManager::class.java)?.notify(NID, n) } catch (e2: Exception) { }
                    }
                } else {
                    ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH)
                    try { getSystemService(NotificationManager::class.java)?.notify(NID, n) } catch (e: SecurityException) { }
                    releaseWake()
                }
            }
        }
        return START_NOT_STICKY
    }

    private fun forward(cmd: String) {
        val a = MainActivity.current?.get()
        if (a == null) { stopSelf(); return }
        a.handleMediaAction(cmd)
    }

    private fun pi(action: String, code: Int): PendingIntent =
        PendingIntent.getService(this, code, Intent(this, MediaService::class.java).setAction(action),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun build(playing: Boolean): Notification {
        val open = PendingIntent.getActivity(this, 0,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val line = listOf(title, artist).filter { it.isNotBlank() }.joinToString(" · ")
        return NotificationCompat.Builder(this, CH)
            .setSmallIcon(android.R.drawable.ic_media_play)
            .setContentTitle(if (playing) "SurTaal chal raha hai" else "SurTaal — ruka hua")
            .setContentText(line.ifBlank { "Audius" })
            .setContentIntent(open)
            .setDeleteIntent(pi(ACTION_STOP, 4))
            .setOngoing(playing)
            .setOnlyAlertOnce(true)
            .setSilent(true)
            .setShowWhen(false)
            .setCategory(NotificationCompat.CATEGORY_TRANSPORT)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .addAction(android.R.drawable.ic_media_previous, "Pichhla", pi(ACTION_PREV, 3))
            .addAction(if (playing) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play,
                if (playing) "Pause" else "Play", pi(ACTION_TOGGLE, 1))
            .addAction(android.R.drawable.ic_media_next, "Agla", pi(ACTION_NEXT, 2))
            .build()
    }

    private fun acquireWake() {
        if (wake?.isHeld == true) return
        val pm = getSystemService(Context.POWER_SERVICE) as PowerManager
        wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "SurTaal:playback").apply {
            setReferenceCounted(false); acquire(3 * 60 * 60 * 1000L)
        }
    }

    private fun releaseWake() { try { if (wake?.isHeld == true) wake?.release() } catch (e: Exception) { }; wake = null }

    override fun onDestroy() {
        running = false
        releaseWake()
        ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
        try { getSystemService(NotificationManager::class.java)?.cancel(NID) } catch (e: Exception) { }
        super.onDestroy()
    }
}
