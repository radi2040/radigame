# Renaissance: Black Veil

## Run locally

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev
```

## Build an Android APK

Requires Node.js 22 or newer, Java 17 or 21, and Android SDK Platform 36.

```bash
npm ci
npm run lint
npm run test:game
npm run android:apk
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.
The release AAB is written to `android/app/build/outputs/bundle/release/app-release.aab`.
For detailed release-signing and Android setup instructions, see
[ANDROID_BUILD.md](ANDROID_BUILD.md).

Alternatively, run the **Renaissance Android APK Builder** workflow from the
GitHub Actions tab and download the `Renaissance-Black-Veil-APK` artifact.
