import { ReactNode } from "react";
import { signOut as firebaseSignOut } from "firebase/auth";
import { auth } from "@/services/firebase";
import {
  Context,
  useAuth,
  useAuthState,
} from "./AuthContext.shared";

export { useAuth };

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, deviceId, setDeviceId, loading } = useAuthState();

  async function signInGoogle(): Promise<void> {
    throw new Error("Login Google não implementado para esta plataforma.");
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
