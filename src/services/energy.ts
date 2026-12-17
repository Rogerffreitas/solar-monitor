import { onValue, ref } from "firebase/database";
import { database } from "./firebase";

export type LiveMetrics = {
  potencia_ativa_kw?: number;
  tensao_v?: number;
  corrente_a?: number;
  fator_potencia?: number;
  last_update?: string;
};

export type PowerReading = {
  potencia?: number;
  tensao?: number;
  corrente?: number;
  fator_potencia?: number;
};

export type DailyEnergy = {
  energy_consumption?: number;
  energy_injected?: number;
  energy_metering?: number;
};

export type EnergySnapshot = {
  live: LiveMetrics | null;
  history: Record<string, DailyEnergy>;
  powerHistory: Record<string, Record<string, PowerReading>>;
  today: DailyEnergy | null;
};

export const emptyEnergySnapshot: EnergySnapshot = {
  live: null,
  history: {},
  powerHistory: {},
  today: null,
};

export function subscribeEnergy(
  deviceId: string,
  callback: (data: EnergySnapshot) => void,
  onError: (error: Error) => void
) {
  if (!deviceId) {
    callback(emptyEnergySnapshot);
    return () => {};
  }

  const root = ref(database, `devices/${deviceId}`);
  return onValue(
    root,
    (snapshot) => {
      const data = snapshot.val() ?? {};
      const daily = data["active-power"] ?? {};
      const history = Object.fromEntries(
        Object.entries(daily).map(([date, value]: [string, any]) => [
          date,
          {
            energy_consumption: finite(value?.energy_consumption),
            energy_injected: finite(value?.energy_injected),
            energy_metering: finite(value?.energy_metering),
          },
        ])
      );
      const live = data["monitoramento-energia"] ?? null;
      const powerHistory = data["power-history"] ?? {};
      const todayKey = Object.keys(daily).sort(
        (a, b) => parseDate(b) - parseDate(a)
      )[0];

      callback({
        live,
        history,
        powerHistory,
        today: todayKey ? daily[todayKey] : null,
      });
    },
    onError
  );
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function parseDate(value: string) {
  const [d, m, y] = value.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}
