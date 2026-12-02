import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  useWindowDimensions,
  Alert,
} from "react-native";
import { useAuth } from "@/context/AuthContext";
import { styles } from "@/theme";
export default function LoginScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { width } = useWindowDimensions();
  const loginPanelWidth = width >= 768 ? "40%" : "100%";
  const { signInGoogle } = useAuth();

  async function handleLogin() {
    try {
      await signInGoogle();
    } catch (error: any) {
      Alert.alert("Erro no login", error.message || "Não foi possível entrar.");
    }
  }

  return (
    <View style={styles.loginPage}>
      <View style={styles.brandMark}>
        <Text style={{ fontSize: 34, color: "#F5B942" }}>☀</Text>
      </View>
      <Text style={styles.brandTitle}>SOLAR MONITOR</Text>
      <Text style={styles.muted}>Sua energia, acompanhada em tempo real.</Text>
      <View style={[styles.loginPanel, { width: loginPanelWidth }]}>
        <Text style={styles.panelTitle}>Bem-vindo</Text>
        <Text style={styles.muted}>
          Entre para acompanhar o desempenho da sua usina solar.
        </Text>
        <Pressable
          style={styles.googleButton}
          onPress={handleLogin}
          disabled={busy}
        >
          {busy ? (
            <ActivityIndicator color="#071426" />
          ) : (
            <Text style={styles.googleButtonText}>G Continuar com Google</Text>
          )}
        </Pressable>
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Text style={styles.smallMuted}>
          Acesso protegido pela autenticação do Google.
        </Text>
      </View>
      <Text style={styles.smallMuted}>SOLAR MONITOR • ENERGIA INTELIGENTE</Text>
    </View>
  );
}
