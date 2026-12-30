package in.bharat.heavenhostel;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import androidx.webkit.JavaScriptReplyProxy;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

// One opt-in per request. The game never passes inventory or puzzle data to Google.
final class HintAds {
    private final Activity host;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Request active;
    boolean resumed;
    private boolean destroyed, initialized;

    HintAds(Activity host) { this.host = host; }

    void receive(String text, JavaScriptReplyProxy reply) {
        if (destroyed || text == null || !text.matches("(ad|privacy|cancel):[0-9]{1,12}")) return;
        String[] parts = text.split(":");
        if (parts[0].equals("cancel")) {
            if (active != null && active.id.equals(parts[1]) && !active.presenting) active.end(null);
            return;
        }
        if (active != null || !resumed) { reply.postMessage(parts[1] + ":failed"); return; }
        active = new Request(parts[1], reply, parts[0].equals("privacy"));
        active.start();
    }

    void destroy() {
        destroyed = true;
        if (active != null) active.end(null);
    }

    private final class Request {
        final String id;
        final JavaScriptReplyProxy reply;
        final boolean privacy;
        boolean earned, presenting;
        final Runnable timeout = () -> end("failed");

        Request(String id, JavaScriptReplyProxy reply, boolean privacy) {
            this.id = id;
            this.reply = reply;
            this.privacy = privacy;
        }

        boolean foreground() {
            if (active != this) return false;
            if (!resumed || host.isFinishing() || host.isDestroyed()) {
                end("failed");
                return false;
            }
            return true;
        }

        void end(String result) {
            if (active != this) return;
            main.removeCallbacks(timeout);
            active = null;
            if (result != null && !destroyed) reply.postMessage(id + ":" + result);
        }

        void presenting() {
            presenting = true;
            main.removeCallbacks(timeout);
            reply.postMessage(id + ":showing");
        }

        void start() {
            main.postDelayed(timeout, 40000);
            // Google's demo app has no publisher account or configured consent message.
            // Live variants must complete the UMP eligibility check before any ad request.
            if (BuildConfig.DEMO_ADS) {
                if (privacy) end("optional"); else initialize();
                return;
            }
            ConsentInformation consent = UserMessagingPlatform.getConsentInformation(host);
            consent.requestConsentInfoUpdate(host, new ConsentRequestParameters.Builder().build(), () -> {
                if (!foreground()) return;
                if (privacy) {
                    if (consent.getPrivacyOptionsRequirementStatus() !=
                        ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED) {
                        end("optional");
                        return;
                    }
                    presenting();
                    UserMessagingPlatform.showPrivacyOptionsForm(host,
                        error -> end(error == null ? "closed" : "failed"));
                    return;
                }
                // The player may need longer than an ad-load timeout to read a form.
                main.removeCallbacks(timeout);
                reply.postMessage(id + ":consent");
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(host, error -> {
                    if (!foreground()) return;
                    main.postDelayed(timeout, 40000);
                    if (consent.canRequestAds()) initialize(); else end("failed");
                });
            }, error -> end("failed"));
        }

        void initialize() {
            if (!foreground()) return;
            if (initialized) { load(); return; }
            new Thread(() -> {
                try {
                    MobileAds.initialize(host.getApplicationContext(), status -> main.post(() -> {
                        initialized = true;
                        if (foreground()) load();
                    }));
                } catch (RuntimeException error) { main.post(() -> end("failed")); }
            }, "HintAdsInit").start();
        }

        void load() {
            if (!foreground()) return;
            RewardedAd.load(host, BuildConfig.HINT_AD_UNIT, new AdRequest.Builder().build(),
                new RewardedAdLoadCallback() {
                    @Override public void onAdFailedToLoad(LoadAdError error) { end("failed"); }
                    @Override public void onAdLoaded(RewardedAd ad) {
                        if (!foreground()) return;
                        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                            @Override public void onAdFailedToShowFullScreenContent(AdError error) {
                                end("failed");
                            }
                            @Override public void onAdDismissedFullScreenContent() {
                                end(earned ? "earned" : "skipped");
                            }
                        });
                        presenting();
                        try {
                            ad.show(host, reward -> { if (active == Request.this) earned = true; });
                        } catch (RuntimeException error) { end("failed"); }
                    }
                });
        }
    }
}
