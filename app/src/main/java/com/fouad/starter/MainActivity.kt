package com.fouad.starter

import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.content.SharedPreferences
import android.os.Bundle
import android.util.Log
import android.webkit.ConsoleMessage
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewAssetLoader
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var webView: WebView
    private lateinit var assetLoader: WebViewAssetLoader
    private lateinit var diagnosticOverlay: TextView
    private val prefsName = "starter_prefs"

    @SuppressLint("SetJavaScriptEnabled", "AddJavascriptInterface")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val container = FrameLayout(this)
        container.layoutParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        )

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

        webView.addJavascriptInterface(AndroidBridge(), "AndroidBridge")

        assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView.webViewClient = object : WebViewClient() {
            @SuppressLint("NewApi")
            override fun shouldInterceptRequest(view: WebView, request: android.webkit.WebResourceRequest): android.webkit.WebResourceResponse? {
                val response = assetLoader.shouldInterceptRequest(request)
                if (response != null) {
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

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun showDiagnostic(message: String) {
        diagnosticOverlay.text = message
        diagnosticOverlay.visibility = android.view.View.VISIBLE
        diagnosticOverlay.postDelayed({ diagnosticOverlay.visibility = android.view.View.GONE }, 8000)
    }

    class AndroidBridge {
        @android.webkit.JavascriptInterface
        fun saveData(key: String, value: String): Boolean {
            return try {
                val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                prefs.edit().putString(key, value).apply()
                true
            } catch (e: Exception) {
                Log.e("AndroidBridge", "saveData error", e)
                false
            }
        }

        @android.webkit.JavascriptInterface
        fun loadData(key: String): String {
            val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
            return prefs.getString(key, "") ?: ""
        }

        @android.webkit.JavascriptInterface
        fun clearData(key: String): Boolean {
            return try {
                val prefs = getSharedPreferences(prefsName, Context.MODE_PRIVATE)
                prefs.edit().remove(key).apply()
                true
            } catch (e: Exception) {
                Log.e("AndroidBridge", "clearData error", e)
                false
            }
        }

        @android.webkit.JavascriptInterface
        fun getAppInfo(): String {
            return "{\"package\": \"${packageName}\", \"version\": \"1.0.0\"}"
        }
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
