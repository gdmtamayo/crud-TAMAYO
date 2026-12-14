import { Stack } from "expo-router";
import React from "react";
import { ActivityIndicator, View } from "react-native";
import { ProveedorSesion, useSesion } from "../modules/autenticacion/contexto/SesionContext";

function NavegacionProtegida() {
  const { cargando, estaAutenticado } = useSesion();

  if (cargando) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0f172a" }}>
        <ActivityIndicator size="large" color="#6366f1" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#1e293b" },
        headerTintColor: "#f8fafc",
        headerTitleStyle: { fontWeight: "700" },
      }}
    >
      <Stack.Protected guard={!estaAutenticado}>
        <Stack.Screen name="login" options={{ title: "Iniciar Sesión", headerShown: false }} />
        <Stack.Screen name="registro" options={{ title: "Registro", headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={estaAutenticado}>
        <Stack.Screen name="index" options={{ title: "Mis Videojuegos" }} />
        <Stack.Screen name="videojuegos/nuevo" options={{ title: "Nuevo Videojuego" }} />
        <Stack.Screen name="videojuegos/[id]" options={{ title: "Editar Videojuego" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <ProveedorSesion>
      <NavegacionProtegida />
    </ProveedorSesion>
  );
}
