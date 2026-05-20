# TEYZIX CORE — Mobile Attendance & Daily Report App

**Task ID:** MAD-2 | **Domain:** Mobile App Development | **Difficulty:** Beginner  
**Framework:** React Native (Expo) | **Backend:** Firebase | **Deployment:** Expo APK

---

## 📱 App Features

| Feature | Status |
|---|---|
| Login with company credentials (Firebase Auth) | ✅ |
| Geo-tagged Check-in / Check-out | ✅ |
| Daily report submission with photos | ✅ |
| Attendance & report history view | ✅ |
| Offline support with auto-sync | ✅ |
| APK build via EAS | ✅ |

---

## 🗂 Project Structure

```
TeyzixAttendance/
├── App.js                          # Entry point
├── app.json                        # Expo config
├── eas.json                        # EAS build profiles
├── babel.config.js
├── package.json
├── firebase.json                   # Firebase deploy config
├── firestore.rules                 # Firestore security rules
├── firestore.indexes.json          # Composite indexes
├── storage.rules                   # Storage security rules
└── src/
    ├── context/
    │   └── AuthContext.js          # Global auth state
    ├── hooks/
    │   └── useNetworkStatus.js     # Online/offline detection + auto-sync
    ├── navigation/
    │   └── AppNavigator.js         # Stack navigation
    ├── screens/
    │   ├── LoginScreen.js          # Company login
    │   ├── HomeScreen.js           # Dashboard + Check-in/out
    │   ├── ReportScreen.js         # Daily report form + photos
    │   ├── HistoryScreen.js        # Attendance & report history
    │   └── ProfileScreen.js        # User info + manual sync + logout
    ├── services/
    │   ├── firebase.js             # Firebase initialization
    │   ├── authService.js          # Auth logic
    │   ├── attendanceService.js    # Check-in/out + offline queue
    │   └── reportService.js        # Report submit + photo upload
    └── utils/
        └── theme.js                # Colors, typography, spacing
```

---

## 🔧 Setup Instructions

### Step 1 — Prerequisites

Install the following if not already installed:

```bash
# Node.js (v18+) — https://nodejs.org
node --version

# Expo CLI
npm install -g expo-cli

# EAS CLI (for APK builds)
npm install -g eas-cli
```

### Step 2 — Install Dependencies

```bash
cd TeyzixAttendance
npm install
```

### Step 3 — Firebase Setup

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com)
2. Create a new project (e.g. `teyzix-attendance`)
3. Enable **Authentication → Email/Password**
4. Enable **Firestore Database** (start in production mode)
5. Enable **Storage**
6. Go to **Project Settings → General → Your apps → Web app**
7. Copy the Firebase config object
8. Open `src/services/firebase.js` and replace the placeholder values:

```js
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",              // ← replace
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
};
```

### Step 4 — Deploy Firestore Rules & Indexes

```bash
# Install Firebase CLI if not installed
npm install -g firebase-tools

# Login
firebase login

# Select your project
firebase use YOUR_PROJECT_ID

# Deploy rules and indexes
firebase deploy --only firestore,storage
```

### Step 5 — Create Test User

In Firebase Console → Authentication → Users → Add user:
- Email: `staff@teyzixcore.com`
- Password: `Test@1234`

---

## ▶️ Run the App

```bash
# Start Expo dev server
npx expo start

# Scan the QR code with Expo Go app (Android/iOS)
# OR press 'a' for Android emulator, 'i' for iOS simulator
```

---

## 📦 Build APK

```bash
# Login to Expo account (create one at expo.dev if needed)
eas login

# Configure the project (first time only)
eas build:configure

# Build APK (Android)
eas build -p android --profile preview
```

The APK download link will appear in your terminal and at [https://expo.dev](https://expo.dev) after the build completes (usually 5–15 minutes).

---

## 🔌 Offline Support

The app handles offline scenarios automatically:

- **Check-in / Check-out** — saved to AsyncStorage and queued for sync
- **Reports** — saved locally with photos stored in device filesystem
- **Auto-sync** — every 15 seconds, the app checks connectivity and syncs pending items
- **Manual sync** — available from the Profile screen
- Pending items count is shown in the Home screen and Profile screen

---

## 🛡 Security

- Firebase Auth handles all authentication
- Firestore rules ensure users can only access their own records
- Storage rules restrict photo access to the owning user
- No credentials are stored in plain text

---

## 📊 Firebase Collections

| Collection | Fields |
|---|---|
| `users` | uid, email, displayName, role, createdAt, lastLogin |
| `attendance` | uid, date, checkIn{time, lat, lng, address}, checkOut{...}, status, duration, synced |
| `reports` | uid, date, title, description, tasksCompleted, challenges, planForTomorrow, photoUrls[], location, submittedAt, synced |

---

## 📋 Submission Info

- **Submitted by:** Talha Aman
- **Task ID:** MAD-2
- **Deadline:** 20th May 2026
- **Framework:** React Native (Expo ~50)
- **Backend:** Firebase (Auth + Firestore + Storage)
- **Deployment:** Expo EAS APK build

---

## 📞 Contact

For any issues with setup or deployment, refer to:
- [Expo Docs](https://docs.expo.dev)
- [Firebase Docs](https://firebase.google.com/docs)
- [EAS Build Docs](https://docs.expo.dev/build/introduction/)
