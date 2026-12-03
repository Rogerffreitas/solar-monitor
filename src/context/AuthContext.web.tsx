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
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
} from "firebase/auth";

import { auth } from "@/services/firebase";
import { isAuthorized } from "@/services/authorization";

type AuthValue = {
  user: User | null;
  diviceId: number | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const Context = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [diviceId, setDiviceId] = useState(null);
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
    const provider = new GoogleAuthProvider();

    provider.setCustomParameters({
      prompt: "select_account",
    });

    const result = await signInWithPopup(auth, provider);
    const firebaseUser = result.user;

    const allowed = await isAuthorized(firebaseUser.email);

    if (!allowed) {
      await firebaseSignOut(auth);

      throw new Error(
        "Acesso não autorizado. Seu e-mail não tem permissão para acessar o Solar Monitor."
      );
    }

    setUser(firebaseUser);
  }

  async function signOut() {
    await firebaseSignOut(auth);
    setUser(null);
  }

  return (
    <Context.Provider
      value={{
        diviceId,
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
