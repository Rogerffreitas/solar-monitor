import { useCallback, useEffect, useState } from "react";
import { EnergySnapshot, subscribeEnergy } from "@/services/energy";
const empty: EnergySnapshot = {
  live: null,
  history: {},
  powerHistory: {},
  today: null,
};
export function useEnergy() {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => {
    setLoading(true);
    setError("");
    setRevision((v) => v + 1);
  }, []);
  useEffect(() => {
    const off = subscribeEnergy(
      (s) => {
        setData(s);
        setLoading(false);
        setError("");
      },
      (e) => {
        setError(e.message);
        setLoading(false);
      }
    );
    return off;
  }, [revision]);
  return { ...data, loading, error, refresh };
}
