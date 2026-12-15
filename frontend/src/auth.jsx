import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import { auth, googleProvider } from "./firebase.js";
import { login as backendLogin } from "./api.js";

const AuthContext = createContext(null);

// Firebase keeps the user signed in across reloads and refreshes the ID token
// (valid 1 hour) automatically; getToken() always returns a current one.
const getToken = async () => {
  if (!auth?.currentUser) throw Object.assign(new Error("Signed out"), { status: 401 });
  return auth.currentUser.getIdToken();
};

const toUser = (u, sessionId = null) =>
  u && {
    sessionId,
    id: u.uid,
    name: u.displayName || u.email?.split("@")[0],
    email: u.email,
    picture: u.photoURL,
    emailVerified: u.emailVerified,
    provider: u.providerData[0]?.providerId,
    getToken,
  };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!auth);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setReady(true);
        return;
      }
      // Firebase sign-in succeeded: register it with the backend (POST /auth/login).
      let sessionId = null;
      try {
        const data = await backendLogin(await u.getIdToken());
        sessionId = data.session_id;
      } catch (err) {
        console.error(err);
      }
      if (auth.currentUser?.uid !== u.uid) return; // signed out/switched meanwhile
      setUser(toUser(u, sessionId));
      setReady(true);
    });
  }, []);

  const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

  const signInWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);

  const signUpWithEmail = async (name, email, password) => {
    const { user: u } = await createUserWithEmailAndPassword(auth, email, password);
    if (name) {
      await updateProfile(u, { displayName: name });
      // New token carries the name; log in again so the backend stores it.
      const data = await backendLogin(await u.getIdToken(true)).catch((err) => console.error(err));
      setUser(toUser(u, data?.session_id ?? null));
    }
    sendEmailVerification(u).catch(() => {});
  };

  const resetPassword = (email) => sendPasswordResetEmail(auth, email);

  const logout = useCallback(() => auth && signOut(auth), []);

  return (
    <AuthContext.Provider value={{ user, ready, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

const ERRORS = {
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-not-found": "No account found with that email.",
  "auth/email-already-in-use": "An account with this email already exists. Try signing in.",
  "auth/invalid-email": "That email address doesn't look right.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
  "auth/popup-blocked": "Your browser blocked the Google popup. Allow popups for this site.",
  "auth/network-request-failed": "Network error. Check your connection.",
  "auth/account-exists-with-different-credential": "This email is registered with a different sign-in method.",
  "auth/operation-not-allowed": "This sign-in method isn't enabled in Firebase yet.",
  "auth/unauthorized-domain": "This domain isn't authorised in Firebase (Authentication → Settings → Authorized domains).",
};

export function authErrorMessage(err) {
  if (["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(err?.code)) return "";
  return ERRORS[err?.code] || err?.message || "Something went wrong. Please try again.";
}
