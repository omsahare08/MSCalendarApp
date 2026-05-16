# MS Calendar App

A React Native Android app that connects to your Microsoft account and lets you view, create, edit, and delete calendar events using the Microsoft Graph API.

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Prerequisites](#prerequisites)
4. [Azure App Registration](#azure-app-registration)
5. [Project Setup](#project-setup)
6. [Configuration](#configuration)
7. [Android Setup](#android-setup)
8. [Running the App](#running-the-app)
9. [Project Structure](#project-structure)
10. [API Endpoints Used](#api-endpoints-used)
11. [Troubleshooting](#troubleshooting)

---

## Features

- Microsoft OAuth 2.0 login via `react-native-app-auth`
- View upcoming calendar events (next 30 days)
- Create new events with calendar grid date picker and clock-face time picker
- Edit existing events with pre-filled form
- Delete events with confirmation
- Pull to refresh on events list
- Persistent login session via AsyncStorage
- Auto token refresh on expiry
- All times displayed in IST (India Standard Time)
- Events sync directly to Outlook calendar

---

## Tech Stack

| Package | Purpose |
|---------|---------|
| React Native 0.73+ | Mobile framework |
| react-native-app-auth | Microsoft OAuth 2.0 authentication |
| @react-native-async-storage/async-storage | Persistent token storage |
| Microsoft Graph API | Calendar read/write operations |

---

## Prerequisites

Make sure the following are installed and configured before starting.

**Node.js** — version 18 or higher
```bash
node --version
```

**Java Development Kit (JDK)** — version 17 required
```bash
java -version
```

**Android Studio** with the following installed via SDK Manager:
- Android SDK Platform 34 or higher
- Android SDK Build-Tools
- NDK (Side by side) — version 26.0.10792818 or higher
- Android Emulator

**React Native CLI**
```bash
npm install -g react-native-cli
```

**Environment variables** — add these to your system PATH:
```
ANDROID_HOME = C:\Android\Sdk          (Windows)
              or $HOME/Android/Sdk      (Mac/Linux)
```

---

## Azure App Registration

This is required before the app can authenticate with Microsoft. Follow these steps exactly.

### Step 1 — Sign in to Azure Portal

Go to https://portal.azure.com and sign in with your Microsoft account.

### Step 2 — Open App Registrations

In the left sidebar search for **App registrations** or navigate to:
`Azure Active Directory → App registrations → New registration`

### Step 3 — Register a New Application

Fill in the form:

- **Name:** MS Calendar App (or any name you prefer)
- **Supported account types:** Select **"Accounts in any organizational directory and personal Microsoft accounts (e.g. Skype, Xbox)"** — this allows both personal Outlook and work accounts
- **Redirect URI:** Select **Public client / native (mobile & desktop)** from the dropdown, then enter:
  ```
  msauth://com.mscalendarapp/callback
  ```

Click **Register**.

### Step 4 — Copy Your Client ID

After registration, you will land on the app overview page. Copy the value labeled **Application (client) ID** — it looks like:
```
xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
```

You will paste this into `authService.js` in the next section.

### Step 5 — Configure API Permissions

In the left sidebar of your app registration, click **API permissions**, then:

1. Click **Add a permission**
2. Select **Microsoft Graph**
3. Select **Delegated permissions**
4. Search for and check each of the following:
   - `Calendars.Read`
   - `Calendars.ReadWrite`
   - `offline_access`
   - `openid`
   - `profile`
   - `email`
5. Click **Add permissions**

After adding, click **Grant admin consent for [your tenant]** if that button is visible. For personal accounts this step is optional — users will be prompted to consent on first login.

### Step 6 — Verify Redirect URI

Go to **Authentication** in the left sidebar. Confirm the redirect URI you entered is listed under **Mobile and desktop applications**:
```
msauth://com.mscalendarapp/callback
```

If it is missing, click **Add a platform → Mobile and desktop applications** and add it.

### Step 7 — No Client Secret Needed

This is a public client (mobile app). Do **not** create a client secret — it is not used and should not be stored in a mobile app.

---

## Project Setup

### Step 1 — Clone or download the project

Place the project folder at a path with no spaces if possible. If you use a path with spaces (like `MS Calendar App`), make sure `ndkVersion` is set correctly in `android/build.gradle` — paths with spaces can cause NDK lookup issues on Windows.

### Step 2 — Install dependencies

Open a terminal in the project root and run:
```bash
npm install
```

### Step 3 — Install required packages

If not already installed:
```bash
npm install react-native-app-auth
npm install @react-native-async-storage/async-storage@1.23.1
```

Use version `1.23.1` of AsyncStorage specifically — newer versions (v2.x) require an additional Gradle repository that is not available by default in bare React Native CLI projects.

---

## Configuration

### Step 1 — Add your Azure Client ID

Open `src/services/authService.js` and replace the placeholder with your actual Client ID from Step 4 of Azure registration:

```javascript
const AUTH_CONFIG = {
  clientId: 'YOUR_AZURE_CLIENT_ID_HERE',  // ← paste here
  ...
};
```

### Step 2 — Verify the redirect URI matches Azure

In the same file, confirm the `redirectUrl` matches what you entered in Azure exactly:
```javascript
redirectUrl: 'msauth://com.mscalendarapp/callback',
```

If your app's package name differs from `com.mscalendarapp`, update both this value and the Azure redirect URI to match.

---

## Android Setup

### Step 1 — Add the redirect URI scheme to Gradle

Open `android/app/build.gradle` and add `manifestPlaceholders` inside `defaultConfig`:

```gradle
android {
    defaultConfig {
        applicationId "com.mscalendarapp"
        minSdkVersion 24
        targetSdkVersion 34
        // Add this line:
        manifestPlaceholders = [appAuthRedirectScheme: "msauth"]
    }
}
```

### Step 2 — Set NDK version

Open `android/build.gradle` (the root one, not app/build.gradle) and confirm the `ndkVersion` inside the `ext` block matches a version you have installed:

```gradle
ext {
    ndkVersion = "27.1.12297006"   // match your installed NDK version
}
```

To check which NDK versions you have installed, run:
```bash
dir "C:\Android\Sdk\ndk"          # Windows
ls ~/Android/Sdk/ndk               # Mac/Linux
```

If the folder exists but `source.properties` is missing inside it, create it:
```powershell
# Windows PowerShell
New-Item -Path "C:\Android\Sdk\ndk\27.1.12297006\source.properties" -ItemType File -Force
Set-Content "C:\Android\Sdk\ndk\27.1.12297006\source.properties" "Pkg.Desc=Android NDK`r`nPkg.Revision=27.1.12297006"
```

### Step 3 — Set minimum SDK version

React Native 0.73+ requires `minSdkVersion` of at least 24. Confirm in `android/app/build.gradle`:
```gradle
minSdkVersion = 24
```

### Step 4 — Start an emulator

Open Android Studio → Device Manager → Start your AVD (Android Virtual Device). Wait until the home screen is fully visible before running the app.

Alternatively, connect a physical Android device with USB debugging enabled.

---

## Running the App

### Start Metro bundler (keep this terminal open)
```bash
npx react-native start
```

### Run on Android (open a new terminal)
```bash
npx react-native run-android
```

### Reset Metro cache if you see stale bundle errors
```bash
npx react-native start --reset-cache
```

### Clean Gradle build if you see build errors
```bash
cd android
gradlew.bat clean     # Windows
./gradlew clean       # Mac/Linux
cd ..
npx react-native run-android
```

---

## Project Structure

```
MSCalendarApp/
├── App.jsx                          # Root component, navigation state, session restore
├── index.js                         # Entry point
├── android/                         # Android native project
│   ├── app/
│   │   └── build.gradle             # App-level Gradle config (minSdk, manifestPlaceholders)
│   └── build.gradle                 # Root Gradle config (ndkVersion, repositories)
└── src/
    ├── screens/
    │   ├── LoginScreen.js           # Microsoft sign-in screen
    │   ├── EventsScreen.js          # Events list with pull to refresh
    │   ├── EventDetailScreen.js     # Event detail with edit and delete
    │   ├── CreateEventScreen.js     # New event form with calendar + clock pickers
    │   └── EditEventScreen.js       # Edit event form, pre-filled from existing event
    ├── components/
    │   ├── EventCard.js             # Compact event card with weekday color coding
    │   └── LoadingSpinner.js        # Centered loading indicator
    ├── services/
    │   ├── authService.js           # OAuth login, token refresh, persistent storage
    │   └── graphService.js          # Microsoft Graph API calls (fetch, create, update, delete)
    └── theme/
        └── theme.js                 # Colors, spacing, radius, shadow tokens
```

---

## API Endpoints Used

| Operation | Method | Endpoint |
|-----------|--------|----------|
| Get access token | POST | `https://login.microsoftonline.com/common/oauth2/v2.0/token` |
| Refresh token | POST | `https://login.microsoftonline.com/common/oauth2/v2.0/token` |
| Fetch events | GET | `https://graph.microsoft.com/v1.0/me/calendar/events` |
| Create event | POST | `https://graph.microsoft.com/v1.0/me/calendar/events` |
| Update event | PATCH | `https://graph.microsoft.com/v1.0/me/calendar/events/{event-id}` |
| Delete event | DELETE | `https://graph.microsoft.com/v1.0/me/calendar/events/{event-id}` |

All calendar endpoints target `/me/calendar/events` (the user's primary default calendar) rather than `/me/events` to ensure consistent behavior with personal Microsoft accounts.

**Scopes required:**
```
openid  profile  email  offline_access  Calendars.Read  Calendars.ReadWrite
```

---

## Troubleshooting

### "NDK did not have a source.properties file"

The NDK folder exists but is incomplete. Fix by creating the missing file manually — see [Android Setup Step 2](#step-2----set-ndk-version) above.

### "minSdkVersion 22 but library was built for 24"

Change `minSdkVersion` to `24` in `android/app/build.gradle`.

### "Unable to resolve module @react-native-async-storage/async-storage"

Run:
```bash
npm install @react-native-async-storage/async-storage@1.23.1
```

Then rebuild:
```bash
npx react-native run-android
```

### "Sign in failed: undefined is not a function"

The `onLoginSuccess` prop is not wired correctly. Confirm `App.jsx` passes `onLoginSuccess` (not `onSignIn`) to `LoginScreen` and that your `LoginScreen.js` calls `onLoginSuccess(result)` after `authorize()` succeeds.

### Events show wrong time (e.g. 5:30 hours behind)

Your device is returning a timezone string that isn't being recognized. The app is hardcoded to use `India Standard Time (IST)` for all display and event creation. If you see wrong times, confirm you are using the latest `graphService.js` and `EventCard.js` — both should have `const IST = 'Asia/Kolkata'` and no dynamic timezone detection.

### Events created in app not appearing in Outlook

1. Sign out of the app and sign back in to force a fresh consent with all scopes
2. Check all calendars in Outlook — not just the default view. The event may be in "Other calendars"
3. Check Outlook Web (outlook.com) rather than the mobile app — it syncs faster
4. Confirm `buildEventPayload` in `graphService.js` sends `timeZone: 'India Standard Time'` (not `'UTC'`)

### "org.asyncstorage.shared_storage not found" build error

You have AsyncStorage v2.x installed. Downgrade:
```bash
npm uninstall @react-native-async-storage/async-storage
npm install @react-native-async-storage/async-storage@1.23.1
npx react-native run-android
```

### Build fails with Gradle syntax error

Check `android/build.gradle` for mismatched braces. The correct structure is:
```gradle
buildscript {
    ext { ... }
    repositories { ... }
    dependencies { ... }
}
apply plugin: "com.facebook.react.rootproject"
```

All three blocks — `ext`, `repositories`, and `dependencies` — must be inside `buildscript { }`.

### App crashes on launch with "Property 'await' doesn't exist"

Stale Metro bundle. Run:
```bash
cd android && gradlew.bat clean && cd ..
npx react-native start --reset-cache
```

Then in a new terminal:
```bash
npx react-native run-android
```

---

## Notes

- This app is hardcoded for **Indian Standard Time (IST, UTC+5:30)**. If you are in a different timezone, update `const IST = 'Asia/Kolkata'` in `EventCard.js`, `EventDetailScreen.js`, and `EditEventScreen.js`, and update `FIXED_WINDOWS_TIMEZONE` in `graphService.js` to match your Windows timezone name.
- The app uses `react-native-app-auth` which handles the full OAuth 2.0 PKCE flow. No client secret is needed or used.
- Token refresh happens automatically before every API call if the token is within 60 seconds of expiry.
- All event data is stored in your Microsoft account's primary Outlook calendar and is accessible from any Outlook client (web, mobile, desktop).