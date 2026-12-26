package io.github.lavleshvaishy.surtaal

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.SystemClock
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import java.lang.ref.WeakReference

/** SurTaal: WebView wrapper for https://lavlesh-vaishy.github.io/SurTaal/
 *  YouTube gaane sirf YouTube ke official IFrame player me (background me ruk jaate hain).
 *  Audius gaane HTML <audio> se — unke liye background play + notification (MediaService). */
class MainActivity : ComponentActivity() {

    companion object {
        @Volatile var current: WeakReference<MainActivity>? = null
    }

    private lateinit var webView: WebView
    private val home = "https://lavlesh-vaishy.github.io/SurTaal/"

    /** true sirf jab Audius gaana chal raha ho (JS bridge se) — tab background me WebView pause nahi hota */
    @Volatile private var audiusPlaying = false
    private var lastBack = 0L
    private var askedNotif = false
    private var inBackground = false

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        current = WeakReference(this)
        webView = WebView(this)
        webView.setBackgroundColor(Color.parseColor("#121212"))
        setContentView(webView)

        with(webView.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            loadWithOverviewMode = true
            useWideViewPort = true
            cacheMode = WebSettings.LOAD_DEFAULT
            setSupportMultipleWindows(false)
        }
        webView.addJavascriptInterface(Bridge(), "SurTaalAndroid")

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                val url = request.url
                val host = url.host ?: return false
                // App ke andar: apni site, Google sign-in/Firebase pages. Baaki (jaise "Watch on YouTube", audius.co) bahar kholein.
                val inside = host == "lavlesh-vaishy.github.io" ||
                        host.endsWith("firebaseapp.com") || host == "accounts.google.com"
                if (inside || !request.isForMainFrame) return false
                return try {
                    startActivity(Intent(Intent.ACTION_VIEW, url)); true
                } catch (e: ActivityNotFoundException) { false }
            }
        }

        // Back: pehle web app ka navigation stack (ek-ek screen), Home par double-press exit.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val onSite = (webView.url ?: "").startsWith(home)
                if (onSite) {
                    webView.evaluateJavascript("(function(){try{return window.SurTaalBack?(window.SurTaalBack()?1:0):0}catch(e){return 0}})()") { r ->
                        if (r?.trim() != "1") nativeBack()
                    }
                } else nativeBack()
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            val data: Uri? = intent?.data
            webView.loadUrl(data?.toString()?.takeIf { it.startsWith(home) } ?: home)
        }
    }

    /** JS hook nahi mila (page load nahi hua / Google sign-in page): WebView history, phir double-press exit */
    private fun nativeBack() {
        if (webView.canGoBack()) { webView.goBack(); return }
        val now = SystemClock.elapsedRealtime()
        if (now - lastBack < 2000) exitApp()
        else { lastBack = now; Toast.makeText(this, "Dobara back dabayein exit ke liye", Toast.LENGTH_SHORT).show() }
    }

    fun exitApp() {
        audiusPlaying = false
        MediaService.stop(this)
        finish()
    }

    /** Notification ke buttons (MediaService) se aata hai */
    fun handleMediaAction(cmd: String) = runOnUiThread {
        if (!::webView.isInitialized) return@runOnUiThread
        webView.onResume(); webView.resumeTimers()
        webView.evaluateJavascript("window.SurTaalNative&&window.SurTaalNative('$cmd')", null)
        // agar JS ne play nahi kiya to background me phir se pause kar do (thodi der baad)
        webView.postDelayed({ if (inBackground && !audiusPlaying) { webView.onPause(); webView.pauseTimers() } }, 4000)
    }

    private fun onAudioState(playing: Boolean, audius: Boolean, title: String, artist: String) {
        audiusPlaying = playing && audius
        when {
            playing && audius -> { askNotificationPermission(); MediaService.show(this, true, title, artist) }
            audius -> MediaService.show(this, false, title, artist) // ruka hua: notification rehta hai, service foreground se hat jaati hai
            else -> MediaService.stop(this) // YouTube ya kuch nahi: koi background service nahi
        }
    }

    private fun askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && !askedNotif &&
            ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            askedNotif = true
            ActivityCompat.requestPermissions(this, arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7)
        }
    }

    inner class Bridge {
        @JavascriptInterface fun exitApp() { runOnUiThread { this@MainActivity.exitApp() } }
        @JavascriptInterface fun isApp(): Boolean = true
        @JavascriptInterface fun setAudioState(playing: Boolean, audius: Boolean, title: String?, artist: String?) {
            runOnUiThread { onAudioState(playing, audius, title ?: "", artist ?: "") }
        }
    }

    override fun onResume() {
        super.onResume()
        inBackground = false
        webView.onResume(); webView.resumeTimers()
    }

    override fun onPause() {
        super.onPause()
        // YouTube (ya kuch nahi chal raha): pehle jaisa — WebView pause, YouTube player ruk jaata hai.
        // Audius chal raha ho: WebView/timers chalte rahein taaki gaana aur agla gaana background me chale.
        if (!audiusPlaying) webView.onPause()
    }

    override fun onStop() {
        super.onStop()
        inBackground = true
        if (!audiusPlaying) webView.pauseTimers()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onDestroy() {
        MediaService.stop(this)
        if (current?.get() === this) current = null
        webView.destroy()
        super.onDestroy()
    }
}
