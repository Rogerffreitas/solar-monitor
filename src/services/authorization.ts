import { get, ref } from "firebase/database";
import { database } from "@/services/firebase";

export type UserDeviceAccess = {
  authorized: boolean;
  deviceId: string | null;
};

export function emailToKey(email: string): string {
  return email.toLowerCase().trim().replace(/\./g, ",");
}

/**
 * A associação por UID é a fonte usada pelo app e pelas Database Rules.
 * O nó authorized-users continua sendo o cadastro administrativo por e-mail.
 */
export async function getUserDeviceAccess(
  uid: string
): Promise<UserDeviceAccess> {
  const snapshot = await get(ref(database, `user-device-access/${uid}`));
  const value = snapshot.val();

  if (
    !value ||
    value.authorized !== true ||
    typeof value.device_id !== "string" ||
    value.device_id.trim().length === 0
  ) {
    return { authorized: false, deviceId: null };
  }

  return {
    authorized: true,
    deviceId: value.device_id.trim(),
  };
}
