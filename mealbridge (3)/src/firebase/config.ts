import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  type Auth,
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions';
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseAppletConfig from '../../firebase-applet-config.json';

const PLACEHOLDER_VALUES = new Set([
  '',
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
  'remixed-project-id',
  'remixed-firestore-database-id',
  'MY_FIREBASE_API_KEY',
]);

function cleanNonPlaceholder(value: string | undefined): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return PLACEHOLDER_VALUES.has(trimmed) ? '' : trimmed;
}

const hasAppletConfig = Boolean(
  cleanNonPlaceholder(firebaseAppletConfig.apiKey) &&
    cleanNonPlaceholder(firebaseAppletConfig.projectId)
);

const firebaseConfig = {
  apiKey:
    cleanNonPlaceholder(firebaseAppletConfig.apiKey) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_API_KEY),
  authDomain:
    cleanNonPlaceholder(firebaseAppletConfig.authDomain) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
  projectId:
    cleanNonPlaceholder(firebaseAppletConfig.projectId) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_PROJECT_ID),
  storageBucket:
    cleanNonPlaceholder(firebaseAppletConfig.storageBucket) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET),
  messagingSenderId:
    cleanNonPlaceholder(firebaseAppletConfig.messagingSenderId) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID),
  appId:
    cleanNonPlaceholder(firebaseAppletConfig.appId) ||
    cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_APP_ID),
};

const envDbId = cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_DATABASE_ID);
const databaseId =
  cleanNonPlaceholder(firebaseAppletConfig.firestoreDatabaseId) ||
  (envDbId && envDbId !== '(default)' ? envDbId : '') ||
  '(default)';

const envRegion = cleanNonPlaceholder(import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION);
const functionsRegion =
  hasAppletConfig && (!envRegion || envRegion === 'us-central1')
    ? 'asia-southeast1'
    : envRegion || 'asia-southeast1';

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;
let persistencePromise: Promise<void> = Promise.resolve();

if (isFirebaseConfigured()) {
  app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(app);
  authInstance.useDeviceLanguage();

  // Ensure auth session persists across browser refreshes in browser environments
  if (typeof window !== 'undefined') {
    const targetAuth = authInstance;
    persistencePromise = setPersistence(targetAuth, browserLocalPersistence)
      .catch(() => setPersistence(targetAuth, browserSessionPersistence))
      .catch(() => setPersistence(targetAuth, inMemoryPersistence))
      .catch(() => undefined);
  }

  dbInstance = getFirestore(app, databaseId);
  storageInstance = getStorage(app);
  storageInstance.maxUploadRetryTime = 15000;
  storageInstance.maxOperationRetryTime = 15000;
  functionsInstance = getFunctions(app, functionsRegion);

  if (import.meta.env.VITE_USE_FIREBASE_EMULATOR === 'true' && !emulatorsConnected) {
    emulatorsConnected = true;
    connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
    connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
    connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001);
  }

  // Startup Firestore connectivity validation
  void (async () => {
    if (!dbInstance) return;
    try {
      await getDocFromServer(doc(dbInstance, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error(
          'Firestore appears offline. Verify your Firebase project ID, database ID, and network connection.'
        );
      }
    }
  })();
} else {
  console.error(
    'Firebase is missing required Web SDK configuration (apiKey, authDomain, projectId, appId).'
  );
}

export const firebaseApp = app;
export const auth = authInstance;
export const db = dbInstance;
export const storage = storageInstance;
export const functions = functionsInstance;
export const persistenceReady = persistencePromise;
export const activeFirebaseProjectId = firebaseConfig.projectId;
export const activeFirestoreDatabaseId = databaseId;
