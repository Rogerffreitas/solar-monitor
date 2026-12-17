import { get, ref } from "firebase/database";
import { database } from "@/services/firebase";

export type UserDeviceAccess = {
  authorized: boolean;
  deviceId: string | null;
};

/**
 * O UID do Firebase Authentication identifica o usuário.
 * Este registro é a única fonte de autorização e associação ao dispositivo.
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
