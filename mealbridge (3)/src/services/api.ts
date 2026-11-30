import {
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  verifyPasswordResetCode,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage';
import {
  formatAuthError,
  validateEmailFormat,
  validatePasswordStrength,
} from '../firebase/authErrors';
import {
  auth,
  db,
  functions,
  isFirebaseConfigured,
  persistenceReady,
  storage,
} from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';
import type {
  AdminLog,
  AppNotification,
  CommunitySummary,
  ContactMessage,
  DeliverySummary,
  Donation,
  FeedbackCategory,
  FeedbackItem,
  FoodRequest,
  FulfilmentMethod,
  ImpactMetrics,
  ListingReport,
  PlatformSettings,
  ResolutionStatus,
  UserProfile,
  UserRole,
  VerificationStatus,
} from '../types';

function requireFirebase() {
  if (!isFirebaseConfigured() || !auth || !db || !storage || !functions) {
    throw new Error(
      'Firebase is not configured yet. Verify VITE_FIREBASE_* variables or firebase-applet-config.json.'
    );
  }
  return { auth, db, storage, functions };
}

async function callFirebaseFunction<TReq, TRes>(name: string, payload: TReq): Promise<TRes> {
  const { functions: fns } = requireFirebase();
  const fn = httpsCallable<TReq, TRes>(fns, name);
  try {
    const res = await fn(payload);
    return res.data;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = (err as { code?: string })?.code || '';
    if (
      code.includes('not-found') ||
      code.includes('unavailable') ||
      msg.toLowerCase().includes('failed to fetch') ||
      msg.toLowerCase().includes('cors')
    ) {
      throw new Error(
        `Cloud Function "${name}" is not deployed or unreachable in region asia-southeast1 on project mealbridge-57985. Run "firebase deploy --only functions" to enable server-side OTP and atomic allocation.`
      );
    }
    throw err;
  }
}

function makeId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

const DEFAULT_SETTINGS: PlatformSettings = {
  requireDonorVerification: true,
  requireNgoVerification: true,
  requireVolunteerVerification: true,
  otpExpiryMinutes: 240,
  feedbackEditWindowHours: 48,
  foodSafetyNotice:
    'Food donors are responsible for providing accurate food information and following applicable food safety and hygiene requirements. MEALBRIDGE helps coordinate food sharing but does not certify food as safe.',
  updatedAt: new Date().toISOString(),
};

const BOOTSTRAPPED_ADMIN_EMAIL = 'banu20986@gmail.com';

let registrationInProgress = false;

export function isRegistrationInProgress(): boolean {
  return registrationInProgress;
}

async function resolveAdminSession(firebaseUser: FirebaseAuthUser): Promise<UserProfile> {
  const { auth: firebaseAuth, db: firestore } = requireFirebase();
  const cleanEmail = (firebaseUser.email || '').trim().toLowerCase();
  const tokenResult = await firebaseUser.getIdTokenResult(true);

  const [adminSnap, userSnap] = await Promise.all([
    getDoc(doc(firestore, 'admins', firebaseUser.uid)).catch(() => null),
    getDoc(doc(firestore, 'users', firebaseUser.uid)),
  ]);

  const existingProfile = userSnap.exists() ? (userSnap.data() as UserProfile) : null;
  const isBootstrappedOwner =
    cleanEmail === BOOTSTRAPPED_ADMIN_EMAIL && firebaseUser.emailVerified === true;

  if (cleanEmail === BOOTSTRAPPED_ADMIN_EMAIL && !firebaseUser.emailVerified) {
    void sendEmailVerification(firebaseUser).catch(() => undefined);
    await signOut(firebaseAuth).catch(() => undefined);
    throw new Error(
      'Your administrator email is not verified yet. Check your inbox for the verification link, or click "Continue with Google" below to sign in immediately.'
    );
  }

  const isAuthorizedAdmin =
    tokenResult.claims.admin === true ||
    Boolean(adminSnap?.exists()) ||
    existingProfile?.role === 'admin' ||
    isBootstrappedOwner;

  if (!isAuthorizedAdmin) {
    try {
      sessionStorage.removeItem('mealbridge_pending_role');
    } catch {
      // Ignore
    }
    await signOut(firebaseAuth).catch(() => undefined);
    throw new Error(
      `This account (${cleanEmail || 'unknown'}) does not have administrator privileges. Sign in with the authorized administrator account (${BOOTSTRAPPED_ADMIN_EMAIL}) via Google or verified email.`
    );
  }

  if (existingProfile?.isSuspended) {
    await signOut(firebaseAuth).catch(() => undefined);
    throw new Error('This administrator account has been suspended.');
  }

  const now = new Date().toISOString();
  registrationInProgress = true;
  try {
    if (!adminSnap?.exists()) {
      await setDoc(doc(firestore, 'admins', firebaseUser.uid), {
        uid: firebaseUser.uid,
        email: cleanEmail,
        name: (firebaseUser.displayName || existingProfile?.name || 'Platform Administrator').slice(
          0,
          120
        ),
        createdAt: now,
      });
    }

    let finalProfile: UserProfile;
    if (!existingProfile) {
      finalProfile = {
        uid: firebaseUser.uid,
        name: (firebaseUser.displayName || 'Platform Administrator').trim().slice(0, 120),
        email: cleanEmail.slice(0, 160),
        phone: '',
        role: 'admin',
        organizationName: 'MEALBRIDGE Administration',
        organizationType: 'Platform Governance',
        address: 'Headquarters',
        city: 'Global',
        serviceArea: 'Platform-wide',
        verificationDetails: 'Verified Platform Administrator',
        verificationStatus: 'verified',
        isAvailable: false,
        isSuspended: false,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(firestore, 'users', firebaseUser.uid), finalProfile);
    } else if (
      existingProfile.role !== 'admin' ||
      existingProfile.verificationStatus !== 'verified'
    ) {
      await updateDoc(doc(firestore, 'users', firebaseUser.uid), {
        role: 'admin',
        verificationStatus: 'verified',
        emailVerified: true,
        updatedAt: now,
      });
      finalProfile = {
        ...existingProfile,
        role: 'admin',
        verificationStatus: 'verified',
        emailVerified: true,
        updatedAt: now,
      };
    } else {
      finalProfile = existingProfile;
    }

    try {
      sessionStorage.removeItem('mealbridge_pending_role');
    } catch {
      // Ignore
    }
    return finalProfile;
  } finally {
    registrationInProgress = false;
  }
}

function sortByCreatedDesc<T extends { createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

function buildUserProfileDoc(params: {
  uid: string;
  email: string;
  emailVerified: boolean;
  role: 'donor' | 'ngo' | 'volunteer';
  name: string;
  phone: string;
  organizationName: string;
  organizationType: string;
  address: string;
  city: string;
  serviceArea: string;
  verificationDetails: string;
  verificationDocumentUrl?: string;
  ngoRegistrationNumber?: string;
  beneficiaryCount?: number;
}): UserProfile {
  const now = new Date().toISOString();
  const cleanRegNum = params.ngoRegistrationNumber?.trim().slice(0, 80);
  const cleanBeneficiaries =
    typeof params.beneficiaryCount === 'number' &&
    Number.isFinite(params.beneficiaryCount) &&
    params.beneficiaryCount > 0
      ? Math.round(params.beneficiaryCount)
      : undefined;

  let composedDetails = params.verificationDetails.trim();
  if (params.role === 'ngo' && !composedDetails && (cleanRegNum || cleanBeneficiaries)) {
    const parts: string[] = [];
    if (cleanRegNum) parts.push(`Registration No: ${cleanRegNum}`);
    if (cleanBeneficiaries) parts.push(`Beneficiaries served: ${cleanBeneficiaries}`);
    composedDetails = parts.join(' | ');
  }

  return {
    uid: params.uid,
    name: params.name.trim().slice(0, 120),
    email: params.email.trim().toLowerCase().slice(0, 160),
    phone: params.phone.trim().slice(0, 40),
    role: params.role,
    organizationName: (params.organizationName || params.name).trim().slice(0, 160),
    organizationType: params.organizationType.trim().slice(0, 120),
    address: params.address.trim().slice(0, 300),
    city: (params.city || params.serviceArea || '').trim().slice(0, 120),
    serviceArea: (params.serviceArea || params.city || '').trim().slice(0, 160),
    verificationDetails: composedDetails.slice(0, 1000),
    ...(params.verificationDocumentUrl
      ? { verificationDocumentUrl: params.verificationDocumentUrl }
      : {}),
    ...(cleanRegNum ? { ngoRegistrationNumber: cleanRegNum } : {}),
    ...(typeof cleanBeneficiaries === 'number' ? { beneficiaryCount: cleanBeneficiaries } : {}),
    verificationStatus: 'pending',
    isAvailable: params.role === 'volunteer',
    isSuspended: false,
    emailVerified: params.emailVerified,
    createdAt: now,
    updatedAt: now,
  };
}

async function createNotificationDoc(
  userId: string,
  title: string,
  message: string,
  type: AppNotification['type'],
  relatedRecordId?: string
) {
  if (!db) return;
  const id = makeId('ntf');
  try {
    await setDoc(doc(db, 'notifications', id), {
      notificationId: id,
      userId,
      title,
      message,
      type,
      relatedRecordId: relatedRecordId || '',
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking notification failure
  }
}

export const api = {
  isConfigured: isFirebaseConfigured,

  // ===================== PUBLIC =====================
  getPublicImpact: async (): Promise<ImpactMetrics> => {
    if (!isFirebaseConfigured() || !db) {
      return {
        hasImpactRecords: false,
        hasCommunityUsers: false,
        totalCompletedTransactions: 0,
        totalDonationsCompleted: 0,
        totalDeliveriesCompleted: 0,
        totalQuantityDistributed: 0,
        totalServingsDistributed: 0,
        verifiedDonors: 0,
        verifiedNgos: 0,
        verifiedVolunteers: 0,
        activeListingsCount: 0,
        foodSafetyNotice: DEFAULT_SETTINGS.foodSafetyNotice,
      };
    }

    try {
      const [impactsSnap, settingsSnap] = await Promise.all([
        getDocs(collection(db, 'impact_records')),
        getDoc(doc(db, 'settings', 'platform')).catch(() => null),
      ]);

      const impacts = impactsSnap.docs.map((d) => d.data() as {
        donationId: string;
        deliveryId?: string;
        quantityDistributed: number;
        servingsDistributed: number;
        fulfilmentMethod: FulfilmentMethod;
      });

      const totalDonationsCompleted = new Set(impacts.map((i) => i.donationId)).size;
      const totalDeliveriesCompleted = impacts.filter(
        (i) => i.fulfilmentMethod === 'volunteer_delivery' && i.deliveryId
      ).length;

      return {
        hasImpactRecords: impacts.length > 0,
        hasCommunityUsers: impacts.length > 0,
        totalCompletedTransactions: impacts.length,
        totalDonationsCompleted,
        totalDeliveriesCompleted,
        totalQuantityDistributed: impacts.reduce((s, i) => s + (i.quantityDistributed || 0), 0),
        totalServingsDistributed: impacts.reduce((s, i) => s + (i.servingsDistributed || 0), 0),
        verifiedDonors: 0,
        verifiedNgos: 0,
        verifiedVolunteers: 0,
        activeListingsCount: 0,
        foodSafetyNotice:
          settingsSnap?.exists()
            ? String(settingsSnap.data()?.foodSafetyNotice || DEFAULT_SETTINGS.foodSafetyNotice)
            : DEFAULT_SETTINGS.foodSafetyNotice,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'impact_records');
    }
  },

  getPublicCommunity: async (): Promise<CommunitySummary> => {
    if (!isFirebaseConfigured() || !db) {
      return { totalReviews: 0, averageRating: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, reviews: [] };
    }
    try {
      const snap = await getDocs(
        query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(24))
      );
      const reviews = snap.docs.map((d) => d.data() as FeedbackItem);
      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? Number(
              (reviews.reduce((sum, r) => sum + r.overallRating, 0) / totalReviews).toFixed(2)
            )
          : 0;
      const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      for (const r of reviews) {
        const star = Math.min(5, Math.max(1, Math.round(r.overallRating)));
        distribution[star] = (distribution[star] || 0) + 1;
      }
      return { totalReviews, averageRating, distribution, reviews: reviews.slice(0, 12) };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'feedback');
    }
  },

  submitContact: async (payload: {
    name: string;
    email: string;
    organization: string;
    subject: string;
    message: string;
  }) => {
    const { db: firestore } = requireFirebase();
    const id = makeId('msg');
    try {
      await setDoc(doc(firestore, 'contact_messages', id), {
        messageId: id,
        name: payload.name.trim(),
        email: payload.email.trim().toLowerCase(),
        organization: payload.organization.trim(),
        subject: payload.subject.trim(),
        message: payload.message.trim(),
        status: 'New',
        createdAt: new Date().toISOString(),
      });
      return { message: 'Your inquiry has been submitted.' };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `contact_messages/${id}`);
    }
  },

  // ===================== STORAGE UPLOADS =====================
  uploadFile: async (
    file: File,
    folder: 'donations' | 'verifications' | 'feedback' = 'donations'
  ): Promise<{ url: string }> => {
    const { auth: firebaseAuth, storage: firebaseStorage } = requireFirebase();
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('File exceeds the 5 MB maximum upload limit.');
    }
    const uid = firebaseAuth.currentUser?.uid || 'unauthenticated';
    const safeName = `${Date.now()}_${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const storageRef = ref(firebaseStorage, `${folder}/${uid}/${safeName}`);
    const uploadTask = uploadBytesResumable(storageRef, file);

    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => {
        uploadTask.cancel();
        reject(
          new Error(
            'File upload timed out. Ensure Firebase Storage is enabled for project mealbridge-57985.'
          )
        );
      }, 20000);

      uploadTask.on(
        'state_changed',
        undefined,
        (err) => {
          clearTimeout(timeout);
          reject(
            new Error(
              err instanceof Error ? err.message : 'File upload failed in Firebase Storage.'
            )
          );
        },
        () => {
          clearTimeout(timeout);
          resolve();
        }
      );
    });

    const url = await getDownloadURL(storageRef);
    return { url };
  },

  // ===================== AUTHENTICATION =====================
  getMe: async (): Promise<{ user: UserProfile | null }> => {
    if (!isFirebaseConfigured() || !auth || !db) return { user: null };
    const current = auth.currentUser;
    if (!current) return { user: null };
    const snap = await getDoc(doc(db, 'users', current.uid));
    return { user: snap.exists() ? (snap.data() as UserProfile) : null };
  },

  register: async (payload: {
    role: 'donor' | 'ngo' | 'volunteer';
    name: string;
    email: string;
    password: string;
    phone: string;
    organizationName: string;
    organizationType: string;
    address: string;
    city: string;
    serviceArea: string;
    verificationDetails: string;
    verificationDocumentUrl?: string;
    ngoRegistrationNumber?: string;
    beneficiaryCount?: number;
  }): Promise<{ user: UserProfile }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const role: UserRole = payload.role;
    if (!['donor', 'ngo', 'volunteer'].includes(role)) {
      throw new Error('Public registration is only available for Donor, NGO, and Volunteer roles.');
    }

    const emailErr = validateEmailFormat(payload.email);
    if (emailErr) throw new Error(emailErr);

    const passwordErr = validatePasswordStrength(payload.password);
    if (passwordErr) throw new Error(passwordErr);

    if (!payload.name.trim()) throw new Error('Full name is required.');
    if (!payload.address.trim()) throw new Error('Street address is required.');
    if (role === 'ngo') {
      if (!payload.organizationName.trim()) throw new Error('NGO name is required.');
      if (!payload.city.trim()) throw new Error('City and location are required.');
      if (!payload.ngoRegistrationNumber?.trim()) {
        throw new Error('NGO registration number is required.');
      }
      if (
        typeof payload.beneficiaryCount !== 'number' ||
        !Number.isFinite(payload.beneficiaryCount) ||
        payload.beneficiaryCount < 1
      ) {
        throw new Error('Number of beneficiaries must be at least 1.');
      }
    }

    const cleanEmail = payload.email.trim().toLowerCase();
    await persistenceReady;

    registrationInProgress = true;
    try {
      let cred;
      try {
        cred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, payload.password);
      } catch (err) {
        throw new Error(formatAuthError(err, 'Unable to create your account.'));
      }

      const userDoc = buildUserProfileDoc({
        uid: cred.user.uid,
        email: cleanEmail,
        emailVerified: cred.user.emailVerified,
        role,
        name: payload.name,
        phone: payload.phone,
        organizationName: payload.organizationName,
        organizationType: payload.organizationType,
        address: payload.address,
        city: payload.city,
        serviceArea: payload.serviceArea,
        verificationDetails: payload.verificationDetails,
        verificationDocumentUrl: payload.verificationDocumentUrl,
        ngoRegistrationNumber: payload.ngoRegistrationNumber,
        beneficiaryCount: payload.beneficiaryCount,
      });

      try {
        await setDoc(doc(firestore, 'users', cred.user.uid), userDoc);
      } catch (err) {
        // Roll back Auth user if Firestore profile creation fails so email isn't stranded
        await cred.user.delete().catch(() => signOut(firebaseAuth).catch(() => undefined));
        throw new Error(
          formatAuthError(err, 'Account could not save your profile record to Firestore.')
        );
      }

      // Non-blocking verification email & welcome notification
      void sendEmailVerification(cred.user).catch(() => undefined);
      void createNotificationDoc(
        cred.user.uid,
        'Welcome to MEALBRIDGE',
        'Your profile has been submitted for administrator verification.',
        'verification',
        cred.user.uid
      );

      return { user: userDoc };
    } finally {
      registrationInProgress = false;
    }
  },

  completeProfile: async (payload: {
    role: 'donor' | 'ngo' | 'volunteer';
    name: string;
    phone: string;
    organizationName: string;
    organizationType: string;
    address: string;
    city: string;
    serviceArea: string;
    verificationDetails: string;
    verificationDocumentUrl?: string;
    ngoRegistrationNumber?: string;
    beneficiaryCount?: number;
  }): Promise<{ user: UserProfile }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const currentUser = firebaseAuth.currentUser;
    if (!currentUser) {
      throw new Error('Please sign in first to complete your MEALBRIDGE profile.');
    }

    const role: UserRole = payload.role;
    if (!['donor', 'ngo', 'volunteer'].includes(role)) {
      throw new Error('Profile setup is only available for Donor, NGO, and Volunteer roles.');
    }
    if (!payload.name.trim()) throw new Error('Full name is required.');
    if (!payload.address.trim()) throw new Error('Street address is required.');
    if (!currentUser.email) throw new Error('Authenticated account is missing an email address.');
    if (role === 'ngo') {
      if (!payload.organizationName.trim()) throw new Error('NGO name is required.');
      if (!payload.city.trim()) throw new Error('City and location are required.');
      if (!payload.ngoRegistrationNumber?.trim()) {
        throw new Error('NGO registration number is required.');
      }
      if (
        typeof payload.beneficiaryCount !== 'number' ||
        !Number.isFinite(payload.beneficiaryCount) ||
        payload.beneficiaryCount < 1
      ) {
        throw new Error('Number of beneficiaries must be at least 1.');
      }
    }

    const existingSnap = await getDoc(doc(firestore, 'users', currentUser.uid));
    if (existingSnap.exists()) {
      const existing = existingSnap.data() as UserProfile;
      if (existing.isSuspended) {
        await signOut(firebaseAuth).catch(() => undefined);
        throw new Error('This account has been suspended by an administrator.');
      }
      return { user: existing };
    }

    const userDoc = buildUserProfileDoc({
      uid: currentUser.uid,
      email: currentUser.email,
      emailVerified: currentUser.emailVerified,
      role,
      name: payload.name,
      phone: payload.phone,
      organizationName: payload.organizationName,
      organizationType: payload.organizationType,
      address: payload.address,
      city: payload.city,
      serviceArea: payload.serviceArea,
      verificationDetails: payload.verificationDetails,
      verificationDocumentUrl: payload.verificationDocumentUrl,
      ngoRegistrationNumber: payload.ngoRegistrationNumber,
      beneficiaryCount: payload.beneficiaryCount,
    });

    registrationInProgress = true;
    try {
      await setDoc(doc(firestore, 'users', currentUser.uid), userDoc);
    } catch (err) {
      throw new Error(
        formatAuthError(err, 'Could not save your organization profile to Firestore.')
      );
    } finally {
      registrationInProgress = false;
    }

    void createNotificationDoc(
      currentUser.uid,
      'Profile Completed',
      'Your MEALBRIDGE profile has been submitted for administrator verification.',
      'verification',
      currentUser.uid
    );

    return { user: userDoc };
  },

  login: async (payload: {
    email: string;
    password: string;
  }): Promise<{ user: UserProfile | null; needsProfileSetup: boolean }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const emailErr = validateEmailFormat(payload.email);
    if (emailErr) throw new Error(emailErr);
    if (!payload.password) throw new Error('Password is required.');

    const cleanEmail = payload.email.trim().toLowerCase();
    await persistenceReady;

    let cred;
    try {
      cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, payload.password);
    } catch (err) {
      throw new Error(formatAuthError(err, 'Sign in failed.'));
    }

    try {
      const snap = await getDoc(doc(firestore, 'users', cred.user.uid));
      if (!snap.exists()) {
        // Keep the verified Firebase Auth session active so user can finish profile onboarding
        return { user: null, needsProfileSetup: true };
      }
      const profile = snap.data() as UserProfile;
      if (profile.isSuspended) {
        await signOut(firebaseAuth).catch(() => undefined);
        throw new Error('This account has been suspended by an administrator.');
      }
      return { user: profile, needsProfileSetup: false };
    } catch (err) {
      if (err instanceof Error && err.message.includes('suspended')) {
        throw err;
      }
      throw new Error(formatAuthError(err, 'Signed in, but failed to load your profile record.'));
    }
  },

  loginWithGoogle: async (
    preferredRole?: 'donor' | 'ngo' | 'volunteer'
  ): Promise<{ user: UserProfile | null; needsProfileSetup: boolean; redirected: boolean }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    await persistenceReady;

    if (preferredRole && ['donor', 'ngo', 'volunteer'].includes(preferredRole)) {
      try {
        sessionStorage.setItem('mealbridge_pending_role', preferredRole);
      } catch {
        // Ignore storage restrictions
      }
    }

    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    let cred;
    try {
      cred = await signInWithPopup(firebaseAuth, provider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(firebaseAuth, provider);
          return { user: null, needsProfileSetup: false, redirected: true };
        } catch (redirectErr) {
          throw new Error(formatAuthError(redirectErr, 'Google redirect sign-in failed.'));
        }
      }
      throw new Error(formatAuthError(err, 'Google sign-in failed.'));
    }

    try {
      const snap = await getDoc(doc(firestore, 'users', cred.user.uid));
      if (!snap.exists()) {
        return { user: null, needsProfileSetup: true, redirected: false };
      }
      const profile = snap.data() as UserProfile;
      if (profile.isSuspended) {
        await signOut(firebaseAuth).catch(() => undefined);
        throw new Error('This account has been suspended by an administrator.');
      }
      try {
        sessionStorage.removeItem('mealbridge_pending_role');
      } catch {
        // Ignore
      }
      return { user: profile, needsProfileSetup: false, redirected: false };
    } catch (err) {
      if (err instanceof Error && err.message.includes('suspended')) {
        throw err;
      }
      throw new Error(
        formatAuthError(err, 'Signed in with Google, but failed to load your profile record.')
      );
    }
  },

  adminLogin: async (payload: { email: string; password: string }): Promise<{ user: UserProfile }> => {
    const { auth: firebaseAuth } = requireFirebase();
    const emailErr = validateEmailFormat(payload.email);
    if (emailErr) throw new Error(emailErr);
    if (!payload.password) throw new Error('Password is required.');

    const cleanEmail = payload.email.trim().toLowerCase();
    await persistenceReady;

    let cred;
    try {
      cred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, payload.password);
    } catch (err) {
      throw new Error(formatAuthError(err, 'Administrator sign in failed.'));
    }

    const adminUser = await resolveAdminSession(cred.user);
    return { user: adminUser };
  },

  adminLoginWithGoogle: async (): Promise<{
    user: UserProfile | null;
    redirected: boolean;
  }> => {
    const { auth: firebaseAuth } = requireFirebase();
    await persistenceReady;

    try {
      sessionStorage.setItem('mealbridge_pending_role', 'admin');
    } catch {
      // Ignore storage restrictions
    }

    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });

    let cred;
    try {
      cred = await signInWithPopup(firebaseAuth, provider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(firebaseAuth, provider);
          return { user: null, redirected: true };
        } catch (redirectErr) {
          throw new Error(formatAuthError(redirectErr, 'Google redirect sign-in failed.'));
        }
      }
      try {
        sessionStorage.removeItem('mealbridge_pending_role');
      } catch {
        // Ignore
      }
      throw new Error(formatAuthError(err, 'Google administrator sign-in failed.'));
    }

    const adminUser = await resolveAdminSession(cred.user);
    return { user: adminUser, redirected: false };
  },

  bootstrapAdminFromSession: async (): Promise<{ user: UserProfile }> => {
    const { auth: firebaseAuth } = requireFirebase();
    const current = firebaseAuth.currentUser;
    if (!current) {
      throw new Error('No authenticated Firebase session found.');
    }
    const adminUser = await resolveAdminSession(current);
    return { user: adminUser };
  },

  logout: async () => {
    if (!auth) return { ok: true };
    await signOut(auth);
    return { ok: true };
  },

  forgotPassword: async (email: string) => {
    const { auth: firebaseAuth } = requireFirebase();
    const emailErr = validateEmailFormat(email);
    if (emailErr) throw new Error(emailErr);

    const cleanEmail = email.trim().toLowerCase();
    try {
      await sendPasswordResetEmail(firebaseAuth, cleanEmail);
      return {
        message: `If an account exists for ${cleanEmail}, a password reset link has been sent. Please check your inbox and spam folder.`,
      };
    } catch (err) {
      throw new Error(formatAuthError(err, 'Could not send password reset email.'));
    }
  },

  verifyPasswordReset: async (oobCode: string): Promise<{ email: string }> => {
    const { auth: firebaseAuth } = requireFirebase();
    if (!oobCode.trim()) {
      throw new Error('Missing password reset code. Open the reset link from your email.');
    }
    try {
      const email = await verifyPasswordResetCode(firebaseAuth, oobCode.trim());
      return { email };
    } catch (err) {
      throw new Error(formatAuthError(err, 'Invalid or expired password reset link.'));
    }
  },

  confirmPasswordResetCode: async (oobCode: string, newPassword: string): Promise<void> => {
    const { auth: firebaseAuth } = requireFirebase();
    const passwordErr = validatePasswordStrength(newPassword);
    if (passwordErr) throw new Error(passwordErr);
    try {
      await confirmPasswordReset(firebaseAuth, oobCode.trim(), newPassword);
    } catch (err) {
      throw new Error(formatAuthError(err, 'Failed to reset password.'));
    }
  },

  resendVerificationEmail: async (): Promise<void> => {
    const { auth: firebaseAuth } = requireFirebase();
    if (!firebaseAuth.currentUser) {
      throw new Error('Please sign in first to request a verification email.');
    }
    try {
      await sendEmailVerification(firebaseAuth.currentUser);
    } catch (err) {
      throw new Error(formatAuthError(err, 'Could not send verification email.'));
    }
  },

  updateProfile: async (payload: Partial<UserProfile>): Promise<{ user: UserProfile }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required.');

    const allowed: Partial<UserProfile> = {
      updatedAt: new Date().toISOString(),
    };
    if (typeof payload.name === 'string') allowed.name = payload.name;
    if (typeof payload.phone === 'string') allowed.phone = payload.phone;
    if (typeof payload.organizationName === 'string')
      allowed.organizationName = payload.organizationName;
    if (typeof payload.organizationType === 'string')
      allowed.organizationType = payload.organizationType;
    if (typeof payload.address === 'string') allowed.address = payload.address;
    if (typeof payload.city === 'string') allowed.city = payload.city;
    if (typeof payload.serviceArea === 'string') allowed.serviceArea = payload.serviceArea;
    if (typeof payload.verificationDetails === 'string')
      allowed.verificationDetails = payload.verificationDetails;
    if (typeof payload.verificationDocumentUrl === 'string')
      allowed.verificationDocumentUrl = payload.verificationDocumentUrl;
    if (typeof payload.ngoRegistrationNumber === 'string')
      allowed.ngoRegistrationNumber = payload.ngoRegistrationNumber.trim().slice(0, 80);
    if (
      typeof payload.beneficiaryCount === 'number' &&
      Number.isFinite(payload.beneficiaryCount) &&
      payload.beneficiaryCount >= 0
    ) {
      allowed.beneficiaryCount = Math.round(payload.beneficiaryCount);
    }
    if (typeof payload.isAvailable === 'boolean') allowed.isAvailable = payload.isAvailable;

    try {
      await updateDoc(doc(firestore, 'users', uid), allowed);
      const updated = await getDoc(doc(firestore, 'users', uid));
      return { user: updated.data() as UserProfile };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  },

  // ===================== DONATIONS =====================
  getDonations: async (
    scope?: 'mine' | 'all' | 'browse'
  ): Promise<{ donations: Donation[]; foodSafetyNotice: string }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    try {
      let q;
      if (scope === 'mine' && uid) {
        q = query(collection(firestore, 'donations'), where('donorId', '==', uid));
      } else {
        q = query(collection(firestore, 'donations'), orderBy('createdAt', 'desc'));
      }
      const snap = await getDocs(q);
      let items = sortByCreatedDesc(snap.docs.map((d) => d.data() as Donation));

      if (scope !== 'mine' && scope !== 'all') {
        const now = Date.now();
        items = items.filter(
          (d) =>
            (d.status === 'Available' || d.status === 'Requested') &&
            d.availableQuantity > 0 &&
            new Date(d.collectionDeadline).getTime() > now
        );
      }
      return { donations: items, foodSafetyNotice: DEFAULT_SETTINGS.foodSafetyNotice };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'donations');
    }
  },

  getDonationById: async (id: string) => {
    const { db: firestore } = requireFirebase();
    try {
      const snap = await getDoc(doc(firestore, 'donations', id));
      if (!snap.exists()) throw new Error('Donation listing not found.');
      const donation = snap.data() as Donation;
      return {
        donation,
        foodSafetyNotice: DEFAULT_SETTINGS.foodSafetyNotice,
        donorSummary: {
          organizationName: donation.donorOrganization,
          organizationType: 'Verified Food Donor',
          verificationStatus: 'verified' as VerificationStatus,
          city: donation.pickupCity,
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `donations/${id}`);
    }
  },

  createDonation: async (payload: Record<string, unknown>): Promise<{ donation: Donation }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required.');
    const userSnap = await getDoc(doc(firestore, 'users', uid));
    const user = userSnap.data() as UserProfile;
    if (!user || user.verificationStatus !== 'verified') {
      throw new Error('Only verified donors can publish food donations.');
    }

    const now = new Date().toISOString();
    const donationId = makeId('don');
    const quantity = Number(payload.quantity);
    const donation: Donation = {
      donationId,
      donorId: uid,
      donorName: user.name,
      donorOrganization: user.organizationName,
      foodName: String(payload.foodName || '').trim(),
      category: payload.category as Donation['category'],
      description: String(payload.description || '').trim(),
      ...(payload.imageUrl ? { imageUrl: String(payload.imageUrl) } : {}),
      quantity,
      quantityUnit: String(payload.quantityUnit || 'kg'),
      availableQuantity: quantity,
      servings: Number(payload.servings),
      preparationTime: String(payload.preparationTime),
      foodType: payload.foodType as Donation['foodType'],
      storageConditions: String(payload.storageConditions || '').trim(),
      allergens: String(payload.allergens || 'None declared').trim(),
      pickupLocation: String(payload.pickupLocation || user.address).trim(),
      pickupCity: String(payload.pickupCity || user.city).trim(),
      availablePickupTime: String(payload.availablePickupTime || now),
      collectionDeadline: String(payload.collectionDeadline),
      deliveryOptions: payload.deliveryOptions as FulfilmentMethod[],
      instructions: String(payload.instructions || '').trim(),
      status: 'Available',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(firestore, 'donations', donationId), donation);
      return { donation };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `donations/${donationId}`);
    }
  },

  updateDonation: async (id: string, payload: Record<string, unknown>) => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'donations', id), {
        ...payload,
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'donations', id));
      return { donation: snap.data() as Donation };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `donations/${id}`);
    }
  },

  cancelDonation: async (id: string) => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'donations', id), {
        status: 'Cancelled',
        availableQuantity: 0,
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'donations', id));
      return { donation: snap.data() as Donation };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `donations/${id}`);
    }
  },

  // ===================== REQUESTS =====================
  getRequests: async (): Promise<{ requests: FoodRequest[] }> => {
    const { auth: firebaseAuth, db: firestore, functions: fns } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return { requests: [] };

    try {
      const userSnap = await getDoc(doc(firestore, 'users', uid));
      const user = userSnap.data() as UserProfile | undefined;

      let reqDocs: FoodRequest[] = [];
      if (user?.role === 'admin') {
        const snap = await getDocs(query(collection(firestore, 'requests'), orderBy('createdAt', 'desc')));
        reqDocs = snap.docs.map((d) => d.data() as FoodRequest);
      } else if (user?.role === 'donor') {
        const snap = await getDocs(
          query(collection(firestore, 'requests'), where('donorId', '==', uid))
        );
        reqDocs = sortByCreatedDesc(snap.docs.map((d) => d.data() as FoodRequest));
      } else {
        const snap = await getDocs(
          query(collection(firestore, 'requests'), where('receiverId', '==', uid))
        );
        reqDocs = sortByCreatedDesc(snap.docs.map((d) => d.data() as FoodRequest));
      }

      const [myFbSnap, delSnap] = await Promise.all([
        getDocs(query(collection(firestore, 'feedback'), where('userId', '==', uid))),
        getDocs(
          user?.role === 'admin'
            ? collection(firestore, 'deliveries')
            : query(
                collection(firestore, 'deliveries'),
                where(user?.role === 'donor' ? 'donorId' : 'receiverId', '==', uid)
              )
        ),
      ]);

      const feedbackReqIds = new Set(myFbSnap.docs.map((d) => (d.data() as FeedbackItem).requestId));
      const deliveriesByReq = new Map<string, DeliverySummary>();
      for (const d of delSnap.docs) {
        const del = d.data() as DeliverySummary;
        deliveriesByReq.set(del.requestId, del);
      }

      const getOtpFn = httpsCallable<
        { deliveryId: string },
        { pickupOtp: string | null; deliveryOtp: string | null }
      >(fns, 'getAuthorizedDeliveryOtp');

      const enriched = await Promise.all(
        reqDocs.map(async (r) => {
          const donSnap = await getDoc(doc(firestore, 'donations', r.donationId)).catch(() => null);
          const del = deliveriesByReq.get(r.requestId) || null;
          let pickupOtpForDonor: string | null = null;
          let deliveryOtpForReceiver: string | null = null;

          if (del && !del.deliveredAt && del.volunteerId) {
            try {
              const otpRes = await getOtpFn({ deliveryId: del.deliveryId });
              pickupOtpForDonor = otpRes.data.pickupOtp;
              deliveryOtpForReceiver = otpRes.data.deliveryOtp;
            } catch {
              // Functions emulator/cloud not deployed yet
            }
          }

          return {
            ...r,
            donation: donSnap?.exists() ? (donSnap.data() as Donation) : null,
            delivery: del,
            pickupOtpForDonor,
            deliveryOtpForReceiver,
            hasFeedbackFromMe: feedbackReqIds.has(r.requestId),
          };
        })
      );

      return { requests: enriched };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'requests');
    }
  },

  createRequest: async (payload: {
    donationId: string;
    requestedQuantity: number;
    fulfilmentMethod: FulfilmentMethod;
    notes?: string;
  }) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required.');

    const [userSnap, donSnap, existingReqSnap] = await Promise.all([
      getDoc(doc(firestore, 'users', uid)),
      getDoc(doc(firestore, 'donations', payload.donationId)),
      getDocs(
        query(
          collection(firestore, 'requests'),
          where('receiverId', '==', uid),
          where('donationId', '==', payload.donationId)
        )
      ),
    ]);
    const user = userSnap.data() as UserProfile | undefined;
    if (!user || user.role !== 'ngo') {
      throw new Error('Only registered NGO accounts can submit food requests.');
    }
    if (user.isSuspended) {
      throw new Error('Your NGO account is suspended and cannot submit requests.');
    }
    if (user.verificationStatus === 'rejected') {
      throw new Error('Rejected – Your NGO registration was rejected. Contact the administrator.');
    }
    if (user.verificationStatus !== 'verified') {
      throw new Error('Pending – Your NGO registration is waiting for admin verification.');
    }
    if (!donSnap.exists()) throw new Error('Donation listing not found.');
    const donation = donSnap.data() as Donation;
    if (!['Available', 'Requested'].includes(donation.status)) {
      throw new Error('This food listing is no longer accepting new requests.');
    }
    if (new Date(donation.collectionDeadline).getTime() <= Date.now()) {
      throw new Error('This donation listing has passed its safe collection time.');
    }
    if (!Number.isFinite(payload.requestedQuantity) || payload.requestedQuantity <= 0) {
      throw new Error('Please enter a valid requested quantity.');
    }
    if (payload.requestedQuantity > donation.availableQuantity) {
      throw new Error('Requested quantity exceeds remaining available quantity.');
    }

    const activeDuplicate = existingReqSnap.docs
      .map((d) => d.data() as FoodRequest)
      .find((r) =>
        ['Pending', 'Accepted', 'Ready for Pickup', 'Picked Up', 'In Transit', 'Delivered'].includes(
          r.status
        )
      );
    if (activeDuplicate) {
      throw new Error(
        `Your NGO already has an active request (${activeDuplicate.status}) for this food listing.`
      );
    }

    const now = new Date().toISOString();
    const requestId = makeId('req');
    const ratio = payload.requestedQuantity / Math.max(1, donation.quantity);
    const reqDoc: FoodRequest = {
      requestId,
      donationId: donation.donationId,
      donorId: donation.donorId,
      receiverId: uid,
      receiverName: user.name,
      receiverOrganization: user.organizationName,
      requestedQuantity: payload.requestedQuantity,
      allocatedQuantity: 0,
      requestedServings: Math.max(1, Math.round(donation.servings * ratio)),
      fulfilmentMethod: payload.fulfilmentMethod,
      donorConfirmedMethod: false,
      receiverConfirmedMethod: true,
      notes: (payload.notes || '').trim().slice(0, 600),
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(firestore, 'requests', requestId), reqDoc);
      await createNotificationDoc(
        donation.donorId,
        'New Food Request Received',
        `${user.organizationName} requested ${payload.requestedQuantity} ${donation.quantityUnit} of ${donation.foodName}.`,
        'request',
        requestId
      );
      return { request: reqDoc };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `requests/${requestId}`);
    }
  },

  acceptRequest: async (requestId: string, allocatedQuantity?: number) => {
    try {
      const data = await callFirebaseFunction<
        { requestId: string; allocatedQuantity?: number },
        FoodRequest
      >('acceptDonationRequest', { requestId, allocatedQuantity });
      return { requestRecord: data };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isFunctionMissing =
        msg.includes('not deployed or unreachable') ||
        msg.includes('not-found') ||
        msg.includes('unavailable');

      if (!isFunctionMissing) {
        throw err;
      }

      // Client-side atomic Firestore transaction fallback when Cloud Functions are not deployed
      const { auth: firebaseAuth, db: firestore } = requireFirebase();
      const donorUid = firebaseAuth.currentUser?.uid;
      if (!donorUid) throw new Error('Authentication required.');

      const reqRef = doc(firestore, 'requests', requestId);
      const now = new Date().toISOString();

      const updated = await runTransaction(firestore, async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists()) throw new Error('Request record not found.');
        const reqData = reqSnap.data() as FoodRequest;

        if (reqData.donorId !== donorUid) {
          throw new Error('Only the listing donor can approve this request.');
        }
        if (reqData.status !== 'Pending') {
          throw new Error('Only Pending requests can be accepted.');
        }
        if (reqData.fulfilmentMethod === 'volunteer_delivery') {
          throw err;
        }

        const donRef = doc(firestore, 'donations', reqData.donationId);
        const donSnap = await tx.get(donRef);
        if (!donSnap.exists()) throw new Error('Parent donation not found.');
        const donData = donSnap.data() as Donation;

        if (new Date(donData.collectionDeadline).getTime() <= Date.now()) {
          throw new Error('Donation listing has expired.');
        }

        const alloc =
          typeof allocatedQuantity === 'number' && Number.isFinite(allocatedQuantity)
            ? allocatedQuantity
            : reqData.requestedQuantity;
        if (alloc <= 0 || alloc > reqData.requestedQuantity) {
          throw new Error('Invalid allocated quantity.');
        }
        if (alloc > donData.availableQuantity) {
          throw new Error('Requested allocation exceeds remaining available quantity.');
        }

        const nextAvail = Number((donData.availableQuantity - alloc).toFixed(2));
        const allocatedServings = Math.max(
          1,
          Math.round((alloc / Math.max(1, donData.quantity)) * donData.servings)
        );

        tx.update(donRef, {
          availableQuantity: nextAvail,
          status: nextAvail === 0 ? 'Accepted' : 'Available',
          updatedAt: now,
        });

        const nextReq: FoodRequest = {
          ...reqData,
          allocatedQuantity: alloc,
          requestedServings: allocatedServings,
          donorConfirmedMethod: true,
          status: 'Accepted',
          updatedAt: now,
        };

        tx.update(reqRef, {
          allocatedQuantity: alloc,
          requestedServings: allocatedServings,
          donorConfirmedMethod: true,
          status: 'Accepted',
          updatedAt: now,
        });

        return { nextReq, donData, alloc };
      });

      await createNotificationDoc(
        updated.nextReq.receiverId,
        'Food Request Accepted',
        `${updated.donData.donorOrganization} approved ${updated.alloc} ${updated.donData.quantityUnit} of ${updated.donData.foodName}.`,
        'request',
        requestId
      );

      return { requestRecord: updated.nextReq };
    }
  },

  rejectRequest: async (requestId: string, reason?: string) => {
    const { db: firestore } = requireFirebase();
    try {
      const refDoc = doc(firestore, 'requests', requestId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) throw new Error('Request not found.');
      const reqData = snap.data() as FoodRequest;
      await updateDoc(refDoc, {
        status: 'Rejected',
        rejectionReason: reason || '',
        updatedAt: new Date().toISOString(),
      });
      await createNotificationDoc(
        reqData.receiverId,
        'Food Request Declined',
        `Your request was declined${reason ? `: ${reason}` : '.'}`,
        'request',
        requestId
      );
      return { request: { ...reqData, status: 'Rejected' as const } };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
    }
  },

  markRequestReady: async (requestId: string) => {
    const { db: firestore } = requireFirebase();
    try {
      const refDoc = doc(firestore, 'requests', requestId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) throw new Error('Request not found.');
      const reqData = snap.data() as FoodRequest;
      await updateDoc(refDoc, {
        status: 'Ready for Pickup',
        updatedAt: new Date().toISOString(),
      });
      await createNotificationDoc(
        reqData.receiverId,
        'Food Ready for Pickup',
        'The donor marked your requested food as Ready for Pickup.',
        'request',
        requestId
      );
      return { request: { ...reqData, status: 'Ready for Pickup' as const } };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
    }
  },

  updateDonorDeliveryStatus: async (requestId: string, status: 'In Transit' | 'Delivered') => {
    const { db: firestore } = requireFirebase();
    try {
      const refDoc = doc(firestore, 'requests', requestId);
      const snap = await getDoc(refDoc);
      if (!snap.exists()) throw new Error('Request not found.');
      const reqData = snap.data() as FoodRequest;
      await updateDoc(refDoc, { status, updatedAt: new Date().toISOString() });
      await createNotificationDoc(
        reqData.receiverId,
        `Donor Delivery ${status}`,
        `Donor updated your delivery status to ${status}.`,
        'delivery',
        requestId
      );
      return { request: { ...reqData, status } };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
    }
  },

  confirmCollection: async (requestId: string) => {
    const { db: firestore } = requireFirebase();
    const now = new Date().toISOString();
    try {
      const reqRef = doc(firestore, 'requests', requestId);
      const impactId = makeId('imp');
      const result = await runTransaction(firestore, async (tx) => {
        const reqSnap = await tx.get(reqRef);
        if (!reqSnap.exists()) throw new Error('Request not found.');
        const reqData = reqSnap.data() as FoodRequest;
        if (reqData.fulfilmentMethod === 'volunteer_delivery') {
          throw new Error('Volunteer deliveries must be confirmed with Delivery OTP.');
        }

        const donRef = doc(firestore, 'donations', reqData.donationId);
        const donSnap = await tx.get(donRef);
        const donData = donSnap.exists() ? (donSnap.data() as Donation) : null;

        tx.update(reqRef, { status: 'Completed', updatedAt: now });
        if (donData && donData.availableQuantity === 0) {
          tx.update(donRef, { status: 'Completed', updatedAt: now });
        }

        tx.set(doc(firestore, 'impact_records', impactId), {
          impactId,
          donationId: reqData.donationId,
          requestId,
          donorId: reqData.donorId,
          receiverId: reqData.receiverId,
          quantityDistributed: reqData.allocatedQuantity || reqData.requestedQuantity,
          quantityUnit: donData?.quantityUnit || 'units',
          servingsDistributed: reqData.requestedServings,
          fulfilmentMethod: reqData.fulfilmentMethod,
          completedAt: now,
        });

        return reqData;
      });

      await Promise.all([
        createNotificationDoc(
          result.donorId,
          'Donation Completed — Share Feedback',
          'Collection has been confirmed by the NGO. Share your feedback!',
          'feedback',
          requestId
        ),
        createNotificationDoc(
          result.receiverId,
          'Collection Completed — Share Feedback',
          'Your food collection is complete. Please rate your experience!',
          'feedback',
          requestId
        ),
      ]);

      return { request: { ...result, status: 'Completed' as const } };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
    }
  },

  cancelRequest: async (requestId: string) => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'requests', requestId), {
        status: 'Cancelled',
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'requests', requestId));
      return { request: snap.data() as FoodRequest };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `requests/${requestId}`);
    }
  },

  // ===================== DELIVERIES & OTP =====================
  getDeliveries: async (): Promise<{ deliveries: DeliverySummary[] }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return { deliveries: [] };

    try {
      const userSnap = await getDoc(doc(firestore, 'users', uid));
      const user = userSnap.data() as UserProfile;
      const myFbSnap = await getDocs(
        query(collection(firestore, 'feedback'), where('userId', '==', uid))
      );
      const fbReqIds = new Set(myFbSnap.docs.map((d) => (d.data() as FeedbackItem).requestId));

      let list: DeliverySummary[] = [];
      if (user.role === 'admin') {
        const snap = await getDocs(
          query(collection(firestore, 'deliveries'), orderBy('createdAt', 'desc'))
        );
        list = snap.docs.map((d) => d.data() as DeliverySummary);
      } else if (user.role === 'volunteer') {
        const [mineSnap, openSnap] = await Promise.all([
          getDocs(query(collection(firestore, 'deliveries'), where('volunteerId', '==', uid))),
          user.verificationStatus === 'verified' && user.isAvailable
            ? getDocs(
                query(collection(firestore, 'deliveries'), where('deliveryStatus', '==', 'Pending'))
              )
            : Promise.resolve(null),
        ]);
        const map = new Map<string, DeliverySummary>();
        mineSnap.docs.forEach((d) => {
          const item = d.data() as DeliverySummary;
          map.set(item.deliveryId, item);
        });
        openSnap?.docs.forEach((d) => {
          const item = d.data() as DeliverySummary;
          if (!item.volunteerId) map.set(item.deliveryId, item);
        });
        list = sortByCreatedDesc(Array.from(map.values()));
      } else {
        const field = user.role === 'donor' ? 'donorId' : 'receiverId';
        const snap = await getDocs(
          query(collection(firestore, 'deliveries'), where(field, '==', uid))
        );
        list = sortByCreatedDesc(snap.docs.map((d) => d.data() as DeliverySummary));
      }

      return {
        deliveries: list.map((d) => ({
          ...d,
          hasFeedbackFromMe: fbReqIds.has(d.requestId),
        })),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'deliveries');
    }
  },

  acceptDelivery: async (deliveryId: string) => {
    const data = await callFirebaseFunction<{ deliveryId: string }, DeliverySummary>(
      'acceptDeliveryTask',
      { deliveryId }
    );
    return { delivery: data };
  },

  rejectDelivery: async (deliveryId: string) => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'deliveries', deliveryId), {
        volunteerId: null,
        volunteerName: null,
        pickupStatus: 'Pending',
        deliveryStatus: 'Pending',
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'deliveries', deliveryId));
      return { delivery: snap.data() as DeliverySummary };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `deliveries/${deliveryId}`);
    }
  },

  confirmPickupOtp: async (deliveryId: string, otp: string) => {
    const data = await callFirebaseFunction<{ deliveryId: string; otp: string }, DeliverySummary>(
      'confirmPickupWithOtp',
      { deliveryId, otp }
    );
    return { delivery: data };
  },

  updateDeliveryStatus: async (deliveryId: string, status: 'In Transit' | 'Delivered') => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'deliveries', deliveryId), {
        deliveryStatus: status,
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'deliveries', deliveryId));
      return { delivery: snap.data() as DeliverySummary };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `deliveries/${deliveryId}`);
    }
  },

  confirmDeliveryOtp: async (deliveryId: string, otp: string) => {
    const data = await callFirebaseFunction<{ deliveryId: string; otp: string }, DeliverySummary>(
      'confirmDeliveryWithOtp',
      { deliveryId, otp }
    );
    return { delivery: data };
  },

  // ===================== FEEDBACK & REPORTS =====================
  getMyFeedback: async (): Promise<{ feedback: FeedbackItem[] }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return { feedback: [] };
    const snap = await getDocs(
      query(collection(firestore, 'feedback'), where('userId', '==', uid))
    );
    return { feedback: sortByCreatedDesc(snap.docs.map((d) => d.data() as FeedbackItem)) };
  },

  submitFeedback: async (payload: {
    requestId: string;
    overallRating: number;
    foodQualityRating: number;
    communicationRating: number;
    deliveryRating: number;
    platformRating: number;
    category: FeedbackCategory;
    comment: string;
    imageUrl?: string;
  }): Promise<{ feedback: FeedbackItem }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required.');

    const [userSnap, reqSnap] = await Promise.all([
      getDoc(doc(firestore, 'users', uid)),
      getDoc(doc(firestore, 'requests', payload.requestId)),
    ]);
    if (!reqSnap.exists()) throw new Error('Completed transaction not found.');
    const user = userSnap.data() as UserProfile;
    const reqData = reqSnap.data() as FoodRequest;

    if (reqData.status !== 'Completed') {
      throw new Error('Feedback can only be submitted after transaction completion.');
    }

    const dupSnap = await getDocs(
      query(
        collection(firestore, 'feedback'),
        where('requestId', '==', payload.requestId),
        where('userId', '==', uid)
      )
    );
    if (!dupSnap.empty) {
      throw new Error('You have already submitted feedback for this transaction.');
    }

    const delSnap = await getDocs(
      query(collection(firestore, 'deliveries'), where('requestId', '==', payload.requestId))
    );
    const deliveryId = delSnap.empty ? undefined : delSnap.docs[0].id;

    const now = new Date();
    const feedbackId = makeId('fbk');
    const record: FeedbackItem = {
      feedbackId,
      userId: uid,
      userName: user.name,
      userOrganization: user.organizationName,
      userRole: user.role,
      donationId: reqData.donationId,
      requestId: payload.requestId,
      ...(deliveryId ? { deliveryId } : {}),
      overallRating: payload.overallRating,
      foodQualityRating: payload.foodQualityRating,
      communicationRating: payload.communicationRating,
      deliveryRating: payload.deliveryRating,
      platformRating: payload.platformRating,
      category: payload.category,
      comment: payload.comment.trim(),
      ...(payload.imageUrl ? { imageUrl: payload.imageUrl } : {}),
      verifiedTransaction: true,
      editableUntil: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
      resolutionStatus: payload.category === 'Complaint' ? 'Open' : 'Resolved',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    try {
      await setDoc(doc(firestore, 'feedback', feedbackId), record);
      return { feedback: record };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `feedback/${feedbackId}`);
    }
  },

  updateFeedback: async (id: string, payload: Partial<FeedbackItem>) => {
    const { db: firestore } = requireFirebase();
    try {
      await updateDoc(doc(firestore, 'feedback', id), {
        ...payload,
        updatedAt: new Date().toISOString(),
      });
      const snap = await getDoc(doc(firestore, 'feedback', id));
      return { feedback: snap.data() as FeedbackItem };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `feedback/${id}`);
    }
  },

  reportListing: async (payload: { donationId: string; reason: string; details: string }) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) throw new Error('Authentication required.');
    const [userSnap, donSnap] = await Promise.all([
      getDoc(doc(firestore, 'users', uid)),
      getDoc(doc(firestore, 'donations', payload.donationId)),
    ]);
    const user = userSnap.data() as UserProfile;
    const don = donSnap.data() as Donation;
    const reportId = makeId('rep');
    const now = new Date().toISOString();
    const report: ListingReport = {
      reportId,
      donationId: payload.donationId,
      foodName: don?.foodName || 'Food Listing',
      reporterId: uid,
      reporterName: user?.organizationName || user?.name || 'Member',
      reason: payload.reason,
      details: payload.details.trim(),
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };
    try {
      await setDoc(doc(firestore, 'reports', reportId), report);
      return { report };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
    }
  },

  // ===================== NOTIFICATIONS =====================
  getNotifications: async (): Promise<{ notifications: AppNotification[] }> => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return { notifications: [] };
    const snap = await getDocs(
      query(collection(firestore, 'notifications'), where('userId', '==', uid))
    );
    return { notifications: sortByCreatedDesc(snap.docs.map((d) => d.data() as AppNotification)) };
  },

  markNotificationRead: async (id: string) => {
    const { db: firestore } = requireFirebase();
    await updateDoc(doc(firestore, 'notifications', id), { isRead: true });
    return { ok: true };
  },

  markAllNotificationsRead: async () => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const uid = firebaseAuth.currentUser?.uid;
    if (!uid) return { ok: true };
    const snap = await getDocs(
      query(
        collection(firestore, 'notifications'),
        where('userId', '==', uid),
        where('isRead', '==', false)
      )
    );
    await Promise.all(snap.docs.map((d) => updateDoc(d.ref, { isRead: true })));
    return { ok: true };
  },

  // ===================== ADMIN =====================
  getAdminOverview: async () => {
    const { db: firestore } = requireFirebase();
    try {
      const [
        usersSnap,
        donationsSnap,
        requestsSnap,
        deliveriesSnap,
        feedbackSnap,
        reportsSnap,
        contactSnap,
        impactsSnap,
        logsSnap,
        settingsSnap,
      ] = await Promise.all([
        getDocs(collection(firestore, 'users')),
        getDocs(query(collection(firestore, 'donations'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'requests'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'deliveries'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'feedback'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'reports'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(firestore, 'contact_messages'), orderBy('createdAt', 'desc'))),
        getDocs(collection(firestore, 'impact_records')),
        getDocs(query(collection(firestore, 'admin_logs'), orderBy('createdAt', 'desc'), limit(100))),
        getDoc(doc(firestore, 'settings', 'platform')).catch(() => null),
      ]);

      return {
        users: usersSnap.docs.map((d) => d.data() as UserProfile),
        donations: donationsSnap.docs.map((d) => d.data() as Donation),
        requests: requestsSnap.docs.map((d) => d.data() as FoodRequest),
        deliveries: deliveriesSnap.docs.map((d) => d.data() as DeliverySummary),
        feedback: feedbackSnap.docs.map((d) => d.data() as FeedbackItem),
        reports: reportsSnap.docs.map((d) => d.data() as ListingReport),
        contactMessages: contactSnap.docs.map((d) => d.data() as ContactMessage),
        impactRecords: impactsSnap.docs.map((d) => d.data() as {
          impactId: string;
          quantityDistributed: number;
          servingsDistributed: number;
          fulfilmentMethod: FulfilmentMethod;
          completedAt: string;
        }),
        adminLogs: logsSnap.docs.map((d) => d.data() as AdminLog),
        settings: settingsSnap?.exists()
          ? (settingsSnap.data() as PlatformSettings)
          : DEFAULT_SETTINGS,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_overview');
    }
  },

  verifyUser: async (uid: string, status: VerificationStatus, note?: string) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const now = new Date().toISOString();
    await updateDoc(doc(firestore, 'users', uid), {
      verificationStatus: status,
      verificationNote: note || '',
      updatedAt: now,
    });
    await createNotificationDoc(
      uid,
      `Account Verification ${status === 'verified' ? 'Approved' : 'Updated'}`,
      `Your account verification status is now ${status}.${note ? ` Note: ${note}` : ''}`,
      'verification',
      uid
    );
    const logId = makeId('log');
    await setDoc(doc(firestore, 'admin_logs', logId), {
      logId,
      adminId: firebaseAuth.currentUser?.uid || '',
      adminEmail: firebaseAuth.currentUser?.email || '',
      action: `SET_VERIFICATION_${status.toUpperCase()}`,
      targetType: 'user',
      targetId: uid,
      details: note || `Verification updated to ${status}`,
      createdAt: now,
    });
    const snap = await getDoc(doc(firestore, 'users', uid));
    return { user: snap.data() as UserProfile };
  },

  suspendUser: async (uid: string, isSuspended: boolean, reason?: string) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const now = new Date().toISOString();
    await updateDoc(doc(firestore, 'users', uid), { isSuspended, updatedAt: now });
    await createNotificationDoc(
      uid,
      isSuspended ? 'Account Suspended' : 'Account Reinstated',
      isSuspended
        ? `Your account has been suspended.${reason ? ` Reason: ${reason}` : ''}`
        : 'Your account suspension has been lifted.',
      'system',
      uid
    );
    const logId = makeId('log');
    await setDoc(doc(firestore, 'admin_logs', logId), {
      logId,
      adminId: firebaseAuth.currentUser?.uid || '',
      adminEmail: firebaseAuth.currentUser?.email || '',
      action: isSuspended ? 'SUSPEND_USER' : 'REINSTATE_USER',
      targetType: 'user',
      targetId: uid,
      details: reason || '',
      createdAt: now,
    });
    const snap = await getDoc(doc(firestore, 'users', uid));
    return { user: snap.data() as UserProfile };
  },

  respondFeedback: async (
    feedbackId: string,
    adminResponse: string,
    resolutionStatus: ResolutionStatus
  ) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const now = new Date().toISOString();
    const fbRef = doc(firestore, 'feedback', feedbackId);
    const snapBefore = await getDoc(fbRef);
    const fb = snapBefore.data() as FeedbackItem;
    await updateDoc(fbRef, { adminResponse, resolutionStatus, updatedAt: now });
    if (fb) {
      await createNotificationDoc(
        fb.userId,
        'Administrator Responded to Feedback',
        `Status: ${resolutionStatus}. ${adminResponse}`,
        'feedback',
        feedbackId
      );
    }
    const logId = makeId('log');
    await setDoc(doc(firestore, 'admin_logs', logId), {
      logId,
      adminId: firebaseAuth.currentUser?.uid || '',
      adminEmail: firebaseAuth.currentUser?.email || '',
      action: 'RESPOND_FEEDBACK',
      targetType: 'feedback',
      targetId: feedbackId,
      details: `Marked ${resolutionStatus}`,
      createdAt: now,
    });
    const snapAfter = await getDoc(fbRef);
    return { feedback: snapAfter.data() as FeedbackItem };
  },

  resolveReport: async (
    reportId: string,
    status: 'Reviewed' | 'Action Taken' | 'Dismissed',
    adminNote?: string
  ) => {
    const { auth: firebaseAuth, db: firestore } = requireFirebase();
    const now = new Date().toISOString();
    await updateDoc(doc(firestore, 'reports', reportId), {
      status,
      adminNote: adminNote || '',
      updatedAt: now,
    });
    const logId = makeId('log');
    await setDoc(doc(firestore, 'admin_logs', logId), {
      logId,
      adminId: firebaseAuth.currentUser?.uid || '',
      adminEmail: firebaseAuth.currentUser?.email || '',
      action: 'RESOLVE_REPORT',
      targetType: 'report',
      targetId: reportId,
      details: `Status: ${status}`,
      createdAt: now,
    });
    const snap = await getDoc(doc(firestore, 'reports', reportId));
    return { report: snap.data() as ListingReport };
  },

  updateContactStatus: async (
    messageId: string,
    status: 'New' | 'Reviewed' | 'Responded',
    adminNote?: string
  ) => {
    const { db: firestore } = requireFirebase();
    await updateDoc(doc(firestore, 'contact_messages', messageId), {
      status,
      adminNote: adminNote || '',
    });
    const snap = await getDoc(doc(firestore, 'contact_messages', messageId));
    return { contactMessage: snap.data() as ContactMessage };
  },

  updateAdminSettings: async (payload: Partial<PlatformSettings>) => {
    const { db: firestore } = requireFirebase();
    const updatedAt = new Date().toISOString();
    await setDoc(doc(firestore, 'settings', 'platform'), { ...payload, updatedAt }, { merge: true });
    const snap = await getDoc(doc(firestore, 'settings', 'platform'));
    return { settings: snap.data() as PlatformSettings };
  },
};
