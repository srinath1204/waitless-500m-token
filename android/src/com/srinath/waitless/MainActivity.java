package com.srinath.waitless;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * TokenTable by WaitLess v4.0.0 — 500m Smart Queue.
 *
 * WebView wrapper bundling index.html as an asset: opens instantly and works
 * fully offline (queue state persists in DOM storage on this device).
 * Customer + Hotel Owner logins, the 500 m live-crowd gate, 5-minute hold
 * and reschedule rules all live in the bundled web app. This shell provides
 * branding/splash, back-stack handling, and the Android location permission
 * + WebView geolocation grant so real GPS can drive the 500 m unlock; the
 * in-app Demo Location simulator works with no permission at all.
 * No secrets are embedded here.
 */
public class MainActivity extends Activity {

    private static final String APP_URL = "file:///android_asset/index.html";
    private static final int REQ_LOCATION = 2001;

    private static final int COLOR_BG = Color.parseColor("#053F31");
    private static final int COLOR_GOLD = Color.parseColor("#D9A441");
    private static final int COLOR_CREAM = Color.parseColor("#F7F1DF");
    private static final int COLOR_MUTED = Color.parseColor("#B9CFC4");

    private WebView webView;
    private LinearLayout splashView;
    private boolean firstLoadDone = false;
    // Pending WebView geolocation prompt waiting on the runtime permission.
    private String pendingGeoOrigin;
    private GeolocationPermissions.Callback pendingGeoCallback;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(COLOR_BG);
        getWindow().setNavigationBarColor(COLOR_BG);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(COLOR_BG);

        webView = buildWebView();
        root.addView(webView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        splashView = buildSplash();
        root.addView(splashView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));

        setContentView(root);
        requestLocationPermissionIfNeeded();

        if (savedInstanceState != null) webView.restoreState(savedInstanceState);
        if (webView.getUrl() == null) webView.loadUrl(APP_URL);
    }

    // ------------------------------------------------------------------ UI

    private LinearLayout buildSplash() {
        LinearLayout layout = new LinearLayout(this);
        layout.setOrientation(LinearLayout.VERTICAL);
        layout.setGravity(Gravity.CENTER);
        layout.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{Color.parseColor("#065F46"), Color.parseColor("#0B766E"),
                        Color.parseColor("#0D9488")}));
        layout.setPadding(dp(36), dp(36), dp(36), dp(36));

        ImageView logo = new ImageView(this);
        int logoId = getResources().getIdentifier(
                "ic_launcher_foreground", "drawable", getPackageName());
        if (logoId != 0) logo.setImageResource(logoId);
        logo.setContentDescription("TokenTable logo");
        layout.addView(logo, new LinearLayout.LayoutParams(dp(150), dp(150)));
        layout.addView(spacer(dp(8)));

        TextView title = text("TokenTable", 42, COLOR_CREAM, true);
        layout.addView(title);
        layout.addView(spacer(dp(6)));

        TextView tagline = text("Book from anywhere.\nLive crowd unlocks within 500 m.", 18,
                Color.parseColor("#F2C96B"), true);
        layout.addView(tagline);
        layout.addView(spacer(dp(4)));

        TextView credit = text("by WaitLess · v4.0.0", 13, COLOR_MUTED, false);
        credit.setLetterSpacing(0.15f);
        layout.addView(credit);
        layout.addView(spacer(dp(28)));

        ProgressBar progress = new ProgressBar(this);
        progress.getIndeterminateDrawable().setTint(COLOR_GOLD);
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
        if (bold) v.setTypeface(Typeface.create("serif", Typeface.BOLD));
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
        view.setBackgroundColor(COLOR_BG);

        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);       // queue + session persistence
        settings.setDatabaseEnabled(true);
        settings.setGeolocationEnabled(true);      // real GPS for the 500 m gate
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(true);         // bundled asset app
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            settings.setSafeBrowsingEnabled(true);
        }
        settings.setUserAgentString(settings.getUserAgentString() + " TokenTableAndroid/4.0.0");

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(view, false);

        view.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(
                    String origin, GeolocationPermissions.Callback callback) {
                // Only our bundled asset app may use location, and only when
                // the user has granted the Android location permission.
                if (origin == null || !origin.startsWith("file:")) {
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
            public void onPageFinished(WebView v, String url) {
                CookieManager.getInstance().flush();
                if (!firstLoadDone) {
                    firstLoadDone = true;
                    splashView.setVisibility(View.GONE);
                }
            }
        });
        return view;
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
        if (requestCode == REQ_LOCATION && pendingGeoCallback != null) {
            // Denied is fine: the app falls back to its Demo Location simulator.
            pendingGeoCallback.invoke(pendingGeoOrigin, hasLocationPermission(), false);
            pendingGeoOrigin = null;
            pendingGeoCallback = null;
        }
    }

    // ------------------------------------------------------------- Lifecycle

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override
    protected void onPause() {
        if (webView != null) webView.onPause();
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) webView.onResume();
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            ViewGroup parent = (ViewGroup) webView.getParent();
            if (parent != null) parent.removeView(webView);
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }
}
