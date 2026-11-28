package com.fouad.starter

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.SharedPreferences
import android.os.Bundle
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebGLRenderingContext
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewAssetLoader
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView
import androidx.webkit.WebViewAssetLoaderCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var diagnosticOverlay: TextView
    private val prefsName = "starter_prefs"
    private val prefsKey = "saved_data"

    @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Full-screen container
        val container = FrameLayout(this)
        container.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )

        // WebView setup
        webView = WebView(this)
        webView.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )
        webView.setLayerType(WebView.LAYER_TYPE_HARDWARE, null)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowContentAccess = true
        settings.allowFileAccess = true
        settings.setSupportZoom(false)
        settings.loadWithOverviewMode = true
        settings.useWideViewPort = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.mediaPlaybackRequiresUserGesture = false

        // WebGL & hardware acceleration
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_GL)) {
            WebViewCompat.setWebGLRenderingContext(webView, WebGLRenderingContext.WEBGL2)
        }

        // JavaScript Bridge
        webView.addJavascriptInterface(AndroidBridge(this), "AndroidBridge")

        // Asset Loader for https://appassets.androidplatform.net/assets/
        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .addPathHandler("/assets/", object : WebViewAssetLoader.PathHandler() {
                @SuppressLint("NewApi")
                override fun handleRequest(request: WebViewAssetLoader.Request): WebViewAssetLoader.Response? {
                    val path = request.requestUri.path
                    val assetPath = if (path.startsWith("/assets/")) path.substring(8) else path
                    return try {
                        val inputStream = assets.open(assetPath)
                        val mimeType = when {
                            assetPath.endsWith(".html") -> "text/html; charset=utf-8"
                            assetPath.endsWith(".js") -> "application/javascript; charset=utf-8"
                            assetPath.endsWith(".css") -> "text/css; charset=utf-8"
                            assetPath.endsWith(".json") -> "application/json; charset=utf-8"
                            assetPath.endsWith(".png") -> "image/png"
                            assetPath.endsWith(".jpg") || assetPath.endsWith(".jpeg") -> "image/jpeg"
                            assetPath.endsWith(".svg") -> "image/svg+xml"
                            assetPath.endsWith(".wasm") -> "application/wasm"
                            assetPath.endsWith(".glb") || assetPath.endsWith(".gltf") -> "model/gltf-binary"
                            else -> "application/octet-stream"
                        }
                        WebViewAssetLoader.Response(mimeType, inputStream)
                    } catch (e: Exception) {
                        null
                    }
                }
            })
            .build()

        webView.webViewClient = object : WebViewClient() {
            @SuppressLint("NewApi")
            override fun shouldInterceptRequest(view: WebView, request: android.webkit.WebResourceRequest): android.webkit.WebResourceResponse? {
                val response = assetLoader.shouldInterceptRequest(request)
                if (response != null) {
                    // Add CORS header
                    return android.webkit.WebResourceResponse(
                        response.mimeType,
                        response.encoding,
                        response.inputStream
                    ).apply {
                        responseHeaders = mapOf("Access-Control-Allow-Origin" to "*")
                    }
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldInterceptRequest(view: WebView, url: String): android.webkit.WebResourceResponse? {
                val request = android.webkit.WebResourceRequest { url }
                return shouldInterceptRequest(view, request)
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                val message = "[JS Console] ${consoleMessage.messageLevel()}: ${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                Log.d("WebViewConsole", message)
                runOnUiThread {
                    showDiagnostic(message)
                }
                return true
            }
        }

        // Diagnostic overlay
        diagnosticOverlay = TextView(this).apply {
            setTextColor(0xFFFFFFFF.toInt())
            setBackgroundColor(0xCC000000.toInt())
            setPadding(24, 24, 24, 24)
            textSize = 14f
            visibility = android.view.View.GONE
            maxLines = 10
            isTextSelectable = true
        }

        container.addView(webView)
        container.addView(diagnosticOverlay)
        setContentView(container)

        // Load the app
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun showDiagnostic(message: String) {
        diagnosticOverlay.text = message
        diagnosticOverlay.visibility = android.view.View.VISIBLE
        diagnosticOverlay.postDelayed({ diagnosticOverlay.visibility = android.view.View.GONE }, 8000)
    }

    inner class AndroidBridge @JvmOverloads constructor(
        private val context: Context
    ) {
        private val prefs: SharedPreferences by lazy { context.getSharedPreferences(prefsName, Context.MODE_PRIVATE) }

        @JavascriptInterface
        fun saveData(key: String, value: String): Boolean {
            return try {
                prefs.edit().putString(key, value).apply()
                true
            } catch (e: Exception) {
                Log.e("AndroidBridge", "saveData error", e)
                false
            }
        }

        @JavascriptInterface
        fun loadData(key: String): String {
            return prefs.getString(key, "") ?: ""
        }

        @JavascriptInterface
        fun clearData(key: String): Boolean {
            return try {
                prefs.edit().remove(key).apply()
                true
            } catch (e: Exception) {
                Log.e("AndroidBridge", "clearData error", e)
                false
            }
        }

        @JavascriptInterface
        fun getAppInfo(): String {
            return "{\"package\": \"${context.packageName}\", \"version\": \"1.0.0\"}"
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
