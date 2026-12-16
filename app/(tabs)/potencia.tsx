import { useMemo, useState } from "react";
import {
  ScrollView,
  Text,
  View,
  Pressable,
  Platform,
  PanResponder,
} from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";
import { PowerReading } from "@/services/energy";
import { useEnergy } from "@/hooks/useEnergy";
import { styles } from "@/theme";

const BLUE = "#398CE8";
const ORANGE = "#F59E0B";
const MUTED = "#91A7BF";
const ZOOM_LEVELS = [24, 20, 16, 12, 8, 6, 4, 3, 2, 1];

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
  const [hoursVisible, setHoursVisible] = useState(24);
  const [windowStartMinutes, setWindowStartMinutes] = useState(0);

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
      readings
        .flatMap(({ time, reading }) => {
          const value = reading?.[metric];

          if (typeof value !== "number" || !Number.isFinite(value)) {
            return [];
          }

          return [{ time, reading, value }];
        })
        .filter(({ time }) => {
          const minutes = timeToMinutes(time);
          return (
            minutes !== null &&
            minutes >= windowStartMinutes &&
            minutes <= windowStartMinutes + hoursVisible * 60
          );
        }),
    [readings, metric, hoursVisible, windowStartMinutes]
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
    () =>
      makePlot(chartReadings, maxAbs, metric, windowStartMinutes, hoursVisible),
    [chartReadings, maxAbs, metric, windowStartMinutes, hoursVisible]
  );

  const info = metricInfo[metric];

  const moveWindow = (hours: number) => {
    setWindowStartMinutes((current) =>
      clamp(current + hours * 60, 0, 1440 - hoursVisible * 60)
    );
    setSelectedPointIndex(null);
    setHoveredPointIndex(null);
  };

  const changeZoom = (direction: "in" | "out") => {
    const currentIndex = ZOOM_LEVELS.indexOf(hoursVisible);
    const nextIndex = clamp(
      currentIndex + (direction === "in" ? 1 : -1),
      0,
      ZOOM_LEVELS.length - 1
    );
    const nextHours = ZOOM_LEVELS[nextIndex];
    const center = windowStartMinutes + (hoursVisible * 60) / 2;

    setHoursVisible(nextHours);
    setWindowStartMinutes(
      clamp(center - (nextHours * 60) / 2, 0, 1440 - nextHours * 60)
    );
    setSelectedPointIndex(null);
    setHoveredPointIndex(null);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          Math.abs(gesture.dx) > 12 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx < -30) moveWindow(1);
          if (gesture.dx > 30) moveWindow(-1);
        },
      }),
    [hoursVisible, windowStartMinutes]
  );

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

      {/* Controles de zoom e navegação do período */}
      <View
        style={{
          marginTop: 10,
          padding: 10,
          borderRadius: 14,
          backgroundColor: "#10243A",
          borderWidth: 1,
          borderColor: "#29425E",
          gap: 12,
          marginBottom: 10,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <View>
            <Text style={styles.cardLabel}>PERÍODO VISÍVEL</Text>
            <Text
              style={{
                color: "#F2F7FC",
                fontSize: 18,
                fontWeight: "700",
                marginTop: 4,
              }}
            >
              {formatClock(windowStartMinutes)} —{" "}
              {formatClock(windowStartMinutes + hoursVisible * 60)}
            </Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable
              accessibilityLabel="Afastar zoom"
              disabled={hoursVisible === 24}
              onPress={() => changeZoom("out")}
              style={{
                padding: 10,
                borderRadius: 10,
                backgroundColor: hoursVisible === 24 ? "#20364D" : "#29425E",
                opacity: hoursVisible === 24 ? 0.45 : 1,
              }}
            >
              <Text
                style={{ color: "#F2F7FC", fontSize: 20, fontWeight: "700" }}
              >
                −
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Aproximar zoom"
              disabled={hoursVisible === 1}
              onPress={() => changeZoom("in")}
              style={{
                padding: 10,
                borderRadius: 10,
                backgroundColor: hoursVisible === 1 ? "#20364D" : BLUE,
                opacity: hoursVisible === 1 ? 0.45 : 1,
              }}
            >
              <Text
                style={{ color: "#F2F7FC", fontSize: 20, fontWeight: "700" }}
              >
                +
              </Text>
            </Pressable>
          </View>
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <Pressable
            accessibilityLabel="Voltar uma hora"
            disabled={windowStartMinutes <= 0}
            onPress={() => moveWindow(-1)}
            style={{
              paddingVertical: 9,
              paddingHorizontal: 13,
              borderRadius: 10,
              backgroundColor: "#20364D",
              opacity: windowStartMinutes <= 0 ? 0.4 : 1,
            }}
          >
            <Text style={{ color: "#F2F7FC", fontWeight: "700" }}>
              ‹ 1 hora
            </Text>
          </Pressable>
          <Text
            style={{ color: MUTED, fontSize: 12, textAlign: "center", flex: 1 }}
          >
            {hoursVisible} {hoursVisible === 1 ? "hora" : "horas"} no gráfico
          </Text>
          <Pressable
            accessibilityLabel="Avançar uma hora"
            disabled={windowStartMinutes + hoursVisible * 60 >= 1440}
            onPress={() => moveWindow(1)}
            style={{
              paddingVertical: 9,
              paddingHorizontal: 13,
              borderRadius: 10,
              backgroundColor: "#20364D",
              opacity: windowStartMinutes + hoursVisible * 60 >= 1440 ? 0.4 : 1,
            }}
          >
            <Text style={{ color: "#F2F7FC", fontWeight: "700" }}>
              1 hora ›
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Gráfico */}
      <View style={styles.chartCard}>
        <Text style={styles.cardLabel}>
          {info.title} ({info.unit})
        </Text>

        <View style={{ marginTop: 12 }} {...panResponder.panHandlers}>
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

              {chart.blueAreaPaths.map((d, i) => (
                <Path
                  key={`ba${i}`}
                  d={d}
                  fill={BLUE}
                  fillOpacity={0.18}
                  stroke="none"
                />
              ))}

              {chart.orangeAreaPaths.map((d, i) => (
                <Path
                  key={`oa${i}`}
                  d={d}
                  fill={ORANGE}
                  fillOpacity={0.18}
                  stroke="none"
                />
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

              {/* Cursor do horário selecionado; a curva não exibe marcadores. */}
              {activeIndex >= 0 && chart.points[activeIndex] && (
                <Line
                  x1={chart.points[activeIndex].x}
                  x2={chart.points[activeIndex].x}
                  y1={18}
                  y2={215}
                  stroke="#F2F7FC"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                  opacity={0.75}
                  pointerEvents="none"
                />
              )}

              {/* Áreas de toque invisíveis para selecionar o horário mais próximo. */}
              {chart.points.map((p, i) => (
                <Circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="18"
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
              ))}
            </Svg>
          ) : (
            <Text style={styles.empty}>
              Sem pontos de {info.title.toLowerCase()} para esta data.
            </Text>
          )}
        </View>

        <Text style={styles.chartUnit}>
          Clique ou toque próximo à curva para consultar os valores daquele
          horário.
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

function timeToMinutes(value: string): number | null {
  const match = value.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
}

function formatClock(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
    2,
    "0"
  )}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// Divide a curva no cruzamento de zero para que cada trecho tenha a cor correta.
function makePlot(
  readings: { time: string; value: number; reading: PowerReading }[],
  maxAbs: number,
  metric: Metric,
  windowStartMinutes: number,
  windowHours: number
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
      blueAreaPaths: [] as string[],
      orangeAreaPaths: [] as string[],
      ticks: [] as { value: number; y: number }[],
      labels: [] as { x: number; text: string }[],
    };
  }

  const minValue = metric === "potencia" ? -maxAbs : 0;

  const maxValue =
    metric === "potencia"
      ? maxAbs
      : Math.max(0.1, ...readings.map((p) => p.value)) * 1.1;

  const xAt = (time: string) => {
    const minutes = timeToMinutes(time) ?? windowStartMinutes;
    const progress = clamp(
      (minutes - windowStartMinutes) / (windowHours * 60),
      0,
      1
    );
    return left + progress * (right - left);
  };

  const yAt = (v: number) =>
    top + ((maxValue - v) / (maxValue - minValue)) * (bottom - top);

  const points: PlotPoint[] = readings.map((p) => ({
    ...p,
    x: xAt(p.time),
    y: yAt(p.value),
  }));

  const bluePaths: string[] = [];
  const orangePaths: string[] = [];
  const blueAreaPaths: string[] = [];
  const orangeAreaPaths: string[] = [];

  if (metric !== "potencia") {
    const line = points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");
    bluePaths.push(line);
    if (points.length > 1) {
      blueAreaPaths.push(
        `${line} L ${points[points.length - 1].x} ${bottom} L ${points[0].x} ${bottom} Z`
      );
    }
  } else {
    let activeSign: number | undefined;
    let path = "";
    let segmentStartX = 0;
    let segmentEndX = 0;
    const zeroY = yAt(0);

    const finish = () => {
      if (path) {
        const isNegative = activeSign === -1;
        (isNegative ? orangePaths : bluePaths).push(path);
        (isNegative ? orangeAreaPaths : blueAreaPaths).push(
          `${path} L ${segmentEndX} ${zeroY} L ${segmentStartX} ${zeroY} Z`
        );
        path = "";
      }
    };

    const begin = (sign: number, x: number, y: number) => {
      activeSign = sign;
      segmentStartX = x;
      segmentEndX = x;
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
        segmentEndX = p.x;
      } else {
        const ratio = prev.value / (prev.value - p.value);
        const crossX = prev.x + (p.x - prev.x) * ratio;

        if (!path) begin(prevSign, prev.x, prev.y);

        path += ` L ${crossX} ${zeroY}`;
        segmentEndX = crossX;
        finish();

        begin(sign, crossX, zeroY);
        path += ` L ${p.x} ${p.y}`;
        segmentEndX = p.x;
      }
    }

    finish();
  }

  const ticks = Array.from({ length: 5 }, (_, i) => {
    const value = minValue + ((maxValue - minValue) / 4) * i;
    return { value, y: yAt(value) };
  });

  const labels = [0, 0.5, 1].map((fraction) => {
    const minutes = windowStartMinutes + windowHours * 60 * fraction;
    return {
      x: left + fraction * (right - left),
      text: formatClock(minutes),
    };
  });

  return {
    points,
    bluePaths,
    orangePaths,
    blueAreaPaths,
    orangeAreaPaths,
    ticks,
    labels,
  };
}
