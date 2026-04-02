import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import toast from 'react-hot-toast';
import { auth, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const [isLoggingIn, setIsLoggingIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (currentUser) {
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (!userDoc.exists()) {
            // Create user profile
            const isFirstUser = currentUser.email === 'YOUR_ADMIN_EMAIL@example.com';
            await setDoc(userDocRef, {
              name: currentUser.displayName || 'User',
              email: currentUser.email || `${currentUser.uid}@no-email.com`,
              role: isFirstUser ? 'admin' : 'customer',
              createdAt: serverTimestamp()
            });
            setIsAdmin(isFirstUser);
          } else {
            setIsAdmin(userDoc.data().role === 'admin');
          }
        } else {
          setIsAdmin(false);
        }
        setUser(currentUser);
      } catch (error) {
        console.error("Auth state change error:", error);
        toast.error("Error setting up user profile. Please try again.");
        setUser(null);
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const loginWithGoogle = async () => {
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    console.log("Starting Google login...");
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      console.log("Login successful, user:", result.user.email);
      toast.success('Logged in successfully!');
    } catch (error: any) {
      if (error.code === 'auth/cancelled-popup-request' || error.code === 'auth/popup-closed-by-user') {
        console.log('Login popup was closed or cancelled.');
      } else if (error.code === 'auth/network-request-failed') {
        console.error('Network error during login:', error);
        toast.error('Network error: Please check your internet connection, disable ad blockers, or ensure your VPN/Proxy is routing Google services correctly.', { duration: 6000 });
      } else {
        console.error('Login error:', error);
        toast.error(`Login failed: ${error.message}`);
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const logout = () => signOut(auth);

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, loginWithGoogle, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
