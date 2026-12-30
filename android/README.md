# Android project

This is an unsigned Android Studio project. The build uses the sibling frontend folder, so keep the extracted directory structure. The app loads the game from bundled assets in a WebView, stores progress locally and requests no network permission. There is no database setup.

## Build for a test phone

1. Use an Android development machine with JDK 17, Android SDK 36 and Gradle 8.11.1. Open the android folder in Android Studio. Select a local Gradle installation. A Gradle wrapper is not included. Allow dependency downloads during the first sync.
2. Set the final application ID before publishing. The current ID `in.bharat.heavenhostel` is provisional. Leave the namespace and Java package together.
3. Build and run the debug app on a phone. From this directory the command is `gradle :app:assembleDebug`. The expected output is `app/build/outputs/apk/debug/app-debug.apk`.
4. Before distribution, test the app and choose the permanent signing key. Android Studio can generate a signed app bundle using the app module. Do not commit signing keys or passwords.

## Device checklist

- Launch in airplane mode. Check the title screen, landscape touch controls, sound after tapping Play and the first 3D frame.
- Check system Back pauses gameplay. Return from the home screen, unlock the phone and resume. Test with a paper open. Reopen it and check Keep and Close.
- Collect the keys and both puzzle tools manually. Play the route in [the walkthrough](../docs/release-v74.md). Hide during a chase, retry after death and listen to the chain from the cupboard.
- Close and reopen the app with VIKRAAL’s letter. Finish the escape and start a second case. Check the sky, the gate lock and the starting checkpoint.
- On at least one lower-powered and one faster device, record the model, Android version, WebView version, quality, startup duration, sustained frame rate and memory after 15 minutes. Check for heat, crashes and audio drift.

## Verification scope

The Java source was syntax-checked. The manifest and staged web resources were checked separately. Chromium exercised the web payload and the pause event. No Android SDK build, APK installation, device profiling or signing was performed.
