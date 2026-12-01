import { ScrollView, Text, View, RefreshControl } from "react-native";
import { useEnergy } from "@/hooks/useEnergy";
import { MetricCard } from "@/components/MetricCard";
import { styles } from "@/theme";
export default function DashboardScreen() {
  const { live, today, loading, refresh } = useEnergy();
  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={refresh}
          tintColor="#36D399"
        />
      }
    >
      <View style={styles.topRow}>
        <View>
          <Text style={styles.eyebrow}>VISÃO GERAL</Text>
          <Text style={styles.heading}>Minha usina</Text>
        </View>
        <View style={styles.online}>
          <View style={styles.dot} />
          <Text style={styles.onlineText}>Monitorando</Text>
        </View>
      </View>
      <View style={styles.powerHero}>
        <Text style={styles.heroLabel}>POTÊNCIA ATIVA AGORA</Text>
        <Text style={styles.heroValue}>
          {fmt(live?.potencia_ativa_kw, 3)}{" "}
          <Text style={styles.heroUnit}>kW</Text>
        </Text>
        <Text style={styles.heroFoot}>
          Atualizado: {live?.last_update ?? "Aguardando dados"}
        </Text>
      </View>
      <Text style={styles.sectionTitle}>Indicadores de hoje</Text>
      <View style={styles.metricsGrid}>
        <MetricCard
          icon="⚡"
          label="Consumo"
          value={fmt(today?.energy_consumption)}
          unit="kWh"
          accent="#F5B942"
        />
        <MetricCard
          icon="☀"
          label="Energia injetada"
          value={fmt(today?.energy_injected)}
          unit="kWh"
          accent="#36D399"
        />
        <MetricCard
          icon="⌁"
          label="Tensão"
          value={fmt(live?.tensao_v, 1)}
          unit="V"
          accent="#60A5FA"
        />
        <MetricCard
          icon="ϟ"
          label="Corrente"
          value={fmt(live?.corrente_a, 3)}
          unit="A"
          accent="#B69CFF"
        />
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.cardLabel}>Fator de potência</Text>
        <Text style={styles.infoValue}>{fmt(live?.fator_potencia, 3)}</Text>
      </View>
      <Text style={styles.footnote}>
        Os valores são lidos diretamente do Firebase Realtime Database.
      </Text>
    </ScrollView>
  );
}
function fmt(n?: number, d = 2) {
  return typeof n === "number" && Number.isFinite(n)
    ? n.toFixed(d).replace(".", ",")
    : "--";
}
