# Heaven Hostel v95 for Android

The ZIP includes an Android Studio project. It bundles the game from the neighbouring frontend folder. Play works offline. Requesting new hints uses the native Google Mobile Ads SDK and needs a connection. The web version has no ad SDK. This package contains source code and no APK.

## Try it without an AdMob account

1. Extract the whole ZIP. Open the **android** folder in Android Studio. Install Android SDK 36 and use JDK 17 for Gradle. Allow the first sync to download dependencies. The included Gradle wrapper uses version 8.11.1.
2. Connect an Android phone with USB debugging enabled and choose **Run** for the debug app. Alternatively, open PowerShell in the android folder and run `.\gradlew.bat :app:assembleDebug` for a debug APK under `app/build/outputs/apk/debug/app-debug.apk`.
3. Start a new game online. Tap the brain and select **No thanks**. Check that play resumes immediately. Open the brain again and choose **Watch ad for 1 hint**. Verify the Google test ad label. Finish it, close it and check that exactly one hint appears.
4. Open the same clue again. Rereading should cost nothing. Try another hint, close the ad before earning the reward and check that the count stays the same. Test airplane mode and Android Back while loading. Pick up another relevant paper and check that the advice changes. Verify the third hint never states a room number or an exact answer.
5. Use debug builds during development. Test traffic earns no money. An empty ad response or early close should let you return to the same game. Ads never start automatically.

## Later, when you have an account

1. Confirm the permanent Android application ID before publishing. The provisional ID is `in.bharat.heavenhostel`. Leave the Java namespace intact. Add the matching Android app in AdMob. Create a **Rewarded** unit with a reward of **1 hint**. Use standard Google rewarded ads. The client expects Google's reward callback before dismissal. Retest callback ordering if you add mediation.
2. Configure applicable privacy messages in AdMob. Review the audience, consent requirements, privacy policy, ads declaration and Play Data safety answers for the final build, including SDK data collection and merged permissions. Live mode checks Google UMP before initializing ads. Players can revisit **Settings → Privacy → Ad privacy options**. The sample build uses the Google demo placement and has no publisher privacy form.
3. In your own Gradle user properties file on Windows at `%USERPROFILE%\.gradle\gradle.properties`, set both lines below. Replace the example text entirely with the values from AdMob. The app ID includes a tilde and the rewarded unit ID includes a slash. Never enter a password or signing key here.

```properties
HH_ADMOB_APP_ID=your_Android_app_ID
HH_HINT_UNIT_ID=your_rewarded_ad_unit_ID
```

4. Sync Gradle. Debug stays on Google's sample IDs. Release uses your IDs when both are provided. With both settings absent, release also uses demo IDs. The build rejects incomplete pairs. The checks validate format and matching publisher prefixes only. They cannot verify an AdMob account.
5. Before distribution, use registered test devices for any production-ID checks. Verify consent, reward, skip, failure, resume and privacy options on a real device. Never click live ads to test them. Confirm your app's eligibility and ad serving status in AdMob. Generate a signed app bundle in Android Studio and protect the signing key.

[Google Android setup](https://developers.google.com/admob/android/quick-start) · [Rewarded ads](https://developers.google.com/admob/android/rewarded) · [Privacy](https://developers.google.com/admob/android/privacy) · [Rewarded ad policies](https://support.google.com/admob/answer/7313578)

## Device checklist

- Launch in airplane mode. Check the title screen, landscape touch controls, sound after tapping Play and the first 3D frame.
- Check system Back pauses gameplay. Return from the home screen, unlock the phone and resume. Test with a paper open. Reopen it and check Keep and Close.
- Collect the keys and both puzzle tools manually. Play the route in [the walkthrough](../docs/release-v74.md). Hide during a chase, retry after death and listen to the chain from the cupboard.
- Close and reopen the app with VIKRAAL’s letter. Finish the escape and start a second case. Check the sky, the gate lock and the starting checkpoint.
- On at least one lower-powered and one faster device, record the model, Android version, WebView version, quality, startup duration, sustained frame rate and memory after 15 minutes. Check for heat, crashes and audio drift.

## Verification scope

The Java sources compiled separately against Android API classes, AndroidX WebKit and the Google Ads and UMP libraries with a test BuildConfig. The Gradle script and publisher ID validation were checked separately. Chromium ran the game and simulated the reward callbacks. The Android Gradle plugin could not be resolved in the build environment. No APK, live ad, consent form or physical device test is claimed.
