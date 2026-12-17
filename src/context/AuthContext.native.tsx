import {
  GoogleAuthProvider,
  signInWithCredential,
  signOut as firebaseSignOut,
} from "firebase/auth";
import { ReactNode } from "react";
import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";
import { auth } from "@/services/firebase";
import {
  Context,
  useAuth,
  useAuthState,
  validateSignedInUser,
} from "./AuthContext.shared";

export { useAuth };

GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, setUser, deviceId, setDeviceId, loading } = useAuthState();

  async function signInGoogle() {
    await GoogleSignin.hasPlayServices({
      showPlayServicesUpdateDialog: true,
    });
    const result = await GoogleSignin.signIn();
    if (!isSuccessResponse(result) || !result.data.idToken) {
      throw new Error("O Google não retornou um token de autenticação.");
    }

    const credential = GoogleAuthProvider.credential(result.data.idToken);
    const userCredential = await signInWithCredential(auth, credential);
    try {
      const nextDeviceId = await validateSignedInUser(userCredential.user);
      setUser(userCredential.user);
      setDeviceId(nextDeviceId);
    } catch (error) {
      await GoogleSignin.signOut().catch(() => {});
      throw error;
    }
  }

  async function signOut() {
    try {
      await GoogleSignin.signOut();
    } finally {
      await firebaseSignOut(auth);
      setUser(null);
      setDeviceId(null);
    }
  }

  return (
    <Context.Provider
      value={{ user, deviceId, loading, signInGoogle, signOut }}
    >
      {children}
    </Context.Provider>
  );
}
