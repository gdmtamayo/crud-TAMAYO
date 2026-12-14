import { Link } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { useSesion } from "../modules/autenticacion/contexto/SesionContext";

export default function RegistroScreen() {
  const { registrarUsuario } = useSesion();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);

  const manejarRegistro = async () => {
    if (!username.trim() || !email.trim() || !password) {
      Alert.alert("Campos incompletos", "Completa usuario, correo y contraseña (mínimo 8 caracteres).");
      return;
    }
    try {
      setEnviando(true);
      await registrarUsuario(username, email, password);
    } catch (error: any) {
      Alert.alert("No se pudo registrar", error.message || "Verifica los datos.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>Crear Cuenta</Text>
      <Text style={styles.subtitulo}>Registra tu usuario en la API Django</Text>

      <TextInput
        style={styles.input}
        placeholder="Nombre de usuario"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Correo electrónico"
        keyboardType="email-address"
        autoCapitalize="none"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña (mín. 8 caracteres, no solo números)"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <Pressable style={styles.boton} onPress={manejarRegistro} disabled={enviando}>
        {enviando ? <ActivityIndicator color="#fff" /> : <Text style={styles.botonTexto}>Registrarme</Text>}
      </Pressable>

      <Link href="/login" asChild>
        <Pressable style={styles.link}>
          <Text style={styles.linkTexto}>¿Ya tienes cuenta? Inicia sesión</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center", padding: 24, backgroundColor: "#0f172a" },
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
  boton: { backgroundColor: "#10b981", padding: 15, borderRadius: 12, alignItems: "center", marginTop: 6 },
  botonTexto: { color: "#fff", fontWeight: "700", fontSize: 16 },
  link: { marginTop: 20, alignItems: "center" },
  linkTexto: { color: "#818cf8", fontSize: 14 },
});
