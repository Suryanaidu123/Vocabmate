# VocabMate — Android APK Build & Installation Guide

## 1. Installable Debug APK
- **Path**: `android/app/build/outputs/apk/debug/app-debug.apk`
- **App ID**: `app.vocabmate.learning`
- **App Name**: `VocabMate`
- **Capacitor Plugins**: `@capacitor/app`, `@capacitor/keyboard`, `@capacitor/local-notifications`, `@capacitor/network`, `@capacitor/splash-screen`, `@capacitor/status-bar`.
- **Android Permissions Configured**: `INTERNET`, `ACCESS_NETWORK_STATE`, `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `POST_NOTIFICATIONS` (Android 13+), `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `VIBRATE`, `WAKE_LOCK`.

### Install on Your Android Phone
1. Copy `android/app/build/outputs/apk/debug/app-debug.apk` to your phone (USB, Google Drive, or WhatsApp) and tap to install (allow "Install unknown apps" for your file manager).
2. Or install via USB debugging:
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r android\app\build\outputs\apk\debug\app-debug.apk
   ```

## 2. Rebuild After Any Website Edit
```powershell
npm run build
npx cap sync android
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android
.\gradlew.bat assembleDebug
```

## 3. Generate a Signed Release APK (Google Play / Distribution)
1. Generate a private upload keystore (keep it OUTSIDE the repo — NEVER commit `.jks` or `.keystore` files):
   ```powershell
   keytool -genkey -v -keystore vocabmate-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias vocabmate
   ```
2. Open `android/` in **Android Studio** → **Build → Generate Signed Bundle / APK → APK** → select `vocabmate-release.jks` → choose **release** → click **Create**.
3. The signed APK is generated under `android/app/release/app-release.apk`.

## 4. Shared Backend & Notifications
- **Same Supabase Project**: Both the website and Android APK read/write the exact same `rykidpqnylcwmzkvdvmc.supabase.co` database and user accounts.
- **Migration `005`**: Run `supabase/migrations/005_reminders_and_sync.sql` in your Supabase SQL Editor to persist Daily 5 Words & custom reminder times/days across Web and Android.
- **Daily 5 Words & Custom Reminders**: Open **Settings → Daily Notifications & Reminders** on Android to grant notification permissions, pick AM/PM time & repeat days, replace old schedules automatically (preventing duplicates), and test instantly with **Send Test Notification**.
- **Tapping a notification** deep-links straight into `/daily-words`, `/roadmap`, or `/speak`.
- **Important note on live AI inside the standalone APK**: The Vite `/api/ai` proxy works while connected to your local dev server. For live Gemini/OpenRouter replies inside a standalone APK anywhere in the world, deploy `supabase/functions/ai-language` with `GEMINI_API_KEY` / `OPENROUTER_API_KEY` secrets (or host `/api/ai` on Vercel).

