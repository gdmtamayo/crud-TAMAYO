import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { repositorioVideojuegos } from "../../composicion";

const GENEROS = ["accion", "aventura", "rpg", "deportes", "estrategia"];

export default function FormularioVideojuegoScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const esEdicion = Boolean(id && id !== "nuevo");
  const router = useRouter();

  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [genero, setGenero] = useState("accion");
  const [plataforma, setPlataforma] = useState("");
  const [latitud, setLatitud] = useState(-0.22);
  const [longitud, setLongitud] = useState(-78.51);
  const [buscandoGps, setBuscandoGps] = useState(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [escanerAbierto, setEscanerAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [permisoCamara, pedirPermisoCamara] = useCameraPermissions();

  useEffect(() => {
    if (esEdicion && id) {
      repositorioVideojuegos.obtenerPorId(id).then((juego) => {
        if (juego) {
          setTitulo(juego.titulo);
          setDescripcion(juego.descripcion);
          setGenero(juego.genero);
          setPlataforma(juego.plataforma);
          if (juego.coordenada) {
            setLatitud(juego.coordenada.latitud);
            setLongitud(juego.coordenada.longitud);
          }
          setFotoUri(juego.foto || null);
        }
      });
    } else {
      obtenerUbicacionActual(false);
    }
  }, [esEdicion, id]);

  const obtenerUbicacionActual = async (mostrarAlerta = false) => {
    try {
      setBuscandoGps(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permiso GPS denegado", "Activa la ubicación para Expo Go en Ajustes del iPhone.");
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLatitud(pos.coords.latitude);
      setLongitud(pos.coords.longitude);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (mostrarAlerta) {
        Alert.alert(
          "GPS Actualizado",
          `Latitud: ${pos.coords.latitude.toFixed(5)}\nLongitud: ${pos.coords.longitude.toFixed(5)}`
        );
      }
    } catch (e: any) {
      Alert.alert("Error GPS", e?.message || "No se pudo obtener la ubicación. Revisa que el GPS esté encendido.");
    } finally {
      setBuscandoGps(false);
    }
  };

  const tomarFoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permiso requerido", "Activa el permiso de cámara.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setFotoUri(res.assets[0].uri);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const elegirDeGaleria = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permiso requerido", "Activa el permiso de galería.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setFotoUri(res.assets[0].uri);
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const abrirEscaner = async () => {
    if (!permisoCamara?.granted) {
      const resp = await pedirPermisoCamara();
      if (!resp.granted) {
        Alert.alert("Permiso requerido", "Activa la cámara para escanear códigos QR.");
        return;
      }
    }
    setEscanerAbierto(true);
  };

  const guardar = async () => {
    if (!titulo.trim() || !descripcion.trim() || !plataforma.trim()) {
      Alert.alert("Datos incompletos", "Completa título, descripción y plataforma.");
      return;
    }
    try {
      setGuardando(true);
      const datos = {
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        genero,
        plataforma: plataforma.trim(),
        coordenada: { latitud, longitud },
      };

      if (esEdicion && id) {
        await repositorioVideojuegos.actualizar({ id, ...datos }, fotoUri);
      } else {
        await repositorioVideojuegos.guardar(datos, fotoUri);
        try {
          await Notifications.requestPermissionsAsync();
          await Notifications.scheduleNotificationAsync({
            content: {
              title: "Videojuego guardado",
              body: `"${datos.titulo}" se registró en tu catálogo.`,
            },
            trigger: null,
          });
        } catch {}
      }

      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (error: any) {
      Alert.alert("No se pudo guardar", error.message || "Verifica los datos.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.rowHeader}>
        <Text style={styles.label}>Título del videojuego</Text>
        <Pressable style={styles.btnMini} onPress={abrirEscaner}>
          <Text style={styles.btnMiniTexto}>📷 Escanear QR</Text>
        </Pressable>
      </View>
      <TextInput style={styles.input} value={titulo} onChangeText={setTitulo} placeholder="Ej. Elden Ring" placeholderTextColor="#64748b" />

      <Text style={styles.label}>Género</Text>
      <View style={styles.generosRow}>
        {GENEROS.map((g) => (
          <Pressable
            key={g}
            style={[styles.chip, genero === g && styles.chipActivo]}
            onPress={() => setGenero(g)}
          >
            <Text style={styles.chipTexto}>{g.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Plataforma</Text>
      <TextInput style={styles.input} value={plataforma} onChangeText={setPlataforma} placeholder="Ej. PS5, PC, Switch" placeholderTextColor="#64748b" />

      <Text style={styles.label}>Descripción</Text>
      <TextInput
        style={[styles.input, { height: 80 }]}
        multiline
        value={descripcion}
        onChangeText={setDescripcion}
        placeholder="Sinopsis o reseña corta..."
        placeholderTextColor="#64748b"
      />

      <View style={styles.gpsBox}>
        <Text style={styles.gpsTexto}>
          📍 Ubicación GPS: {latitud.toFixed(5)}, {longitud.toFixed(5)}
        </Text>
        <Pressable style={styles.btnMini} onPress={() => obtenerUbicacionActual(true)} disabled={buscandoGps}>
          <Text style={styles.btnMiniTexto}>{buscandoGps ? "Buscando..." : "Actualizar GPS"}</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>Carátula / Foto</Text>
      <View style={styles.fotoBtns}>
        <Pressable style={styles.btnSecundario} onPress={tomarFoto}>
          <Text style={styles.btnSecundarioTexto}>📸 Cámara</Text>
        </Pressable>
        <Pressable style={styles.btnSecundario} onPress={elegirDeGaleria}>
          <Text style={styles.btnSecundarioTexto}>🖼️ Galería</Text>
        </Pressable>
      </View>
      {fotoUri ? <Image source={{ uri: fotoUri }} style={styles.preview} /> : null}

      <Pressable style={styles.btnGuardar} onPress={guardar} disabled={guardando}>
        {guardando ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnGuardarTexto}>Guardar Videojuego</Text>}
      </Pressable>

      <Modal visible={escanerAbierto} animationType="slide">
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          <CameraView
            style={{ flex: 1 }}
            onBarcodeScanned={({ data }) => {
              setEscanerAbierto(false);
              setTitulo(data);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
          />
          <Pressable style={styles.btnCerrarModal} onPress={() => setEscanerAbierto(false)}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>Cerrar Escáner</Text>
          </Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: "#0f172a", padding: 20 },
  rowHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  label: { color: "#cbd5e1", fontWeight: "700", fontSize: 13, marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: "#1e293b",
    color: "#f8fafc",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#334155",
    marginBottom: 10,
  },
  generosRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  chip: { backgroundColor: "#1e293b", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  chipActivo: { backgroundColor: "#6366f1" },
  chipTexto: { color: "#fff", fontSize: 12, fontWeight: "700" },
  gpsBox: {
    backgroundColor: "#1e293b",
    padding: 12,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 8,
  },
  gpsTexto: { color: "#34d399", fontSize: 12, fontWeight: "600", flex: 1 },
  btnMini: { backgroundColor: "#334155", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  btnMiniTexto: { color: "#f8fafc", fontSize: 12, fontWeight: "700" },
  fotoBtns: { flexDirection: "row", gap: 10, marginBottom: 12 },
  btnSecundario: { flex: 1, backgroundColor: "#1e293b", padding: 12, borderRadius: 10, alignItems: "center", borderWidth: 1, borderColor: "#475569" },
  btnSecundarioTexto: { color: "#f8fafc", fontWeight: "700" },
  preview: { width: "100%", height: 180, borderRadius: 12, marginBottom: 14 },
  btnGuardar: { backgroundColor: "#6366f1", padding: 16, borderRadius: 12, alignItems: "center", marginTop: 10 },
  btnGuardarTexto: { color: "#fff", fontWeight: "800", fontSize: 16 },
  btnCerrarModal: { backgroundColor: "#ef4444", padding: 16, alignItems: "center" },
});
