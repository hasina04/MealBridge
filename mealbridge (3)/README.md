# MEALBRIDGE — Connecting Surplus. Nourishing Lives.

MEALBRIDGE is a real-data food redistribution platform connecting surplus food donors (restaurants, hotels, bakeries, caterers, college canteens) with verified NGOs, orphanages, community kitchens, and volunteer delivery partners.

## Architecture & Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons
- **Backend Services:** Firebase Authentication, Cloud Firestore, Firebase Storage, Firebase Cloud Functions (`functions/`)
- **Core Safeguards:**
  - Real user-submitted records only (no fabricated listings, statistics, or testimonials)
  - Role-based access control (`donor`, `ngo`, `volunteer`, `admin`)
  - Protected Administrator authentication via Firebase Auth custom claims (`admin: true`)
  - Server-side Cloud Functions (`functions/src/index.ts`) for atomic donation quantity allocation and dual-OTP verification (`delivery_otps` vault locked from direct client reads/writes)
  - Hardened `firestore.rules` and `storage.rules`

---

## Prerequisites

- Node.js 20+ and npm
- A Firebase project with:
  - **Authentication** enabled (Email/Password sign-in provider)
  - **Cloud Firestore** database created
  - **Firebase Storage** enabled
  - **Cloud Functions** enabled (Blaze plan required by Firebase for Cloud Functions deployment, or use the local Firebase Emulator Suite for free local testing)
- Firebase CLI (`npm install -g firebase-tools`)

---

## 1. Local Installation

```bash
npm install
cd functions && npm install && cd ..
```

---

## 2. Configure Firebase Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase Web App configuration from **Firebase Console → Project Settings → Your Apps → Web App**:

```env
VITE_FIREBASE_API_KEY="your-api-key"
VITE_FIREBASE_AUTH_DOMAIN="your-project.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="your-project-id"
VITE_FIREBASE_STORAGE_BUCKET="your-project.firebasestorage.app"
VITE_FIREBASE_MESSAGING_SENDER_ID="your-sender-id"
VITE_FIREBASE_APP_ID="1:xxx:web:xxx"
VITE_FIREBASE_DATABASE_ID="(default)"
VITE_FIREBASE_FUNCTIONS_REGION="us-central1"

# Optional: set to "true" when testing with Firebase Local Emulators
VITE_USE_FIREBASE_EMULATOR="false"
```

---

## 3. Deploy Firestore Rules, Storage Rules, Indexes & Cloud Functions

Log in and link your Firebase project:

```bash
firebase login
firebase use --add
```

Deploy security rules, indexes, and Cloud Functions:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage,functions
```

---

## 4. Provision Your First Administrator Account

Public registration (`/register`) only allows `donor`, `ngo`, and `volunteer` accounts. Administrator privileges require a Firebase Auth custom claim (`admin: true`) and a corresponding `users/{uid}` document.

1. Create a user in **Firebase Console → Authentication → Users** (email + strong password) or download a Firebase Service Account JSON key from **Project Settings → Service Accounts**.
2. Set `GOOGLE_APPLICATION_CREDENTIALS` and run the bundled script:

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"
npx ts-node functions/scripts/set-admin.ts admin@yourdomain.org "Your Name"
```

3. Sign in via `/admin/login`.

---

## 5. Running Locally

### Option A: Against Your Configured Firebase Project
```bash
npm run dev
```
The app runs at `http://localhost:3000`.

### Option B: With Local Firebase Emulators
Set `VITE_USE_FIREBASE_EMULATOR="true"` in `.env`, then run in two terminals:

```bash
# Terminal 1: Start Auth, Firestore, Storage, and Functions emulators
cd functions && npm run build && cd ..
firebase emulators:start

# Terminal 2: Start Vite + Express SPA server
npm run dev
```

---

## 6. Production Build Verification

```bash
npm run lint
npm run build
npm start
```

- `npm run build` outputs the compiled frontend into `dist/`.
- `npm start` serves the production build via `server.ts` on port `3000` (or `process.env.PORT`).
