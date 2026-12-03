import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { getOrProvisionUserProfile, updateOwnProfileName } from '../services/userService';
import type { UserProfile } from '../types/academic';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  loginWithGoogle: (rememberMe: boolean) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function mapFirebaseAuthError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Authentication failed. Please try again.';
  }

  const code = 'code' in error ? String((error as { code?: string }).code) : '';
  const message = 'message' in error ? String((error as { message?: string }).message) : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Enter a valid institutional email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the SmartEdu administrator.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email address or password. Please verify your credentials.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Please wait a few minutes and try again.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method). Enable it there or sign in with Google.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In window was closed before completing authentication.';
    case 'auth/popup-blocked':
      return 'Sign-In popup was blocked by your browser. Please allow popups for this site.';
    case 'auth/unauthorized-domain':
      return 'This preview domain is not yet authorized in Firebase Auth settings. Check Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase Authentication. Check your connection.';
    default:
      return message || 'Authentication failed. Please try again.';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadProfileForUser = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const resolved = await getOrProvisionUserProfile(user);
      setProfile(resolved);
      setAuthError(null);
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Unable to retrieve your user role from Firestore.';
      setAuthError(msg);
      setProfile(null);
      await signOut(auth).catch(() => undefined);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      void loadProfileForUser(user);
    });
    return () => unsubscribe();
  }, [loadProfileForUser]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const loginWithEmail = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      setAuthError(null);
      setLoading(true);
      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (error) {
        setLoading(false);
        const friendly = mapFirebaseAuthError(error);
        setAuthError(friendly);
        throw new Error(friendly);
      }
    },
    []
  );

  const loginWithGoogle = useCallback(async (rememberMe: boolean) => {
    setAuthError(null);
    setLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setLoading(false);
      const friendly = mapFirebaseAuthError(error);
      setAuthError(friendly);
      throw new Error(friendly);
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      const friendly = mapFirebaseAuthError(error);
      throw new Error(friendly);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
    setProfile(null);
    setFirebaseUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadProfileForUser(auth.currentUser);
    }
  }, [loadProfileForUser]);

  const updateDisplayName = useCallback(
    async (name: string) => {
      if (!firebaseUser) return;
      await updateOwnProfileName(firebaseUser.uid, name);
      await loadProfileForUser(firebaseUser);
    },
    [firebaseUser, loadProfileForUser]
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        authError,
        clearAuthError,
        loginWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        refreshProfile,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
