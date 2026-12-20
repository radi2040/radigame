# Android Build Guide — Renaissance: Black Veil

This project is pre-configured with **Capacitor 8** (`com.blackveil.noir`).  
No pre-built APK/AAB is included because the build environment does not have Java JDK, Gradle, or the Android SDK installed.

## Prerequisites

- **Node.js 22+** (verified on Node `v22.24.0`)
- **Java JDK 17 or 21** (`JAVA_HOME` configured)
- **Android Studio** (or Android command-line tools with SDK Platform 35+ and `ANDROID_HOME` configured)

## 1. Sync Web Assets to Android

From the project root:

```bash
npm install
npm run build
npx cap sync android
```

## 2. Optional: Replace Default Launcher Icons

The files in `android/app/src/main/res/mipmap-*` are currently Capacitor defaults. Generate brand icons from `public/pwa-512x512.png` using either:

- **Android Studio:** Right-click `app/res` → **New → Image Asset** and select `public/pwa-512x512.png`, or
- **CLI:**
  ```bash
  npx @capacitor/assets generate --android
  ```

## 3. Build a Debug APK

```bash
cd android
./gradlew assembleDebug
```

Output path:
```
android/app/build/outputs/apk/debug/app-debug.apk
```

Or open the project in Android Studio:

```bash
npx cap open android
```

Then select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## 4. Build a Signed Release APK

1. Generate an upload keystore (keep it secret and backed up):
   ```bash
   keytool -genkey -v -keystore black-veil-release.keystore -alias blackveil -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Configure signing in **Android Studio → Build → Generate Signed Bundle / APK**, or add a `signingConfigs.release` block in `android/app/build.gradle` reading credentials from `local.properties` / environment variables (never commit passwords).
3. Run:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```

Output path:
```
android/app/build/outputs/apk/release/app-release.apk
```

## 5. Build an Android App Bundle (AAB for Google Play)

```bash
cd android
./gradlew bundleRelease
```

Output path:
```
android/app/build/outputs/bundle/release/app-release.aab
```

## PWA vs Native Android

- Clicking **Install App** in a supported mobile/desktop browser installs the **offline Progressive Web App (PWA)**. It does **not** download an APK file.
- Use the Capacitor commands above to compile native Android APK/AAB binaries.
