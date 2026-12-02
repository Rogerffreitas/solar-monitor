import { get, ref } from "firebase/database";
import { database } from "@/services/firebase";

// Converte o e-mail em uma chave aceita pelo Realtime Database.
export function emailToKey(email: string): string {
  return email.toLowerCase().trim().replace(/\./g, ",");
}

// Consulta se o usuário está autorizado.
export async function isAuthorized(email: string | null): Promise<boolean> {
  if (!email) {
    return false;
  }

  const emailKey = emailToKey(email);

  const snapshot = await get(ref(database, `authorized-users/${emailKey}`));

  return snapshot.val() === true;
}
