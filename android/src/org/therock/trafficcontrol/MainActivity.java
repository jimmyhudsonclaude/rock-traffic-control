package org.therock.trafficcontrol;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * Shows one Rock Traffic Control screen full screen and keeps it there.
 * First launch asks which TV this stick is on. Press the Menu button (three lines) to change it.
 */
public class MainActivity extends Activity {
    private static final String PREFS = "rtc";
    private static final long RETRY_MS = 30_000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private WebView web;
    private String screen;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_FULLSCREEN);
        screen = prefs().getString("screen", null);
        if (screen == null) showChooser(); else showTv();
    }

    private SharedPreferences prefs() { return getSharedPreferences(PREFS, MODE_PRIVATE); }

    private void hideSystemBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    // ---------- "Which TV is this?" ----------
    private void showChooser() {
        destroyWeb();
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);
        box.setBackgroundColor(Color.rgb(10, 16, 32));

        TextView title = new TextView(this);
        title.setText("Which TV is this?");
        title.setTextColor(Color.WHITE);
        title.setTextSize(34);
        title.setGravity(Gravity.CENTER);
        box.addView(title);

        Button one = choice("TV 1  ·  This week and next", "1");
        Button two = choice("TV 2  ·  Coming up", "2");
        box.addView(one);
        box.addView(two);

        TextView hint = new TextView(this);
        hint.setText("Use the arrows and the center button. Press the Menu button anytime to change this.");
        hint.setTextColor(Color.rgb(141, 155, 187));
        hint.setTextSize(16);
        hint.setGravity(Gravity.CENTER);
        hint.setPadding(0, 40, 0, 0);
        box.addView(hint);

        setContentView(box);
        hideSystemBars();
        one.requestFocus();
    }

    private Button choice(String label, final String value) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(24);
        b.setAllCaps(false);
        b.setFocusable(true);
        b.setOnClickListener(v -> {
            prefs().edit().putString("screen", value).apply();
            screen = value;
            showTv();
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(900, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = 30;
        b.setLayoutParams(lp);
        return b;
    }

    // ---------- the calendar ----------
    private void showTv() {
        destroyWeb();
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 16, 32));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onReceivedError(WebView view, WebResourceRequest req, WebResourceError err) {
                if (req.isForMainFrame()) retryLater();
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // The page crashed: start over with a fresh view.
                handler.post(MainActivity.this::showTv);
                return true;
            }
        });
        setContentView(web);
        hideSystemBars();
        web.loadUrl("2".equals(screen) ? Config.TV2_URL : Config.TV1_URL);
    }

    private void retryLater() {
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(() -> { if (web != null) web.reload(); }, RETRY_MS);
    }

    private void destroyWeb() {
        handler.removeCallbacksAndMessages(null);
        if (web != null) { web.destroy(); web = null; }
    }

    // ---------- remote buttons ----------
    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if (keyCode == KeyEvent.KEYCODE_MENU) {
            prefs().edit().remove("screen").apply();
            screen = null;
            showChooser();
            return true;
        }
        // Back does nothing on the calendar, so it can't be closed by accident.
        if (keyCode == KeyEvent.KEYCODE_BACK && web != null) return true;
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemBars();
    }

    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onDestroy() { destroyWeb(); super.onDestroy(); }
}
