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
  signOut as firebaseSignOut,
} from "firebase/auth";
import { auth } from "@/services/firebase";
import { getUserDeviceAccess } from "@/services/authorization";

export type AuthValue = {
  user: User | null;
  deviceId: string | null;
  loading: boolean;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const Context = createContext<AuthValue | null>(null);

export function useAuth() {
  const context = useContext(Context);
  if (!context) {
    throw new Error("useAuth precisa estar dentro de AuthProvider");
  }
  return context;
}

export function useAuthState() {
  const [user, setUser] = useState<User | null>(null);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (active) setLoading(true);

      try {
        if (!firebaseUser) {
          if (active) {
            setUser(null);
            setDeviceId(null);
          }
          return;
        }

        const access = await getUserDeviceAccess(firebaseUser.uid);
        if (!access.authorized || !access.deviceId) {
          await firebaseSignOut(auth);
          if (active) {
            setUser(null);
            setDeviceId(null);
          }
          return;
        }

        if (active) {
          setUser(firebaseUser);
          setDeviceId(access.deviceId);
        }
      } catch (error) {
        console.error("Erro ao verificar acesso ao dispositivo:", error);
        await firebaseSignOut(auth).catch(() => {});
        if (active) {
          setUser(null);
          setDeviceId(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return { user, setUser, deviceId, setDeviceId, loading, setLoading };
}

export async function validateSignedInUser(user: User) {
  const access = await getUserDeviceAccess(user.uid);
  if (!access.authorized || !access.deviceId) {
    await firebaseSignOut(auth);
    throw new Error(
      "Acesso não autorizado. Seu usuário não está associado a um dispositivo no Solar Monitor."
    );
  }
  return access.deviceId;
}
