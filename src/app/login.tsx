import { Link } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSesion } from "../modules/autenticacion/contexto/SesionContext";

export default function LoginScreen() {
  const { iniciarSesion } = useSesion();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);

  const manejarLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert("Campos requeridos", "Ingresa tu usuario y contraseña.");
      return;
    }
    try {
      setEnviando(true);
      await iniciarSesion(username, password);
    } catch (error: any) {
      Alert.alert("Error de acceso", error.message || "Credenciales inválidas.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>Catálogo Videojuegos</Text>
      <Text style={styles.subtitulo}>Inicia sesión con tu cuenta JWT</Text>

      <TextInput
        style={styles.input}
        placeholder="Usuario"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.boton} onPress={manejarLogin} disabled={enviando}>
        {enviando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Entrar</Text>}
      </Pressable>

      <Link href="/registro" asChild>
        <Pressable style={styles.link}>
          <Text style={styles.linkTexto}>¿No tienes cuenta? Regístrate aquí</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#0f172a" },
  titulo: { fontSize: 28, fontWeight: "800", color: "#f8fafc", textAlign: "center", marginBottom: 6 },
  subtitulo: { fontSize: 14, color: "#94a3b8", textAlign: "center", marginBottom: 28 },
  input: {
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#334155",
  },
  boton: { backgroundColor: "#6366f1", padding: 15, borderRadius: 12, alignItems: "center", marginTop: 6 },
  botonTexto: { color: "#fff", fontWeight: "700", fontSize: 16 },
  link: { marginTop: 20, alignItems: "center" },
  linkTexto: { color: "#818cf8", fontSize: 14 },
});
