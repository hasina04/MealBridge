export function validateEmailFormat(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return 'Please enter a valid email address (for example, name@organization.org).';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function formatAuthError(
  err: unknown,
  fallback = 'Authentication failed. Please try again.'
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const normalized = `${code} ${rawMessage}`.toLowerCase();

  if (
    normalized.includes('auth/api-key-not-valid') ||
    normalized.includes('auth/invalid-api-key') ||
    normalized.includes('api_key_invalid')
  ) {
    return 'Firebase API key is invalid or restricted. Check the Web App API key in firebase-applet-config.json or .env.';
  }

  if (
    normalized.includes('auth/configuration-not-found') ||
    normalized.includes('auth/operation-not-allowed') ||
    normalized.includes('configuration_not_found') ||
    normalized.includes('operation_not_allowed')
  ) {
    return 'This sign-in method is not enabled for this Firebase project. Verify Email/Password and Google providers under Firebase Console -> Authentication -> Sign-in method.';
  }

  if (normalized.includes('auth/unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Authentication. Add it under Firebase Console -> Authentication -> Settings -> Authorized domains.`;
  }

  if (
    normalized.includes('auth/invalid-credential') ||
    normalized.includes('auth/wrong-password') ||
    normalized.includes('auth/user-not-found') ||
    normalized.includes('auth/invalid-login-credentials') ||
    normalized.includes('invalid_login_credentials')
  ) {
    return 'Incorrect email or password. Please verify your credentials or use "Forgot password?" to reset.';
  }

  if (normalized.includes('auth/email-already-in-use')) {
    return 'An account with this email address is already registered. Please sign in or reset your password.';
  }

  if (normalized.includes('auth/invalid-email')) {
    return 'The email address format is invalid. Please check and try again.';
  }

  if (normalized.includes('auth/weak-password')) {
    return 'Password is too weak. Use at least 8 characters with letters and numbers.';
  }

  if (normalized.includes('auth/user-disabled')) {
    return 'This account has been disabled. Please contact a MEALBRIDGE administrator.';
  }

  if (normalized.includes('auth/too-many-requests')) {
    return 'Too many attempts detected. Please wait a few minutes or reset your password before trying again.';
  }

  if (normalized.includes('auth/network-request-failed')) {
    return 'Network error reaching Firebase Authentication. Check your connection and try again.';
  }

  if (normalized.includes('auth/expired-action-code')) {
    return 'This password reset link has expired. Please request a new reset email.';
  }

  if (normalized.includes('auth/invalid-action-code')) {
    return 'This password reset link is invalid or has already been used. Request a new reset email.';
  }

  if (
    normalized.includes('auth/popup-closed-by-user') ||
    normalized.includes('auth/cancelled-popup-request')
  ) {
    return 'Google sign-in popup was closed before completing authentication. Please try again.';
  }

  if (normalized.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google sign-in popup. Allow popups for this site or wait for redirect sign-in.';
  }

  if (normalized.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email address using Email/Password sign-in. Please sign in with your email and password.';
  }

  if (normalized.includes('auth/credential-already-in-use')) {
    return 'This Google account is already associated with another MEALBRIDGE user.';
  }

  if (normalized.includes('auth/operation-not-supported-in-this-environment')) {
    return 'Popup authentication is not supported in this browser context. Redirecting to Google Sign-In...';
  }

  if (normalized.includes('auth/requires-recent-login')) {
    return 'For security, please sign out and sign back in before completing this action.';
  }

  if (normalized.includes('client is offline') || normalized.includes('unavailable')) {
    return 'Cannot reach Firebase services right now. Check your internet connection and retry.';
  }

  if (normalized.includes('permission-denied')) {
    return 'Permission denied while accessing your user profile. Verify Firestore security rules for your account.';
  }

  if (rawMessage && !rawMessage.startsWith('Firebase:')) {
    return rawMessage;
  }

  return fallback;
}
