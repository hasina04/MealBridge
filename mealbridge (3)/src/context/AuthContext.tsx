import { getRedirectResult, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDocFromServer, onSnapshot } from 'firebase/firestore';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { formatAuthError } from '../firebase/authErrors';
import { auth, db, isFirebaseConfigured, persistenceReady } from '../firebase/config';
import { api, isRegistrationInProgress } from '../services/api';
import type { UserProfile } from '../types';

export interface PendingAuthUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  needsProfileSetup: boolean;
  pendingAuthUser: PendingAuthUser | null;
  authError: string | null;
  clearAuthError: () => void;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsProfileSetup, setNeedsProfileSetup] = useState(false);
  const [pendingAuthUser, setPendingAuthUser] = useState<PendingAuthUser | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const firebaseReady = isFirebaseConfigured();

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!firebaseReady || !auth) {
      setUser(null);
      setNeedsProfileSetup(false);
      setPendingAuthUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.getMe();
      if (res.user) {
        setUser(res.user);
        setNeedsProfileSetup(false);
        setPendingAuthUser(null);
      } else if (auth.currentUser) {
        setUser(null);
        setNeedsProfileSetup(true);
        setPendingAuthUser({
          uid: auth.currentUser.uid,
          email: auth.currentUser.email || '',
          displayName: auth.currentUser.displayName || '',
          emailVerified: auth.currentUser.emailVerified,
        });
      } else {
        setUser(null);
        setNeedsProfileSetup(false);
        setPendingAuthUser(null);
      }
      setAuthError(null);
    } catch (err) {
      setUser(null);
      setAuthError(formatAuthError(err, 'Failed to refresh your account profile.'));
    } finally {
      setLoading(false);
    }
  }, [firebaseReady]);

  useEffect(() => {
    if (!firebaseReady || !auth || !db) {
      setLoading(false);
      return;
    }

    const firebaseAuth = auth;
    const firestore = db;
    let cancelled = false;
    let unsubAuth: (() => void) | null = null;
    let unsubProfile: (() => void) | null = null;

    // Never allow loading spinner to remain stuck indefinitely
    const safetyTimer = setTimeout(() => {
      if (!cancelled) {
        setLoading(false);
      }
    }, 10000);

    void persistenceReady.finally(() => {
      if (cancelled) return;

      void getRedirectResult(firebaseAuth).catch((redirectErr) => {
        if (!cancelled) {
          setAuthError(formatAuthError(redirectErr, 'Google redirect sign-in failed.'));
        }
      });

      unsubAuth = onAuthStateChanged(firebaseAuth, (firebaseUser) => {
        if (unsubProfile) {
          unsubProfile();
          unsubProfile = null;
        }

        if (!firebaseUser) {
          clearTimeout(safetyTimer);
          setUser(null);
          setNeedsProfileSetup(false);
          setPendingAuthUser(null);
          setLoading(false);
          return;
        }

        let pendingAdminRedirect = false;
        try {
          pendingAdminRedirect = sessionStorage.getItem('mealbridge_pending_role') === 'admin';
        } catch {
          pendingAdminRedirect = false;
        }

        if (pendingAdminRedirect && !isRegistrationInProgress()) {
          void api
            .bootstrapAdminFromSession()
            .then(({ user: adminUser }) => {
              if (cancelled) return;
              clearTimeout(safetyTimer);
              setAuthError(null);
              setNeedsProfileSetup(false);
              setPendingAuthUser(null);
              setUser(adminUser);
              setLoading(false);
            })
            .catch((adminErr) => {
              if (cancelled) return;
              clearTimeout(safetyTimer);
              setUser(null);
              setNeedsProfileSetup(false);
              setPendingAuthUser(null);
              setAuthError(
                adminErr instanceof Error
                  ? adminErr.message
                  : 'This account does not have administrator privileges.'
              );
              setLoading(false);
            });
          return;
        }

        const userDocRef = doc(firestore, 'users', firebaseUser.uid);

        unsubProfile = onSnapshot(
          userDocRef,
          (snap) => {
            if (cancelled) return;

            if (snap.exists()) {
              clearTimeout(safetyTimer);
              const profile = snap.data() as UserProfile;
              if (profile.isSuspended) {
                void signOut(firebaseAuth);
                setUser(null);
                setNeedsProfileSetup(false);
                setPendingAuthUser(null);
                setAuthError('This account has been suspended by an administrator.');
              } else {
                setAuthError(null);
                setNeedsProfileSetup(false);
                setPendingAuthUser(null);
                setUser(profile);
              }
              setLoading(false);
              return;
            }

            // While registration is writing the Firestore user document, wait for the next snapshot
            if (isRegistrationInProgress()) {
              return;
            }

            // Verify on server once before routing to profile completion
            void getDocFromServer(userDocRef)
              .then((serverSnap) => {
                if (cancelled) return;
                clearTimeout(safetyTimer);
                if (serverSnap.exists()) {
                  const profile = serverSnap.data() as UserProfile;
                  if (profile.isSuspended) {
                    void signOut(firebaseAuth);
                    setUser(null);
                    setNeedsProfileSetup(false);
                    setPendingAuthUser(null);
                    setAuthError('This account has been suspended by an administrator.');
                  } else {
                    setAuthError(null);
                    setNeedsProfileSetup(false);
                    setPendingAuthUser(null);
                    setUser(profile);
                  }
                } else if (!isRegistrationInProgress()) {
                  setUser(null);
                  setAuthError(null);
                  setNeedsProfileSetup(true);
                  setPendingAuthUser({
                    uid: firebaseUser.uid,
                    email: firebaseUser.email || '',
                    displayName: firebaseUser.displayName || '',
                    emailVerified: firebaseUser.emailVerified,
                  });
                }
                setLoading(false);
              })
              .catch((serverErr) => {
                if (cancelled) return;
                clearTimeout(safetyTimer);
                setAuthError(
                  formatAuthError(serverErr, 'Could not load your profile from Firestore.')
                );
                setLoading(false);
              });
          },
          (err) => {
            if (cancelled) return;
            clearTimeout(safetyTimer);
            setAuthError(
              formatAuthError(err, 'Unable to synchronize your MEALBRIDGE user profile.')
            );
            setLoading(false);
          }
        );
      });
    });

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      if (unsubAuth) unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, [firebaseReady]);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setNeedsProfileSetup(false);
    setPendingAuthUser(null);
    setAuthError(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        firebaseReady,
        needsProfileSetup,
        pendingAuthUser,
        authError,
        clearAuthError,
        refreshUser,
        setUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
