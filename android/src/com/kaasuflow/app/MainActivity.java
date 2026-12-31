package com.kaasuflow.app;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.content.DialogInterface;
import org.json.JSONObject;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQUEST = 1001;
    private WebView webView;
    private FrameLayout rootLayout;
    private ValueCallback<Uri[]> filePathCallback;
    private Boolean lastIsDark = null;
    private String lastThemeHex = null;
    private boolean lastImeVisible = false;
    private boolean pageReady = false;
    private String pendingShortcut = null;
    private String pendingSharedText = null;
    private int preferredTextZoom = 0; // 0 = auto follow phone fontScale (clamped safely)
    private volatile boolean biometricActive = false;
    private CancellationSignal activeBioCancel = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        rootLayout = new FrameLayout(this);
        rootLayout.setBackgroundColor(Color.parseColor("#050609"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#050609"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(true);
        applyDisplayScale();

        webView.addJavascriptInterface(new KaasuBridge(), "AndroidBridge");
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && url.startsWith("file://")) {
                    return false;
                }
                if (url != null && (url.startsWith("http://") || url.startsWith("https://"))) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(intent);
                    } catch (Exception ignored) {}
                    return true;
                }
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageReady = true;
                dispatchPendingLaunch();
            }
        });

        captureLaunchIntent(getIntent());

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    String[] mimeTypes = new String[]{
                            "application/pdf",
                            "application/json",
                            "text/csv",
                            "text/comma-separated-values",
                            "text/tab-separated-values",
                            "text/plain",
                            "application/vnd.ms-excel",
                            "application/octet-stream"
                    };
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes);
                    startActivityForResult(Intent.createChooser(intent, "Select Statement or Backup"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        rootLayout.addView(
                webView,
                new FrameLayout.LayoutParams(
                        FrameLayout.LayoutParams.MATCH_PARENT,
                        FrameLayout.LayoutParams.MATCH_PARENT
                )
        );

        // Apply safe-area padding for status bar, navigation bar & keyboard (API 35 edge-to-edge friendly)
        rootLayout.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                final boolean imeVisible;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    Insets sysBars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    Insets ime = insets.getInsets(WindowInsets.Type.ime());
                    int bottom = Math.max(sysBars.bottom, ime.bottom);
                    v.setPadding(sysBars.left, sysBars.top, sysBars.right, bottom);
                    imeVisible = insets.isVisible(WindowInsets.Type.ime()) || ime.bottom > sysBars.bottom + 20;
                } else {
                    int bottomInset = insets.getSystemWindowInsetBottom();
                    v.setPadding(
                            insets.getSystemWindowInsetLeft(),
                            insets.getSystemWindowInsetTop(),
                            insets.getSystemWindowInsetRight(),
                            bottomInset
                    );
                    int rootHeight = v.getRootView().getHeight();
                    imeVisible = rootHeight > 0 && bottomInset > (rootHeight * 0.15f);
                }
                if (imeVisible != lastImeVisible) {
                    lastImeVisible = imeVisible;
                    if (webView != null) {
                        webView.post(new Runnable() {
                            @Override
                            public void run() {
                                if (webView != null) {
                                    webView.evaluateJavascript(
                                            "window.setKeyboardOpen && window.setKeyboardOpen(" + imeVisible + ")",
                                            null
                                    );
                                }
                            }
                        });
                    }
                }
                return insets;
            }
        });

        setContentView(rootLayout);
        applySystemBars(true);

        if (savedInstanceState == null) {
            webView.loadUrl("file:///android_asset/index.html");
        } else {
            webView.restoreState(savedInstanceState);
        }
    }

    private void applySystemBars(final boolean isDark) {
        applySystemBars(isDark ? "#050609" : "#EEF2F8", isDark);
    }

    private void applySystemBars(final String hexColor, final boolean isDark) {
        final String safeHex = (hexColor != null && hexColor.matches("^#[0-9a-fA-F]{6}$"))
                ? hexColor
                : (isDark ? "#050609" : "#EEF2F8");
        if (lastIsDark != null && lastIsDark == isDark && safeHex.equalsIgnoreCase(lastThemeHex)) return;
        lastIsDark = isDark;
        lastThemeHex = safeHex;
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                int bgColor = Color.parseColor(safeHex);
                rootLayout.setBackgroundColor(bgColor);
                webView.setBackgroundColor(bgColor);

                Window window = getWindow();
                if (window == null) return;
                window.setStatusBarColor(bgColor);
                window.setNavigationBarColor(bgColor);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    WindowInsetsController controller = window.getInsetsController();
                    if (controller != null) {
                        int lightFlags = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                        controller.setSystemBarsAppearance(isDark ? 0 : lightFlags, lightFlags);
                    }
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    View decor = window.getDecorView();
                    int flags = decor.getSystemUiVisibility();
                    if (isDark) {
                        flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                        }
                    } else {
                        flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                        }
                    }
                    decor.setSystemUiVisibility(flags);
                }
            }
        });
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureLaunchIntent(intent);
        if (pageReady) {
            dispatchPendingLaunch();
        }
    }

    private void captureLaunchIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        String shortcut = intent.getStringExtra("shortcut");
        if (shortcut != null && !shortcut.trim().isEmpty()) {
            pendingShortcut = shortcut.trim();
            pendingSharedText = null;
            return;
        }
        if (Intent.ACTION_SEND.equals(action) && "text/plain".equals(intent.getType())) {
            String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
            String text = intent.getStringExtra(Intent.EXTRA_TEXT);
            StringBuilder sb = new StringBuilder();
            if (subject != null && !subject.trim().isEmpty()) sb.append(subject.trim());
            if (text != null && !text.trim().isEmpty()) {
                if (sb.length() > 0) sb.append(' ');
                sb.append(text.trim());
            }
            if (sb.length() > 0) {
                pendingSharedText = sb.toString();
                pendingShortcut = null;
            }
        }
    }

    private void dispatchPendingLaunch() {
        if (webView == null) return;
        if (pendingShortcut == null && pendingSharedText == null) return;
        final String sc = pendingShortcut != null ? pendingShortcut : "";
        final String st = pendingSharedText != null ? pendingSharedText : "";
        pendingShortcut = null;
        pendingSharedText = null;
        final String js = "window.handleNativeLaunch && window.handleNativeLaunch("
                + JSONObject.quote(sc) + ","
                + JSONObject.quote(st) + ");";
        webView.post(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript(js, null);
                }
            }
        });
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST && filePathCallback != null) {
            Uri[] results = null;
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                results = new Uri[]{data.getData()};
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) {
            webView.saveState(outState);
        }
    }

    @Override
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                    "(function(){ return window.handleAndroidBack ? window.handleAndroidBack() : false; })()",
                    new ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String value) {
                            if (!"true".equals(value)) {
                                MainActivity.super.onBackPressed();
                            }
                        }
                    }
            );
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (webView != null && !biometricActive) {
            webView.evaluateJavascript("window.onNativePause && window.onNativePause()", null);
        }
    }

    private void applyDisplayScale() {
        if (webView == null) return;
        try {
            Configuration cfg = getResources().getConfiguration();
            int zoomPct;
            if (preferredTextZoom >= 85 && preferredTextZoom <= 135) {
                zoomPct = preferredTextZoom;
            } else {
                float fs = cfg.fontScale;
                if (fs <= 0f) fs = 1.0f;
                int maxZoom = cfg.screenWidthDp > 0 && cfg.screenWidthDp <= 340 ? 118 : 128;
                zoomPct = Math.round(Math.max(90f, Math.min((float) maxZoom, fs * 100f)));
            }
            webView.getSettings().setTextZoom(zoomPct);
        } catch (Exception ignored) {}
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        applyDisplayScale();
        if (webView != null) {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    if (webView != null) {
                        webView.evaluateJavascript("window.onDisplayScaleChanged && window.onDisplayScaleChanged()", null);
                    }
                }
            });
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyDisplayScale();
        if (webView != null) {
            webView.evaluateJavascript("window.onNativeResume && window.onNativeResume()", null);
            webView.evaluateJavascript("window.onDisplayScaleChanged && window.onDisplayScaleChanged()", null);
        }
    }

    @Override
    protected void onDestroy() {
        if (activeBioCancel != null) {
            try { activeBioCancel.cancel(); } catch (Exception ignored) {}
            activeBioCancel = null;
        }
        biometricActive = false;
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private String checkBiometricAvailability() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                BiometricManager bm = getSystemService(BiometricManager.class);
                if (bm == null) return "unavailable";
                int res = bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK);
                if (res == BiometricManager.BIOMETRIC_SUCCESS) return "available";
                if (res == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) return "none_enrolled";
                return "unavailable";
            } else if (Build.VERSION.SDK_INT == Build.VERSION_CODES.Q) {
                BiometricManager bm = getSystemService(BiometricManager.class);
                if (bm == null) return "unavailable";
                int res = bm.canAuthenticate();
                if (res == BiometricManager.BIOMETRIC_SUCCESS) return "available";
                if (res == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) return "none_enrolled";
                return "unavailable";
            } else if (Build.VERSION.SDK_INT == Build.VERSION_CODES.P) {
                FingerprintManager fm = (FingerprintManager) getSystemService(Context.FINGERPRINT_SERVICE);
                if (fm == null || !fm.isHardwareDetected()) return "unavailable";
                return fm.hasEnrolledFingerprints() ? "available" : "none_enrolled";
            }
        } catch (Exception ignored) {}
        return "unavailable";
    }

    private void notifyBiometricResult(final boolean success, final String errMsg) {
        final String js = "window.onBiometricResult && window.onBiometricResult("
                + success + "," + JSONObject.quote(errMsg != null ? errMsg : "") + ");";
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView != null) {
                    webView.evaluateJavascript(js, null);
                }
            }
        });
    }

    public class KaasuBridge {
        @JavascriptInterface
        public String isBiometricAvailable() {
            return checkBiometricAvailability();
        }

        @JavascriptInterface
        public void promptBiometric(final String title, final String subtitle) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
                        notifyBiometricResult(false, "Biometric requires Android 9+");
                        return;
                    }
                    String status = checkBiometricAvailability();
                    if (!"available".equals(status)) {
                        notifyBiometricResult(false, "none_enrolled".equals(status) ? "Enroll a fingerprint in phone Settings first" : "Biometric unavailable");
                        return;
                    }
                    if (activeBioCancel != null) {
                        try { activeBioCancel.cancel(); } catch (Exception ignored) {}
                        activeBioCancel = null;
                    }
                    final String safeTitle = (title != null && !title.trim().isEmpty()) ? title.trim() : "Unlock Kaasu Flow";
                    final String safeSub = (subtitle != null && !subtitle.trim().isEmpty()) ? subtitle.trim() : "Scan fingerprint or tap Use PIN";
                    try {
                        BiometricPrompt.Builder builder = new BiometricPrompt.Builder(MainActivity.this)
                                .setTitle(safeTitle)
                                .setSubtitle(safeSub)
                                .setNegativeButton("Use PIN", getMainExecutor(), new DialogInterface.OnClickListener() {
                                    @Override
                                    public void onClick(DialogInterface dialog, int which) {
                                        biometricActive = false;
                                        activeBioCancel = null;
                                        notifyBiometricResult(false, "Use PIN");
                                    }
                                });
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                            builder.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK);
                        }
                        BiometricPrompt prompt = builder.build();
                        CancellationSignal cancel = new CancellationSignal();
                        activeBioCancel = cancel;
                        biometricActive = true;
                        prompt.authenticate(cancel, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                            @Override
                            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                                biometricActive = false;
                                activeBioCancel = null;
                                notifyBiometricResult(true, "");
                            }

                            @Override
                            public void onAuthenticationError(int errorCode, CharSequence errString) {
                                biometricActive = false;
                                activeBioCancel = null;
                                notifyBiometricResult(false, errString != null ? errString.toString() : "Canceled");
                            }

                            @Override
                            public void onAuthenticationFailed() {
                                // Let Android handle retry attempts natively until success/cancel/error
                            }
                        });
                    } catch (Exception e) {
                        biometricActive = false;
                        activeBioCancel = null;
                        notifyBiometricResult(false, "Could not start fingerprint prompt");
                    }
                }
            });
        }

        @JavascriptInterface
        public void setTheme(boolean isDark) {
            applySystemBars(isDark);
        }

        @JavascriptInterface
        public void setThemeHex(String hexColor, boolean isDark) {
            applySystemBars(hexColor, isDark);
        }

        @JavascriptInterface
        public float getSystemFontScale() {
            try {
                float fs = getResources().getConfiguration().fontScale;
                return fs > 0f ? fs : 1.0f;
            } catch (Exception ignored) {
                return 1.0f;
            }
        }

        @JavascriptInterface
        public void setTextZoom(final int pct) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    preferredTextZoom = (pct >= 85 && pct <= 135) ? pct : 0;
                    applyDisplayScale();
                }
            });
        }

        @JavascriptInterface
        public void haptic() {
            try {
                Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                if (v != null && v.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        v.vibrate(VibrationEffect.createOneShot(14, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        v.vibrate(14);
                    }
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void shareText(final String filename, final String mimeType, final String content) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent sendIntent = new Intent(Intent.ACTION_SEND);
                        sendIntent.setType("text/plain");
                        sendIntent.putExtra(Intent.EXTRA_SUBJECT, filename);
                        sendIntent.putExtra(Intent.EXTRA_TEXT, content);
                        startActivity(Intent.createChooser(sendIntent, "Export " + filename));
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public void printPage(final String jobName) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        if (webView == null) return;
                        PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (printManager == null) return;
                        String safeName = (jobName != null && !jobName.trim().isEmpty())
                                ? jobName.replaceAll("[^a-zA-Z0-9._-]", "_")
                                : "KaasuFlow_Statement";
                        PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(safeName);
                        PrintAttributes attrs = new PrintAttributes.Builder()
                                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                                .build();
                        printManager.print(safeName, adapter, attrs);
                    } catch (Exception ignored) {}
                }
            });
        }
    }
}
