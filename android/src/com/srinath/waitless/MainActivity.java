package com.srinath.waitless;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Toast;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.JavascriptInterface;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Rapid Dine v5.12.0.
 *
 * WebView wrapper with LIVE multi-phone sync: loads the live server
 * (https://tokentable-waitless.onrender.com) first so customer and owner
 * phones share one queue; if that load fails (offline / server asleep),
 * it falls back to the bundled index.html asset, which itself retries
 * the live API and shows a clear Demo (single phone) badge until live
 * sync connects.
 * Customer + Hotel Owner logins, the near-hotel live-crowd gate, 5-minute
 * hold, reschedule and check-in-code rules all live in the bundled web app.
 * This shell provides branding/splash, back-stack handling, the Android
 * location permission + WebView geolocation grant so real GPS can drive
 * the near-hotel unlock (the in-app Demo Location simulator works with no
 * permission at all), and FLAG_SECURE capture protection: screenshots,
 * screen recording and the recents thumbnail are blocked/blanked.
 * No secrets are embedded here.
 */
public class MainActivity extends Activity {

    private static final String LIVE_URL =
            "https://tokentable-waitless.onrender.com/";
    private static final String APP_URL = "file:///android_asset/index.html";
    private static final int REQ_LOCATION = 2001;
    private static final int REQ_NOTIFICATIONS = 2002;
    private static final String CHANNEL_ID = "token-called";

    // Light cream / Midnight Blue-Grey dark chrome (v5.2.0). The web app theme
    // defaults to System, so splash + bars follow the phone mode.
    private boolean nightMode() {
        return (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }
    private int colorBg() {
        return Color.parseColor(nightMode() ? "#0B1220" : "#F5EEE3");
    }
    private int colorText() {
        return Color.parseColor(nightMode() ? "#F2F7FF" : "#1E2226");
    }
    private int colorMuted() {
        return Color.parseColor(nightMode() ? "#AFC2DA" : "#8A8F94");
    }
    private static final int COLOR_YELLOW = Color.parseColor("#189E6A");

    private WebView webView;
    private FrameLayout rootView;
    private LinearLayout splashView;
    private boolean firstLoadDone = false;
    private boolean liveLoadFailed = false;
    // Pending WebView geolocation prompt waiting on the runtime permission.
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;
    // Android 14+ screen-capture callback (screenshot attempt detector).
    private Object screenCaptureCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Capture protection FIRST, before any content is shown:
        // FLAG_SECURE blocks screenshots and screen recording and blanks
        // the recents thumbnail. We deliberately do not set
        // excludeFromRecents, so relaunch/multitasking still work normally
        // while the thumbnail itself shows nothing.
        try { applySecureFlag(); } catch (Throwable ignored) {}
        try { registerCaptureCallback(); } catch (Throwable ignored) {}
        try {
            getWindow().setStatusBarColor(colorBg());
            getWindow().setNavigationBarColor(colorBg());
        } catch (Throwable ignored) {}

        FrameLayout root = new FrameLayout(this);
        rootView = root;
        root.setBackgroundColor(colorBg());

        try {
            webView = buildWebView();
            root.addView(webView, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        } catch (Throwable webViewError) {
            // WebView provider missing/updating must not close the app:
            // show a clear message instead of crashing on open.
            webView = null;
            TextView msg = text("Rapid Dine could not start the in-app browser.\n"
                    + "Please update Android System WebView / Chrome, then reopen the app.",
                    16, colorText(), false);
            msg.setPadding(dp(28), dp(28), dp(28), dp(28));
            root.addView(msg, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        }

        try {
            splashView = buildSplash();
            root.addView(splashView, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        } catch (Throwable ignored) { splashView = null; }

        setContentView(root);
        try { createNotificationChannel(); } catch (Throwable ignored) {}
        // Ask for ONE permission set after the first frame, never two
        // requestPermissions calls back-to-back inside onCreate (some
        // OEM builds cancel/crash the second request on fresh install).
        root.postDelayed(new Runnable() {
            @Override public void run() {
                try {
                    if (!hasLocationPermission()) requestLocationPermissionIfNeeded();
                    else requestNotificationPermissionIfNeeded();
                } catch (Throwable ignored) {}
            }
        }, 600);

        if (webView != null) {
            try {
                if (savedInstanceState != null) webView.restoreState(savedInstanceState);
            } catch (Throwable ignored) {}
            try {
                if (webView.getUrl() == null) webView.loadUrl(LIVE_URL);
            } catch (Throwable ignored) {
                try { webView.loadUrl(APP_URL); } catch (Throwable ignored2) {}
            }
        } else if (splashView != null) {
            splashView.setVisibility(View.GONE);
        }
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        // Phone dark/light toggled: WebView stays alive (uiMode is in
        // configChanges) and prefers-color-scheme updates in the page;
        // just repaint the native chrome to match.
        getWindow().setStatusBarColor(colorBg());
        getWindow().setNavigationBarColor(colorBg());
        if (webView != null) webView.setBackgroundColor(colorBg());
    }

    // ------------------------------------------------------------------ UI

    private LinearLayout buildSplash() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                nightMode()
                        ? new int[]{Color.parseColor("#162033"),
                                Color.parseColor("#0B1220"),
                                Color.parseColor("#1C2A42")}
                        : new int[]{Color.parseColor("#F9F3E8"),
                                Color.parseColor("#F5EEE3"),
                                Color.parseColor("#EFE3CF")}));
        layout.setPadding(dp(36), dp(36), dp(36), dp(36));

        ImageView logo = new ImageView(this);
        try {
            int logoId = getResources().getIdentifier(
                    "ic_launcher_foreground", "drawable", getPackageName());
            if (logoId != 0) logo.setImageResource(logoId);
        } catch (Throwable ignored) {}
        // Black rounded logo tile on the cream splash, like the header mark.
        GradientDrawable tile = new GradientDrawable();
        tile.setColor(Color.parseColor("#101214"));
        tile.setCornerRadius(dp(34));
        logo.setBackground(tile);
        logo.setPadding(dp(16), dp(16), dp(16), dp(16));
        logo.setContentDescription("Rapid Dine logo");
        layout.addView(logo, new LinearLayout.LayoutParams(dp(150), dp(150)));
        layout.addView(spacer(dp(8)));

        TextView title = text("Rapid Dine", 42, colorText(), true);
        layout.addView(title);
        layout.addView(spacer(dp(6)));

        TextView tagline = text("Book your table token.\nNo standing in line.", 18,
                Color.parseColor(nightMode() ? "#7CF0BE" : "#126E4C"), true);
        layout.addView(tagline);
        layout.addView(spacer(dp(4)));

        TextView credit = text("Token Booking · v5.12.0", 13, colorMuted(), false);
        credit.setLetterSpacing(0.15f);
        layout.addView(credit);
        layout.addView(spacer(dp(28)));

        ProgressBar progress = new ProgressBar(this);
        try {
            if (progress.getIndeterminateDrawable() != null)
                progress.getIndeterminateDrawable().setTint(COLOR_YELLOW);
        } catch (Throwable ignored) {}
        layout.addView(progress, new LinearLayout.LayoutParams(dp(44), dp(44)));
        return layout;
    }

    private TextView text(String s, float sizeSp, int color, boolean bold) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextColor(color);
        v.setTextSize(sizeSp);
        v.setGravity(Gravity.CENTER);
        v.setLineSpacing(0, 1.25f);
        if (bold) v.setTypeface(Typeface.DEFAULT_BOLD);
        return v;
    }

    private View spacer(int h) {
        View v = new View(this);
        v.setLayoutParams(new LinearLayout.LayoutParams(1, h));
        return v;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    // -------------------------------------------------------------- WebView

    private WebView buildWebView() {
        WebView view = new WebView(this);
        view.setBackgroundColor(colorBg());

        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);       // queue + session persistence
        settings.setDatabaseEnabled(true);
        settings.setGeolocationEnabled(true);      // real GPS for the near-hotel gate
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(false); // splash video autoplay
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(true);         // bundled asset app
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }
        settings.setUserAgentString(settings.getUserAgentString() + " RapidDineAndroid/5.12.0");

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(view, false);

        view.addJavascriptInterface(new AlertBridge(), "TokenTableAndroid");
        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(
                    String origin, GeolocationPermissions.Callback callback) {
                // Only our own app (live server or bundled asset) may use
                // location, and only with the Android location permission.
                if (origin == null || !(origin.startsWith("file:")
                        || origin.startsWith("https://tokentable-waitless.onrender.com"))) {
                    callback.invoke(origin, false, false);
                    return;
                }
                if (hasLocationPermission()) {
                    callback.invoke(origin, true, false);
                } else {
                    pendingGeoOrigin = origin;
                    pendingGeoCallback = callback;
                    requestLocationPermissionIfNeeded();
                }
            }
        });

        view.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView v,
                    android.webkit.WebResourceRequest request,
                    android.webkit.WebResourceError error) {
                // Live server unreachable (offline / asleep): fall back to
                // the bundled app, which retries live sync in-page.
                if (request != null && request.isForMainFrame()
                        && !liveLoadFailed
                        && request.getUrl() != null
                        && request.getUrl().toString().startsWith(LIVE_URL)) {
                    liveLoadFailed = true;
                    v.loadUrl(APP_URL);
                }
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                try { CookieManager.getInstance().flush(); } catch (Throwable ignored) {}
                if (!firstLoadDone) {
                    firstLoadDone = true;
                    if (splashView != null) splashView.setVisibility(View.GONE);
                    try { v.evaluateJavascript(
                        "window.__rdSplashPlay&&window.__rdSplashPlay()", null);
                    } catch (Throwable ignored) {}
                }
            }

            @Override
            public boolean onRenderProcessGone(WebView v,
                    android.webkit.RenderProcessGoneDetail detail) {
                // Renderer died (OOM / WebView update): Android closes the
                // whole app unless we handle this. Rebuild the WebView and
                // reload instead of auto-closing.
                try {
                    if (rootView != null) rootView.removeView(v);
                    try { v.destroy(); } catch (Throwable ignored) {}
                    webView = buildWebView();
                    rootView.addView(webView, 0, new FrameLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT,
                            ViewGroup.LayoutParams.MATCH_PARENT));
                    firstLoadDone = false;
                    liveLoadFailed = false;
                    webView.loadUrl(APP_URL);
                } catch (Throwable ignored) {}
                return true;
            }
        });
        return view;
    }

    // ------------------------------------------------- Token-called alerts

    /** JS bridge: window.TokenTableAndroid.notify(title, message).
        Local notification only (token called / reactivated, with table
        number). Push to a closed app needs the live server. */
    public class AlertBridge {
        @JavascriptInterface
        public void notify(final String title, final String message) {
            runOnUiThread(new Runnable() {
                @Override public void run() { showTokenNotification(title, message); }
            });
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID, "Token called", NotificationManager.IMPORTANCE_HIGH);
            channel.setDescription("Alerts when your token is called, with your table number");
            channel.enableVibration(true);
            NotificationManager nm = (NotificationManager)
                    getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.createNotificationChannel(channel);
        }
    }

    private void requestNotificationPermissionIfNeeded() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                        != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},
                    REQ_NOTIFICATIONS);
        }
    }

    private void showTokenNotification(String title, String message) {
        try {
            Intent intent = new Intent(this, MainActivity.class);
            intent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT
                    | (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                            ? PendingIntent.FLAG_IMMUTABLE : 0);
            PendingIntent pending = PendingIntent.getActivity(this, 0, intent, flags);
            Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? new Notification.Builder(this, CHANNEL_ID)
                    : new Notification.Builder(this);
            Notification notification = builder
                    .setSmallIcon(android.R.drawable.sym_def_app_icon)
                    .setContentTitle(title == null ? "Your table is ready" : title)
                    .setContentText(message == null ? "" : message)
                    .setStyle(new Notification.BigTextStyle()
                            .bigText(message == null ? "" : message))
                    .setContentIntent(pending)
                    .setAutoCancel(true)
                    .setPriority(Notification.PRIORITY_HIGH)
                    .setDefaults(Notification.DEFAULT_SOUND | Notification.DEFAULT_VIBRATE)
                    .build();
            NotificationManager nm = (NotificationManager)
                    getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(7001, notification);
        } catch (Exception ignored) {
            // In-app banner + vibrate in the web layer still alert the user.
        }
    }

    // ------------------------------------------------------------ Location

    private boolean hasLocationPermission() {
        return checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                == PackageManager.PERMISSION_GRANTED
            || checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)
                == PackageManager.PERMISSION_GRANTED;
    }

    private void requestLocationPermissionIfNeeded() {
        if (!hasLocationPermission()) {
            requestPermissions(new String[]{
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION}, REQ_LOCATION);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_LOCATION) {
            try { requestNotificationPermissionIfNeeded(); } catch (Throwable ignored) {}
        }
        if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
            // Denied is fine: the app falls back to its Demo Location simulator.
            pendingGeoCallback.invoke(pendingGeoOrigin, hasLocationPermission(), false);
            pendingGeoOrigin = null;
            pendingGeoCallback = null;
        }
    }

    // ------------------------------------------------- Capture protection

    private void applySecureFlag() {
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE);
    }

    private void registerCaptureCallback() {
        try {
        if (Build.VERSION.SDK_INT >= 34) {
            Activity.ScreenCaptureCallback callback =
                    new Activity.ScreenCaptureCallback() {
                        @Override
                        public void onScreenCaptured() {
                            Toast.makeText(MainActivity.this,
                                    "Screenshot blocked for your safety",
                                    Toast.LENGTH_SHORT).show();
                        }
                    };
            screenCaptureCallback = callback;
            registerScreenCaptureCallback(getMainExecutor(), callback);
        }
        } catch (Throwable ignored) { screenCaptureCallback = null; }
    }

    private void unregisterCaptureCallback() {
        try {
            if (Build.VERSION.SDK_INT >= 34 && screenCaptureCallback != null) {
                unregisterScreenCaptureCallback(
                        (Activity.ScreenCaptureCallback) screenCaptureCallback);
            }
        } catch (Throwable ignored) {}
        screenCaptureCallback = null;
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) applySecureFlag();
    }

    // ------------------------------------------------------------- Lifecycle

    @Override
    public void onBackPressed() {
        // In-app back first: My Tokens/Profile/owner -> previous screen.
        // Only at the root home screen does Android back exit the app.
        if (webView == null) { super.onBackPressed(); return; }
        webView.evaluateJavascript(
                "(window.TTUI && TTUI.handleAndroidBack) ? TTUI.handleAndroidBack() : false",
                new android.webkit.ValueCallback<String>() {
                    @Override public void onReceiveValue(String value) {
                        if (!"true".equals(value)) {
                            if (webView.canGoBack()) webView.goBack();
                            else MainActivity.super.onBackPressed();
                        }
                    }
                });
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        try { if (webView != null) webView.onPause(); } catch (Throwable ignored) {}
        try { CookieManager.getInstance().flush(); } catch (Throwable ignored) {}
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        try { applySecureFlag(); } catch (Throwable ignored) {}
        try { if (webView != null) webView.onResume(); } catch (Throwable ignored) {}
    }

    @Override
    protected void onDestroy() {
        unregisterCaptureCallback();
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
