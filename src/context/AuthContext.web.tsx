import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { ReactNode } from "react";
import { auth } from "@/services/firebase";
import {
  Context,
  useAuth,
  useAuthState,
  validateSignedInUser,
} from "./AuthContext.shared";

export { useAuth };

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, deviceId, setDeviceId, loading } = useAuthState();

  async function signInGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, provider);
    const nextDeviceId = await validateSignedInUser(result.user);
    setUser(result.user);
    setDeviceId(nextDeviceId);
  }

  async function signOut() {
    await firebaseSignOut(auth);
    setUser(null);
    setDeviceId(null);
  }

  return (
    <Context.Provider
      value={{ user, deviceId, loading, signInGoogle, signOut }}
    >
      {children}
    </Context.Provider>
  );
}
