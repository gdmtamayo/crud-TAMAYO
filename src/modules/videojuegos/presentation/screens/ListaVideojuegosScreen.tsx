import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
import { useFocusEffect, useRouter } from "expo-router";
import { Accelerometer } from "expo-sensors";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSesion } from "../../../autenticacion/contexto/SesionContext";
import { repositorioVideojuegos } from "../../composicion";
import type { Videojuego } from "../../domain/entities/Videojuego";

const GENEROS = ["", "accion", "aventura", "rpg", "deportes", "estrategia"];

export default function ListaVideojuegosScreen() {
  const router = useRouter();
  const { usuario, cerrarSesion } = useSesion();
  const [juegos, setJuegos] = useState<Videojuego[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [generoFiltro, setGeneroFiltro] = useState("");
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const lista = await repositorioVideojuegos.obtenerTodos(busqueda, generoFiltro);
      setJuegos(lista);
    } catch (error: any) {
      if (error.status !== 401) {
        Alert.alert("Error al cargar", error.message || "No se pudo conectar con Django.");
      }
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, [busqueda, generoFiltro]);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  useEffect(() => {
    let ultimoShake = 0;
    Accelerometer.setUpdateInterval(250);
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const aceleracion = Math.sqrt(x * x + y * y + z * z);
      const ahora = Date.now();
      if (aceleracion > 2.3 && ahora - ultimoShake > 2000) {
        ultimoShake = ahora;
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setRefrescando(true);
        cargar();
      }
    });
    return () => sub.remove();
  }, [cargar]);

  const compartirJuego = async (juego: Videojuego) => {
    await Haptics.selectionAsync();
    await Share.share({
      message: `🎮 ${juego.titulo} (${juego.genero.toUpperCase()}) - ${juego.plataforma}\n${juego.descripcion}\n📍 GPS: ${juego.coordenada?.latitud.toFixed(4)}, ${juego.coordenada?.longitud.toFixed(4)}`,
    });
  };

  const confirmarEliminarConBiometria = (juego: Videojuego) => {
    Alert.alert("Eliminar videojuego", `¿Seguro que deseas eliminar "${juego.titulo}"?`, [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Eliminar",
        style: "destructive",
        onPress: async () => {
          const compatible = await LocalAuthentication.hasHardwareAsync();
          if (compatible) {
            const auth = await LocalAuthentication.authenticateAsync({
              promptMessage: "Confirma tu identidad para eliminar",
              fallbackLabel: "Usar código del dispositivo",
            });
            if (!auth.success) {
              Alert.alert("Cancelado", "No se verificó la identidad biométrica.");
              return;
            }
          }
          try {
            await repositorioVideojuegos.eliminar(juego.id);
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            cargar();
          } catch (error: any) {
            Alert.alert("Error", error.message);
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.saludo}>Hola, {usuario} 👋 (Agita para actualizar)</Text>
        <Pressable onPress={cerrarSesion} style={styles.btnSalir}>
          <Text style={styles.btnSalirTexto}>Salir</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.buscador}
        placeholder="Buscar por título, descripción o plataforma..."
        placeholderTextColor="#94a3b8"
        value={busqueda}
        onChangeText={setBusqueda}
        onSubmitEditing={cargar}
      />

      <View style={styles.filtrosRow}>
        {GENEROS.map((g) => (
          <Pressable
            key={g || "todos"}
            style={[styles.chip, generoFiltro === g && styles.chipActivo]}
            onPress={() => setGeneroFiltro(g)}
          >
            <Text style={styles.chipTexto}>{g ? g.toUpperCase() : "TODOS"}</Text>
          </Pressable>
        ))}
      </View>

      {cargando ? (
        <ActivityIndicator size="large" color="#6366f1" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={juegos}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refrescando} onRefresh={() => { setRefrescando(true); cargar(); }} />}
          ListEmptyComponent={<Text style={styles.vacio}>No tienes videojuegos registrados aún.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              {item.foto ? <Image source={{ uri: item.foto }} style={styles.foto} /> : null}
              <Text style={styles.cardTitulo}>{item.titulo}</Text>
              <Text style={styles.cardMeta}>
                {item.genero.toUpperCase()} • {item.plataforma}
              </Text>
              <Text style={styles.cardDesc}>{item.descripcion}</Text>
              {item.coordenada ? (
                <Text style={styles.cardGps}>
                  📍 Lat: {item.coordenada.latitud.toFixed(4)} | Lon: {item.coordenada.longitud.toFixed(4)}
                </Text>
              ) : null}

              <View style={styles.acciones}>
                <Pressable
                  style={[styles.btnAccion, { backgroundColor: "#3b82f6" }]}
                  onPress={() => router.push(`/videojuegos/${item.id}`)}
                >
                  <Text style={styles.btnAccionTexto}>Editar</Text>
                </Pressable>
                <Pressable
                  style={[styles.btnAccion, { backgroundColor: "#10b981" }]}
                  onPress={() => compartirJuego(item)}
                >
                  <Text style={styles.btnAccionTexto}>Compartir</Text>
                </Pressable>
                <Pressable
                  style={[styles.btnAccion, { backgroundColor: "#ef4444" }]}
                  onPress={() => confirmarEliminarConBiometria(item)}
                >
                  <Text style={styles.btnAccionTexto}>Borrar</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Pressable
        style={styles.fab}
        onPress={async () => {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push("/videojuegos/nuevo");
        }}
      >
        <Text style={styles.fabTexto}>+ Nuevo Videojuego</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f172a", padding: 16 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  saludo: { color: "#cbd5e1", fontSize: 13, fontWeight: "600" },
  btnSalir: { backgroundColor: "#334155", paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  btnSalirTexto: { color: "#f87171", fontWeight: "700", fontSize: 12 },
  buscador: {
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 10,
  },
  filtrosRow: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  chip: { backgroundColor: "#1e293b", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 16 },
  chipActivo: { backgroundColor: "#6366f1" },
  chipTexto: { color: "#f8fafc", fontSize: 11, fontWeight: "700" },
  vacio: { color: "#94a3b8", textAlign: "center", marginTop: 40 },
  card: {
    backgroundColor: "#1e293b",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#334155",
  },
  foto: { width: "100%", height: 150, borderRadius: 10, marginBottom: 10 },
  cardTitulo: { color: "#f8fafc", fontSize: 18, fontWeight: "800" },
  cardMeta: { color: "#818cf8", fontSize: 12, fontWeight: "700", marginVertical: 4 },
  cardDesc: { color: "#cbd5e1", fontSize: 13, marginBottom: 6 },
  cardGps: { color: "#34d399", fontSize: 12, marginBottom: 10 },
  acciones: { flexDirection: "row", gap: 8 },
  btnAccion: { flex: 1, padding: 8, borderRadius: 8, alignItems: "center" },
  btnAccionTexto: { color: "#fff", fontWeight: "700", fontSize: 12 },
  fab: {
    backgroundColor: "#6366f1",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
  },
  fabTexto: { color: "#fff", fontWeight: "800", fontSize: 16 },
});
