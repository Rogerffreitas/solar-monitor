import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import {
  User,
  onAuthStateChanged,
  signInWithCredential,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from "firebase/auth";
import {
  GoogleSignin,
  isSuccessResponse,
} from "@react-native-google-signin/google-signin";
import { auth } from "@/services/firebase";
type AuthValue = {
  user: User | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};
const Context = createContext<AuthValue | null>(null);
GoogleSignin.configure({
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
});
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(
    () =>
      onAuthStateChanged(auth, (u) => {
        setUser(u);
        setLoading(false);
      }),
    []
  );
  async function signInGoogle() {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await GoogleSignin.signIn();
    if (!isSuccessResponse(r) || !r.data.idToken)
      throw new Error("O Google não retornou um token de autenticação.");
    await signInWithCredential(
      auth,
      GoogleAuthProvider.credential(r.data.idToken)
    );
  }
  async function signOut() {
    try {
      await GoogleSignin.signOut();
    } finally {
      await firebaseSignOut(auth);
    }
  }
  return (
    <Context.Provider value={{ user, loading, signInGoogle, signOut }}>
      {children}
    </Context.Provider>
  );
}
export function useAuth() {
  const v = useContext(Context);
  if (!v) throw new Error("useAuth precisa estar dentro de AuthProvider");
  return v;
}
