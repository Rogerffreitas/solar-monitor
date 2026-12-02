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
import { isAuthorized } from "@/services/authorization";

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

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (active) {
        setLoading(true);
      }

      try {
        if (!firebaseUser) {
          if (active) setUser(null);
          return;
        }

        const allowed = await isAuthorized(firebaseUser.email);

        if (!allowed) {
          await firebaseSignOut(auth);

          if (active) setUser(null);
          return;
        }

        if (active) {
          setUser(firebaseUser);
        }
      } catch (error) {
        console.error("Erro ao verificar autorização:", error);

        await firebaseSignOut(auth).catch(() => {});

        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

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

    const firebaseUser = userCredential.user;

    const allowed = await isAuthorized(firebaseUser.email);

    if (!allowed) {
      await firebaseSignOut(auth);
      await GoogleSignin.signOut().catch(() => {});

      throw new Error(
        "Acesso não autorizado. Seu e-mail não tem permissão para acessar o Solar Monitor."
      );
    }

    setUser(firebaseUser);
  }

  async function signOut() {
    try {
      await GoogleSignin.signOut();
    } finally {
      await firebaseSignOut(auth);
      setUser(null);
    }
  }

  return (
    <Context.Provider
      value={{
        user,
        loading,
        signInGoogle,
        signOut,
      }}
    >
      {children}
    </Context.Provider>
  );
}

export function useAuth() {
  const context = useContext(Context);

  if (!context) {
    throw new Error("useAuth precisa estar dentro de AuthProvider");
  }

  return context;
}
