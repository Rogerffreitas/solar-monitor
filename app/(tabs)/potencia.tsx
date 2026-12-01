import { useMemo, useState } from "react";
import { ScrollView, Text, View, Pressable, Platform } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { PowerReading } from "@/services/energy";
import { useEnergy } from "@/hooks/useEnergy";
import { styles } from "@/theme";

const BLUE = "#398CE8";
const ORANGE = "#F59E0B";
const MUTED = "#91A7BF";

type Metric = "potencia" | "tensao" | "corrente";

const metricOptions: { key: Metric; label: string }[] = [
  { key: "potencia", label: "Potência" },
  { key: "tensao", label: "Tensão" },
  { key: "corrente", label: "Corrente" },
];

const metricInfo = {
  potencia: { title: "POTÊNCIA", unit: "kW", digits: 3 },
  tensao: { title: "TENSÃO", unit: "V", digits: 1 },
  corrente: { title: "CORRENTE", unit: "A", digits: 3 },
};

type PlotPoint = {
  time: string;
  value: number;
  reading: PowerReading;
  x: number;
  y: number;
};

export default function PowerScreen() {
  const { powerHistory } = useEnergy();

  const dates = Object.keys(powerHistory ?? {}).sort(
    (a, b) => parseDate(a) - parseDate(b)
  );

  const [selected, setSelected] = useState("");
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(
    null
  );
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(
    null
  );
  const [metric, setMetric] = useState<Metric>("potencia");

  const date = selected || dates[dates.length - 1] || "";

  const readings = useMemo(
    () =>
      Object.entries(powerHistory?.[date] ?? {})
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([time, reading]) => ({ time, reading })),
    [powerHistory, date]
  );

  const chartReadings = useMemo(
    () =>
      readings.flatMap(({ time, reading }) => {
        const value = reading?.[metric];

        if (typeof value !== "number" || !Number.isFinite(value)) {
          return [];
        }

        return [{ time, reading, value }];
      }),
    [readings, metric]
  );

  const activeIndex =
    hoveredPointIndex !== null && hoveredPointIndex < chartReadings.length
      ? hoveredPointIndex
      : selectedPointIndex !== null && selectedPointIndex < chartReadings.length
      ? selectedPointIndex
      : chartReadings.length - 1;

  const activeReading = chartReadings[activeIndex];

  const maxAbs = Math.max(0.1, ...chartReadings.map((p) => Math.abs(p.value)));

  const chart = useMemo(
    () => makePlot(chartReadings, maxAbs, metric),
    [chartReadings, maxAbs, metric]
  );

  const info = metricInfo[metric];

  return (
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      <Text style={styles.eyebrow}>ANÁLISE EM TEMPO</Text>

      <Text style={styles.heading}>Histórico de potência</Text>

      <Text style={styles.muted}>
        Azul: consumo da rede • Laranja: injeção na rede.
      </Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 48, marginTop: 14 }}
      >
        <View style={styles.dateRow}>
          {dates.map((d) => (
            <Pressable
              key={d}
              onPress={() => {
                setSelected(d);
                setSelectedPointIndex(null);
                setHoveredPointIndex(null);
              }}
              style={[styles.dateChip, date === d && styles.periodActive]}
            >
              <Text
                style={[
                  styles.periodText,
                  date === d && styles.periodTextActive,
                ]}
              >
                {d}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Seleção da métrica */}
      <View
        style={{
          flexDirection: "row",
          gap: 8,
          marginTop: 16,
          flexWrap: "wrap",
        }}
      >
        {metricOptions.map((option) => (
          <Pressable
            key={option.key}
            onPress={() => {
              setMetric(option.key);
              setSelectedPointIndex(null);
              setHoveredPointIndex(null);
            }}
            style={{
              paddingVertical: 10,
              paddingHorizontal: 16,
              borderRadius: 12,
              backgroundColor: metric === option.key ? BLUE : "#172B42",
              borderWidth: 1,
              borderColor: metric === option.key ? BLUE : "#29425E",
            }}
          >
            <Text
              style={{
                color: "#F2F7FC",
                fontWeight: "700",
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Gráfico */}
      <View style={styles.chartCard}>
        <Text style={styles.cardLabel}>
          {info.title} ({info.unit})
        </Text>

        <View style={{ marginTop: 12 }}>
          {chartReadings.length > 0 ? (
            <Svg width="100%" height={245} viewBox="0 0 340 245">
              {chart.ticks.map((tick, i) => (
                <G key={i}>
                  <Line
                    x1="43"
                    x2="332"
                    y1={tick.y}
                    y2={tick.y}
                    stroke={tick.value === 0 ? "#D6E2EF" : "#29425E"}
                    strokeWidth={tick.value === 0 ? 1.5 : 1}
                    strokeDasharray={tick.value === 0 ? undefined : "3 4"}
                  />

                  <SvgText
                    x="37"
                    y={tick.y + 3}
                    fill={MUTED}
                    fontSize="9"
                    textAnchor="end"
                  >
                    {tick.value.toFixed(2)}
                  </SvgText>
                </G>
              ))}

              {chart.labels.map((label, i) => (
                <SvgText
                  key={i}
                  x={label.x}
                  y="237"
                  fill={MUTED}
                  fontSize="9"
                  textAnchor="middle"
                >
                  {label.text}
                </SvgText>
              ))}

              {chart.bluePaths.map((d, i) => (
                <Path
                  key={`b${i}`}
                  d={d}
                  fill="none"
                  stroke={BLUE}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {chart.orangePaths.map((d, i) => (
                <Path
                  key={`o${i}`}
                  d={d}
                  fill="none"
                  stroke={ORANGE}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* Pontos interativos */}
              {chart.points.map((p, i) => (
                <G key={i}>
                  <Circle
                    cx={p.x}
                    cy={p.y}
                    r="12"
                    fill="transparent"
                    {...(Platform.OS === "web"
                      ? ({
                          onClick: () => setSelectedPointIndex(i),
                          onMouseEnter: () => setHoveredPointIndex(i),
                          onMouseLeave: () => setHoveredPointIndex(null),
                          style: { cursor: "pointer" },
                        } as any)
                      : {
                          onPress: () => setSelectedPointIndex(i),
                        })}
                  />

                  {/* Ponto visual */}
                  <Circle
                    cx={p.x}
                    cy={p.y}
                    r={i === activeIndex ? 5 : 2.5}
                    fill={metric === "potencia" && p.value < 0 ? ORANGE : BLUE}
                    stroke={i === activeIndex ? "#F2F7FC" : "none"}
                    strokeWidth={i === activeIndex ? 1.5 : 0}
                    pointerEvents="none"
                  />
                </G>
              ))}
            </Svg>
          ) : (
            <Text style={styles.empty}>
              Sem pontos de {info.title.toLowerCase()} para esta data.
            </Text>
          )}
        </View>

        <Text style={styles.chartUnit}>
          Passe o mouse ou toque em um ponto para consultar os valores daquele
          instante.
          {metric === "potencia" ? " Linha zero = equilíbrio." : ""}
        </Text>
      </View>

      {/* Painel de leitura */}
      {activeReading && (
        <View style={styles.infoCard}>
          <Text style={styles.cardLabel}>
            LEITURA SELECIONADA • {activeReading.time}
          </Text>

          <Text
            style={[
              styles.infoValue,
              {
                color:
                  metric === "potencia" && activeReading.value < 0
                    ? ORANGE
                    : BLUE,
              },
            ]}
          >
            {activeReading.value > 0 && metric === "potencia" ? "+" : ""}
            {fmt(activeReading.value, info.digits)} {info.unit}
          </Text>

          {metric === "potencia" && (
            <Text style={styles.muted}>
              {activeReading.value < 0
                ? "Injetando energia na rede"
                : activeReading.value > 0
                ? "Consumindo energia da rede"
                : "Potência em equilíbrio"}
            </Text>
          )}

          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 18,
              marginTop: 16,
            }}
          >
            <Reading
              label="Tensão"
              value={fmt(activeReading.reading.tensao, 1)}
              unit="V"
            />

            <Reading
              label="Corrente"
              value={fmt(activeReading.reading.corrente, 3)}
              unit="A"
            />

            <Reading
              label="Fator de potência"
              value={fmt(activeReading.reading.fator_potencia, 3)}
              unit=""
            />
          </View>
        </View>
      )}

      <Text style={styles.footnote}>
        O sinal da potência é mantido. Valores negativos são desenhados em
        laranja e positivos em azul.
      </Text>
    </ScrollView>
  );
}

function Reading({
  label,
  value,
  unit,
}: {
  label: string;
  value: string;
  unit: string;
}) {
  return (
    <View style={{ minWidth: 82 }}>
      <Text style={styles.cardLabel}>{label.toUpperCase()}</Text>

      <Text
        style={{
          fontSize: 17,
          fontWeight: "700",
          color: "#F2F7FC",
          marginTop: 5,
        }}
      >
        {value} <Text style={{ fontSize: 11, color: MUTED }}>{unit}</Text>
      </Text>
    </View>
  );
}

function fmt(value?: number, digits = 2) {
  return typeof value === "number" && Number.isFinite(value)
    ? value.toFixed(digits).replace(".", ",")
    : "--";
}

function parseDate(value: string) {
  const [d, m, y] = value.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

// Divide a curva no cruzamento de zero para que cada trecho tenha a cor correta.
function makePlot(
  readings: { time: string; value: number; reading: PowerReading }[],
  maxAbs: number,
  metric: Metric
) {
  const left = 44;
  const right = 330;
  const top = 18;
  const bottom = 215;

  if (readings.length === 0) {
    return {
      points: [] as PlotPoint[],
      bluePaths: [] as string[],
      orangePaths: [] as string[],
      ticks: [] as { value: number; y: number }[],
      labels: [] as { x: number; text: string }[],
    };
  }

  const minValue = metric === "potencia" ? -maxAbs : 0;

  const maxValue =
    metric === "potencia"
      ? maxAbs
      : Math.max(0.1, ...readings.map((p) => p.value)) * 1.1;

  const xAt = (i: number) =>
    readings.length <= 1
      ? (left + right) / 2
      : left + (i / (readings.length - 1)) * (right - left);

  const yAt = (v: number) =>
    top + ((maxValue - v) / (maxValue - minValue)) * (bottom - top);

  const points: PlotPoint[] = readings.map((p, i) => ({
    ...p,
    x: xAt(i),
    y: yAt(p.value),
  }));

  const bluePaths: string[] = [];
  const orangePaths: string[] = [];

  if (metric !== "potencia") {
    bluePaths.push(
      points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ")
    );
  } else {
    let activeSign: number | undefined;
    let path = "";

    const finish = () => {
      if (path) {
        (activeSign === -1 ? orangePaths : bluePaths).push(path);
        path = "";
      }
    };

    const begin = (sign: number, x: number, y: number) => {
      activeSign = sign;
      path = `M ${x} ${y}`;
    };

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const sign = p.value < 0 ? -1 : 1;

      if (i === 0) {
        begin(sign, p.x, p.y);
        continue;
      }

      const prev = points[i - 1];
      const prevSign = prev.value < 0 ? -1 : 1;

      if (sign === prevSign) {
        if (!path) begin(sign, prev.x, prev.y);
        path += ` L ${p.x} ${p.y}`;
      } else {
        const ratio = prev.value / (prev.value - p.value);
        const crossX = prev.x + (p.x - prev.x) * ratio;
        const zeroY = yAt(0);

        if (!path) begin(prevSign, prev.x, prev.y);

        path += ` L ${crossX} ${zeroY}`;
        finish();

        begin(sign, crossX, zeroY);
        path += ` L ${p.x} ${p.y}`;
      }
    }

    finish();
  }

  const ticks = Array.from({ length: 5 }, (_, i) => {
    const value = minValue + ((maxValue - minValue) / 4) * i;
    return { value, y: yAt(value) };
  });

  const labelIndexes = [
    0,
    Math.floor((readings.length - 1) / 2),
    readings.length - 1,
  ].filter((v, i, a) => a.indexOf(v) === i);

  const labels = labelIndexes.map((index) => ({
    x: xAt(index),
    text: readings[index].time,
  }));

  return { points, bluePaths, orangePaths, ticks, labels };
}
