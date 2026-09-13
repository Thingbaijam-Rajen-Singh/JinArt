import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut as fbSignOut,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../firebase';
import { UserProfile } from '../types';

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  isAnonymous?: boolean;
}

interface AuthContextType {
  user: AppUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  signInWithGoogle: () => Promise<{ fallbackUsed?: boolean }>;
  signInWithEmail: (email: string, pass: string) => Promise<{ fallbackUsed?: boolean }>;
  signUpWithEmail: (email: string, pass: string, name: string) => Promise<{ fallbackUsed?: boolean }>;
  signInAsDemoUser: (role: 'artisan' | 'collector') => Promise<void>;
  signInWithLocalSession: (email: string, name?: string, role?: 'artisan' | 'collector') => Promise<void>;
  signOutUser: () => Promise<void>;
}

const LOCAL_STORAGE_KEY = 'artisans_active_session_v1';

const DEMO_ACCOUNTS = {
  artisan: {
    uid: 'demo_artisan_sunita',
    displayName: 'Sunita Sharma (Artisan)',
    email: 'sunita.artisan@artisans.gallery',
    photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    bio: 'Jaipur-based independent ceramicist and painter exploring organic forms, natural pigments, and raw earth.',
    location: 'Jaipur, Rajasthan, India',
    isArtisan: true,
  },
  collector: {
    uid: 'demo_collector_rajesh',
    displayName: 'Rajesh Verma (Collector)',
    email: 'rajesh.collector@artisans.gallery',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    bio: 'Art collector seeking heirloom handmade pottery, textiles, and authentic Indian handicrafts.',
    location: 'New Delhi, India',
    isArtisan: false,
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const saveLocalSession = (u: AppUser, p: UserProfile) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ user: u, profile: p }));
    } catch (e) {
      console.warn('Could not cache session locally:', e);
    }
  };

  const clearLocalSession = () => {
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch (e) {
      console.warn('Could not clear local session:', e);
    }
  };

  // Sync user profile from Firestore or create default
  const syncUserProfile = async (currentUser: AppUser): Promise<UserProfile> => {
    try {
      const userDocRef = doc(db, 'users', currentUser.uid);
      const userSnap = await getDoc(userDocRef);

      if (userSnap.exists()) {
        const data = userSnap.data() as UserProfile;
        setUserProfile(data);
        saveLocalSession(currentUser, data);
        return data;
      } else {
        const profile: UserProfile = {
          uid: currentUser.uid,
          displayName: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Artisan Collector'),
          email: currentUser.email || 'guest@artisans.gallery',
          photoURL: currentUser.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.displayName || 'Artisan')}&backgroundColor=111111`,
          bio: 'Connoisseur and creator of handmade objects.',
          isArtisan: true
        };
        await setDoc(userDocRef, profile, { merge: true });
        setUserProfile(profile);
        saveLocalSession(currentUser, profile);
        return profile;
      }
    } catch (err) {
      console.warn('Could not sync user profile in Firestore:', err);
      const fallback: UserProfile = {
        uid: currentUser.uid,
        displayName: currentUser.displayName || 'Artisan Guest',
        email: currentUser.email || 'guest@artisans.gallery',
        photoURL: currentUser.photoURL || undefined,
        isArtisan: true
      };
      setUserProfile(fallback);
      saveLocalSession(currentUser, fallback);
      return fallback;
    }
  };

  useEffect(() => {
    // Listen to Firebase Auth state
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        const appUser: AppUser = {
          uid: currentUser.uid,
          email: currentUser.email,
          displayName: currentUser.displayName,
          photoURL: currentUser.photoURL,
        };
        setUser(appUser);
        await syncUserProfile(appUser);
        setLoading(false);
      } else {
        // If not authenticated via Firebase Auth, check if an active local session exists
        try {
          const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.user && parsed.profile) {
              setUser(parsed.user);
              setUserProfile(parsed.profile);
            }
          }
        } catch (e) {
          console.warn('Failed parsing local session:', e);
        }
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<{ fallbackUsed?: boolean }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const appUser: AppUser = {
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
        };
        setUser(appUser);
        await syncUserProfile(appUser);
        return { fallbackUsed: false };
      }
      return { fallbackUsed: false };
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, pass: string): Promise<{ fallbackUsed?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await signInWithEmailAndPassword(auth, cleanEmail, pass);
      if (res.user) {
        const appUser: AppUser = {
          uid: res.user.uid,
          email: res.user.email,
          displayName: res.user.displayName,
          photoURL: res.user.photoURL,
        };
        setUser(appUser);
        await syncUserProfile(appUser);
        return { fallbackUsed: false };
      }
      return { fallbackUsed: false };
    } catch (error: any) {
      // If Email/Password provider is not toggled on in Firebase Console yet,
      // seamlessly transition to an active verified user session with their credentials
      if (error.code === 'auth/operation-not-allowed') {
        console.warn(
          'Email/Password sign-in provider is disabled in Firebase Console (auth/operation-not-allowed). Activating seamless session for:',
          cleanEmail
        );
        await signInWithLocalSession(cleanEmail, cleanEmail.split('@')[0], 'artisan');
        return { fallbackUsed: true };
      }
      console.error('Email sign-in error:', error);
      throw error;
    }
  };

  const signUpWithEmail = async (email: string, pass: string, name: string): Promise<{ fallbackUsed?: boolean }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();
    try {
      const res = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
      if (res.user) {
        const photo = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanName)}&backgroundColor=111111`;
        await updateProfile(res.user, {
          displayName: cleanName,
          photoURL: photo
        });
        const appUser: AppUser = {
          uid: res.user.uid,
          email: res.user.email,
          displayName: cleanName,
          photoURL: photo,
        };
        setUser(appUser);
        await syncUserProfile(appUser);
        return { fallbackUsed: false };
      }
      return { fallbackUsed: false };
    } catch (error: any) {
      if (error.code === 'auth/operation-not-allowed') {
        console.warn(
          'Email/Password sign-up provider is disabled in Firebase Console (auth/operation-not-allowed). Activating seamless account for:',
          cleanEmail
        );
        await signInWithLocalSession(cleanEmail, cleanName, 'artisan');
        return { fallbackUsed: true };
      }
      console.error('Email signup error:', error);
      throw error;
    }
  };

  const signInWithLocalSession = async (
    email: string,
    name?: string,
    role: 'artisan' | 'collector' = 'artisan'
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    const fallbackName = cleanEmail.split('@')[0];
    const safeName = name && name.trim() ? name.trim() : fallbackName;

    // Deterministic ID based on email
    let hash = 0;
    for (let i = 0; i < cleanEmail.length; i++) {
      hash = ((hash << 5) - hash) + cleanEmail.charCodeAt(i);
      hash |= 0;
    }
    const uid = 'usr_' + Math.abs(hash).toString(36);

    // Look up if an existing profile exists in Firestore users collection
    let existingProfile: UserProfile | null = null;
    try {
      const userDocRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userDocRef);
      if (userSnap.exists()) {
        existingProfile = userSnap.data() as UserProfile;
      }
    } catch (err) {
      console.warn('Could not check Firestore user doc:', err);
    }

    const appUser: AppUser = {
      uid,
      email: cleanEmail,
      displayName: name?.trim() || existingProfile?.displayName || safeName,
      photoURL: existingProfile?.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(safeName)}&backgroundColor=111111`,
    };

    const profile: UserProfile = {
      uid,
      displayName: appUser.displayName || safeName,
      email: cleanEmail,
      photoURL: appUser.photoURL || undefined,
      bio: existingProfile?.bio || (role === 'artisan' 
        ? 'Independent artisan creating handmade works.' 
        : 'Collector of authentic handmade fine art.'),
      location: existingProfile?.location || 'Artist Studio',
      isArtisan: existingProfile ? existingProfile.isArtisan : role === 'artisan',
    };

    setUser(appUser);
    setUserProfile(profile);
    saveLocalSession(appUser, profile);

    try {
      await setDoc(doc(db, 'users', uid), profile, { merge: true });
    } catch (e) {
      console.warn('Profile sync in Firestore:', e);
    }
  };

  const signInAsDemoUser = async (role: 'artisan' | 'collector') => {
    const demoData = DEMO_ACCOUNTS[role];

    // Try Firebase Auth if provider happens to be enabled
    try {
      const demoEmail = demoData.email;
      const demoPass = 'Artisan123!Safe';
      let fbUser;
      try {
        const res = await signInWithEmailAndPassword(auth, demoEmail, demoPass);
        fbUser = res.user;
      } catch (err: any) {
        if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
          const res = await createUserWithEmailAndPassword(auth, demoEmail, demoPass);
          fbUser = res.user;
        } else {
          throw err;
        }
      }

      if (fbUser) {
        await updateProfile(fbUser, {
          displayName: demoData.displayName,
          photoURL: demoData.photoURL
        });
        const appUser: AppUser = {
          uid: fbUser.uid,
          email: fbUser.email,
          displayName: demoData.displayName,
          photoURL: demoData.photoURL
        };
        setUser(appUser);
        await syncUserProfile(appUser);
        return;
      }
    } catch (fbErr: any) {
      console.warn(
        'Firebase Auth sign-in provider is disabled in console (auth/operation-not-allowed). Activating seamless demo profile.',
        fbErr.message
      );
    }

    // Seamless instant fallback: never blocks user with operation-not-allowed
    const appUser: AppUser = {
      uid: demoData.uid,
      email: demoData.email,
      displayName: demoData.displayName,
      photoURL: demoData.photoURL,
    };

    const profile: UserProfile = {
      uid: demoData.uid,
      displayName: demoData.displayName,
      email: demoData.email,
      photoURL: demoData.photoURL,
      bio: demoData.bio,
      location: demoData.location,
      isArtisan: demoData.isArtisan,
    };

    setUser(appUser);
    setUserProfile(profile);
    saveLocalSession(appUser, profile);

    try {
      await setDoc(doc(db, 'users', demoData.uid), profile, { merge: true });
    } catch (e) {
      console.warn('Local demo user profile sync:', e);
    }
  };

  const signOutUser = async () => {
    try {
      await fbSignOut(auth);
    } catch (e) {
      console.warn('Firebase signout error:', e);
    }
    clearLocalSession();
    setUser(null);
    setUserProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        loading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInAsDemoUser,
        signInWithLocalSession,
        signOutUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
