package com.fouad.starter;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {
    private WebView webView;
    private WebViewAssetLoader assetLoader;
    private TextView diagnosticOverlay;
    private static final String PREFS_NAME = "starter_prefs";

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        FrameLayout container = new FrameLayout(this);
        container.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        webView = new WebView(this);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        webView.setLayerType(WebView.LAYER_TYPE_HARDWARE, null);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccess(true);
        settings.setSupportZoom(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        assetLoader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();

        webView.setWebViewClient(new WebViewClient() {
            @SuppressLint("NewApi")
            @Override
            public android.webkit.WebResourceResponse shouldInterceptRequest(WebView view, android.webkit.WebResourceRequest request) {
                // Use deprecated Uri-based method for compatibility with androidx.webkit:1.12.1
                WebViewAssetLoader.Response response = assetLoader.shouldInterceptRequest(view, request.getUri());
                if (response != null) {
                    return new android.webkit.WebResourceResponse(
                        response.getMimeType(),
                        response.getEncoding(),
                        response.getInputStream()
                    ) {
                        @Override
                        public java.util.Map<String, String> getResponseHeaders() {
                            return java.util.Collections.singletonMap("Access-Control-Allow-Origin", "*");
                        }
                    };
                }
                return super.shouldInterceptRequest(view, request);
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage consoleMessage) {
                String message = "[JS Console] " + consoleMessage.messageLevel() + ": " + consoleMessage.message() + " (" + consoleMessage.sourceId() + ":" + consoleMessage.lineNumber() + ")";
                Log.d("WebViewConsole", message);
                runOnUiThread(() -> showDiagnostic(message));
                return true;
            }
        });

        diagnosticOverlay = new TextView(this);
        diagnosticOverlay.setTextColor(0xFFFFFFFF);
        diagnosticOverlay.setBackgroundColor(0xCC000000);
        diagnosticOverlay.setPadding(24, 24, 24, 24);
        diagnosticOverlay.setTextSize(14f);
        diagnosticOverlay.setVisibility(android.view.View.GONE);
        diagnosticOverlay.setMaxLines(10);
        diagnosticOverlay.setTextIsSelectable(true);

        container.addView(webView);
        container.addView(diagnosticOverlay);
        setContentView(container);

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html");
    }

    private void showDiagnostic(String message) {
        diagnosticOverlay.setText(message);
        diagnosticOverlay.setVisibility(android.view.View.VISIBLE);
        diagnosticOverlay.postDelayed(() -> diagnosticOverlay.setVisibility(android.view.View.GONE), 8000);
    }

    public class AndroidBridge {
        @android.webkit.JavascriptInterface
        public boolean saveData(String key, String value) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            try {
                prefs.edit().putString(key, value).apply();
                return true;
            } catch (Exception e) {
                Log.e("AndroidBridge", "saveData error", e);
                return false;
            }
        }

        @android.webkit.JavascriptInterface
        public String loadData(String key) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            return prefs.getString(key, "");
        }

        @android.webkit.JavascriptInterface
        public boolean clearData(String key) {
            SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            try {
                prefs.edit().remove(key).apply();
                return true;
            } catch (Exception e) {
                Log.e("AndroidBridge", "clearData error", e);
                return false;
            }
        }

        @android.webkit.JavascriptInterface
        public String getAppInfo() {
            return "{\"package\": \"" + getPackageName() + "\", \"version\": \"1.0.0\"}";
        }
    }

    @Override
    protected void onDestroy() {
        webView.destroy();
        super.onDestroy();
    }
}
