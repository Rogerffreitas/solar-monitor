import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  emptyEnergySnapshot,
  EnergySnapshot,
  subscribeEnergy,
} from "@/services/energy";

export function useEnergy() {
  const { deviceId } = useAuth();
  const [data, setData] = useState<EnergySnapshot>(emptyEnergySnapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);

  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    setData(emptyEnergySnapshot);

    if (!deviceId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeEnergy(
      deviceId,
      (snapshot) => {
        setData(snapshot);
        setLoading(false);
        setError("");
      },
      (cause) => {
        setError(cause.message);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, [deviceId, revision]);

  return { ...data, loading, error, refresh, deviceId };
}
