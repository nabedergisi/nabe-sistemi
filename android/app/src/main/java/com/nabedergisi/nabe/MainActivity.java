package com.nabedergisi.nabe;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String APP_URL = "https://nabedergisi.github.io/nabe-sistemi/";
    private static final String APP_HOST = "nabedergisi.github.io";

    private FrameLayout rootLayout;
    private WebView webView;
    private boolean pageLoaded = false;
    private OnBackInvokedCallback backInvokedCallback;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        configureSystemBars();

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(0xFF0B141A);
        rootLayout.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        // Apply clean system bar + keyboard insets (essential for Android 15 edge-to-edge)
        rootLayout.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                if (Build.VERSION.SDK_INT >= 30) {
                    android.graphics.Insets sys = insets.getInsets(
                            WindowInsets.Type.systemBars() | WindowInsets.Type.ime()
                    );
                    v.setPadding(sys.left, sys.top, sys.right, sys.bottom);
                    return WindowInsets.CONSUMED;
                } else {
                    v.setPadding(
                            insets.getSystemWindowInsetLeft(),
                            insets.getSystemWindowInsetTop(),
                            insets.getSystemWindowInsetRight(),
                            insets.getSystemWindowInsetBottom()
                    );
                    return insets.consumeSystemWindowInsets();
                }
            }
        });

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF0B141A);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setLayoutParams(new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new NabeBridge(), "NabeAndroid");
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if (host != null && host.equalsIgnoreCase(APP_HOST)) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Throwable ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request != null && request.isForMainFrame() && !pageLoaded) {
                    String offlineHtml =
                            "<!doctype html><html lang='tr'><head><meta charset='utf-8'>"
                            + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                            + "<style>body{margin:0;height:100vh;display:flex;flex-direction:column;"
                            + "align-items:center;justify-content:center;background:#0B141A;color:#E9EDEF;"
                            + "font-family:sans-serif;text-align:center;padding:24px;}"
                            + "p{color:#8696A0;max-width:280px;line-height:1.5;}"
                            + "button{margin-top:14px;padding:12px 24px;border:0;border-radius:12px;"
                            + "background:#21C063;color:#0B141A;font-size:15px;font-weight:700;}</style>"
                            + "</head><body><h2>Bağlantı Yok</h2>"
                            + "<p>Nabe açılırken internet bağlantısı kurulamadı.</p>"
                            + "<button onclick=\"location.replace('" + APP_URL + "')\">Tekrar Dene</button>"
                            + "</body></html>";
                    view.loadDataWithBaseURL(null, offlineHtml, "text/html", "UTF-8", null);
                }
            }
        });

        rootLayout.addView(webView);
        setContentView(rootLayout);

        registerBackHandler();
        UnreadCheckJobService.schedule(this);

        webView.loadUrl(APP_URL);
    }

    @SuppressWarnings("deprecation")
    private void configureSystemBars() {
        Window window = getWindow();
        if (window == null) return;
        window.setStatusBarColor(0xFF0B141A);
        window.setNavigationBarColor(0xFF0B141A);
        if (Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
            WindowInsetsController ctrl = window.getInsetsController();
            if (ctrl != null) {
                ctrl.setSystemBarsAppearance(0,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
            }
        }
    }

    private void registerBackHandler() {
        if (Build.VERSION.SDK_INT >= 33) {
            backInvokedCallback = new OnBackInvokedCallback() {
                @Override
                public void onBackInvoked() {
                    handleBackPress();
                }
            };
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backInvokedCallback);
        }
    }

    private void handleBackPress() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript(
                "(function(){ return typeof window.__nabeHandleBack === 'function' ? window.__nabeHandleBack() : false; })()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if ("true".equals(value)) {
                            return;
                        }
                        if (webView.canGoBack()) {
                            webView.goBack();
                        } else {
                            finish();
                        }
                    }
                }
        );
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBackPress();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
            if (pageLoaded) {
                webView.evaluateJavascript(
                        "window.dispatchEvent(new Event('nabe-native-resume'));", null);
            }
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null) {
            webView.onPause();
        }
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backInvokedCallback != null) {
            try {
                getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backInvokedCallback);
            } catch (Throwable ignored) {
            }
        }
        if (webView != null) {
            rootLayout.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private final class NabeBridge {
        @JavascriptInterface
        public boolean isNativeApp() {
            return true;
        }

        @JavascriptInterface
        public String getAppVersion() {
            return "1.0.0";
        }

        @JavascriptInterface
        public void setCredentials(String token, String owner, String repo) {
            Prefs.saveCredentials(MainActivity.this, token, owner, repo);
            UnreadCheckJobService.schedule(MainActivity.this);
        }

        @JavascriptInterface
        public void clearCredentials() {
            Prefs.clearCredentials(MainActivity.this);
            UnreadCheckJobService.cancel(MainActivity.this);
            NabeWidgetProvider.updateBadge(MainActivity.this, 0);
        }

        @JavascriptInterface
        public void updateUnreadCount(int count, String detail) {
            NabeWidgetProvider.updateBadge(MainActivity.this, count);
        }

        @JavascriptInterface
        public boolean canPinBadgeIcon() {
            try {
                AppWidgetManager mgr = AppWidgetManager.getInstance(MainActivity.this);
                return mgr != null && mgr.isRequestPinAppWidgetSupported();
            } catch (Throwable ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean hasBadgeWidget() {
            return NabeWidgetProvider.hasAnyWidget(MainActivity.this);
        }

        @JavascriptInterface
        public boolean pinBadgeIcon() {
            try {
                AppWidgetManager mgr = AppWidgetManager.getInstance(MainActivity.this);
                if (mgr != null && mgr.isRequestPinAppWidgetSupported()) {
                    ComponentName provider = new ComponentName(MainActivity.this, NabeWidgetProvider.class);
                    return mgr.requestPinAppWidget(provider, null, null);
                }
            } catch (Throwable ignored) {
            }
            return false;
        }

        @JavascriptInterface
        public void openBatterySettings() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    openAppDetailsSettings();
                }
            });
        }

        @JavascriptInterface
        public boolean saveTextFile(final String filename, final String content, final String mimeType) {
            final String safeName = (filename == null || filename.trim().isEmpty())
                    ? "nabe-export.txt"
                    : filename.replaceAll("[\\\\/:*?\"<>|]", "_");
            final String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                    ? "text/plain"
                    : mimeType.split(";")[0].trim();
            final byte[] bytes = (content == null ? "" : content).getBytes(StandardCharsets.UTF_8);

            boolean ok = false;
            try {
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    cv.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    cv.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    ContentResolver cr = getContentResolver();
                    Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                    if (uri != null) {
                        try (OutputStream os = cr.openOutputStream(uri)) {
                            if (os != null) {
                                os.write(bytes);
                                ok = true;
                            }
                        }
                    }
                } else {
                    File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (dir != null) {
                        if (!dir.exists()) dir.mkdirs();
                        File f = new File(dir, safeName);
                        try (FileOutputStream fos = new FileOutputStream(f)) {
                            fos.write(bytes);
                            ok = true;
                        }
                    }
                }
            } catch (Throwable ignored) {
            }

            final boolean saved = ok;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(
                            MainActivity.this,
                            saved ? ("İndirilenler'e kaydedildi: " + safeName) : "Dosya kaydedilemedi.",
                            Toast.LENGTH_SHORT
                    ).show();
                }
            });
            return ok;
        }
    }

    private void openAppDetailsSettings() {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", getPackageName(), null));
            startActivity(intent);
        } catch (Throwable ignored) {
        }
    }
}
