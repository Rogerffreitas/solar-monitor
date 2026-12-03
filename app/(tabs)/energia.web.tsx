import { useMemo, useState } from "react";
import {
  ScrollView,
  Text,
  View,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { useEnergy } from "@/hooks/useEnergy";
import { styles } from "@/theme";
type Period = "dia" | "semana" | "mes";
type Row = { label: string; consumo: number; injetada: number };
export default function EnergyScreen() {
  const [period, setPeriod] = useState<Period>("dia");
  const { history } = useEnergy();
  const { width } = useWindowDimensions();
  const rows = useMemo(() => aggregate(history, period), [history, period]);
  const maxValue = Math.max(1, ...rows.flatMap((r) => [r.consumo, r.injetada]));
  const chartWidth = Math.max(260, Math.min(width - 72, 900));
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={[
        styles.content,
        { alignSelf: "center", width: "100%", maxWidth: 1040 },
      ]}
    >
      <Text style={styles.eyebrow}>DESEMPENHO</Text>
      <Text style={styles.heading}>Histórico de energia</Text>
      <Text style={styles.muted}>
        Compare o consumo com a energia injetada.
      </Text>
      <View style={[styles.periodRow, { maxWidth: 440 }]}>
        {(["dia", "semana", "mes"] as Period[]).map((p) => (
          <Pressable
            key={p}
            onPress={() => setPeriod(p)}
            style={[styles.periodButton, period === p && styles.periodActive]}
          >
            <Text
              style={[
                styles.periodText,
                period === p && styles.periodTextActive,
              ]}
            >
              {p === "dia" ? "Dia" : p === "semana" ? "Semana" : "Mês"}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.chartCard, { maxWidth: 940 }]}>
        <View style={styles.legendRow}>
          <Legend color="#F5B942" text="Consumo" />
          <Legend color="#36D399" text="Injetada" />
        </View>
        {rows.length ? (
          <View style={{ width: chartWidth, maxWidth: "100%", gap: 16 }}>
            {rows.map((r, i) => (
              <View key={r.label + i} style={{ gap: 7 }}>
                <Text style={{ color: "#A9BCD1", fontSize: 11 }}>
                  {r.label}
                </Text>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <View
                    style={{
                      height: 13,
                      width: Math.max(
                        2,
                        (r.consumo / maxValue) * (chartWidth - 92)
                      ),
                      maxWidth: "85%",
                      backgroundColor: "#F5B942",
                      borderRadius: 4,
                    }}
                  />
                  <Text style={{ color: "#F5B942", fontSize: 11 }}>
                    {r.consumo.toFixed(2)}
                  </Text>
                </View>
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <View
                    style={{
                      height: 13,
                      width: Math.max(
                        2,
                        (r.injetada / maxValue) * (chartWidth - 92)
                      ),
                      maxWidth: "85%",
                      backgroundColor: "#36D399",
                      borderRadius: 4,
                    }}
                  />
                  <Text style={{ color: "#36D399", fontSize: 11 }}>
                    {r.injetada.toFixed(2)}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>
            Ainda não há histórico suficiente para este período.
          </Text>
        )}
        <Text style={styles.chartUnit}>Energia (kWh)</Text>
      </View>
      {rows.map((r, i) => (
        <View
          style={[
            styles.historyRow,
            { maxWidth: 940, gap: 8, flexWrap: "wrap" },
          ]}
          key={r.label + i}
        >
          <Text style={styles.historyDate}>{r.label}</Text>
          <Text style={{ color: "#F5B942" }}>
            Consumo: {r.consumo.toFixed(2)} kWh
          </Text>
          <Text style={{ color: "#36D399" }}>
            Injetada: {r.injetada.toFixed(2)} kWh
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}
function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={styles.legendItem}>
      <View
        style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }}
      />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}
function aggregate(h: Record<string, any>, p: Period): Row[] {
  const entries = Object.entries(h ?? {}).sort(
    ([a], [b]) => date(a) - date(b)
  ) as [string, any][];
  if (p === "dia")
    return entries
      .slice(-7)
      .map(([d, v]) => ({
        label: d.slice(0, 5),
        consumo: num(v.energy_consumption),
        injetada: num(v.energy_injected),
      }));
  const groups = new Map<string, Row>();
  for (const [d, v] of entries) {
    const x = new Date(date(d));
    if (p === "semana") x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    const key =
      p === "semana"
        ? x.getFullYear() + "-" + x.getMonth() + "-" + x.getDate()
        : x.getFullYear() + "-" + x.getMonth();
    const label =
      p === "semana"
        ? x.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
        : x.toLocaleDateString("pt-BR", { month: "2-digit", year: "numeric" });
    const item = groups.get(key) ?? { label, consumo: 0, injetada: 0 };
    item.consumo += num(v.energy_consumption);
    item.injetada += num(v.energy_injected);
    groups.set(key, item);
  }
  return [...groups.values()].slice(p === "semana" ? -8 : -12);
}
function date(s: string) {
  const [d, m, y] = s.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}
function num(v: unknown) {
  return typeof v === "number" && Number.isFinite(v) ? v : 0;
}
