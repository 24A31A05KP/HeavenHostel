package in.bharat.heavenhostel;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.util.Collections;
import java.io.ByteArrayInputStream;

public final class HostelActivity extends Activity {
    private WebView game;
    private HintAds ads;
    private static final String START =
        "https://appassets.androidplatform.net/index.html?touch=1&local=1&native=1";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        game = new WebView(this);
        game.setBackgroundColor(0xff050505);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        WebViewAssetLoader local = new WebViewAssetLoader.Builder()
            .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
            .build();
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                WebResourceResponse asset = local.shouldInterceptRequest(req.getUrl());
                if (asset != null && req.getUrl().getPath().endsWith(".js"))
                    asset.setMimeType("application/javascript");
                if (asset == null) return new WebResourceResponse("text/plain", "UTF-8", 403,
                    "Blocked", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
                return asset;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return !START.equals(req.getUrl().toString());
            }
        });
        ads = new HintAds(this);
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(game, "HostelAds",
                Collections.singleton("https://appassets.androidplatform.net"),
                (view, message, origin, main, reply) -> {
                    if (main && START.equals(view.getUrl())) ads.receive(message.getData(), reply);
                });
        }
        setContentView(game);
        game.loadUrl(START);
    }
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
    }
    @Override protected void onPause() {
        game.evaluateJavascript("window.dispatchEvent(new Event('hh-device-pause'))", null);
        ads.resumed = false;
        game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        game.onResume();
        ads.resumed = true;
    }
    @Override public void onBackPressed() {
        game.evaluateJavascript("if(window.__game?.state.mode==='hint'){" +
            "window.dispatchEvent(new Event('hh-hint-close'));true}else if(window.__game?.state.mode==='playing'){" +
            "window.dispatchEvent(new Event('hh-device-pause'));true}else{false}",
            result -> { if (!"true".equals(result)) moveTaskToBack(true); });
    }
    @Override protected void onDestroy() {
        ads.destroy();
        game.destroy();
        super.onDestroy();
    }
}
