# ProGuard rules for Android Cloud Starter
# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/android-sdk/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing proguardFiles
# in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# Keep WebView JavaScript interface
-keepclassmembers class com.fouad.starter.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep WebViewAssetLoader
-keep class androidx.webkit.WebViewAssetLoader { *; }
-keep class androidx.webkit.WebViewAssetLoaderCompat { *; }

# Keep WebGL classes
-keep class android.webkit.WebGLRenderingContext { *; }
