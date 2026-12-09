import { View, ImageBackground } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Stack } from "expo-router";
import { ThemeProvider, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { AppProvider, useApp } from "../src/context/AppContext";

function RootStack() {
  const { colors, resolvedMode } = useApp();
  const insets = useSafeAreaInsets();
  const base = resolvedMode === "dark" ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, background: colors.bg, card: colors.bg2, text: colors.text1, border: colors.border, primary: colors.red } };
  const padded = { backgroundColor: colors.bg, paddingBottom: insets.bottom };

  const content = (
    <ThemeProvider value={navTheme}>
      <StatusBar style={resolvedMode === "dark" ? "light" : "dark"} />
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.bg2 }, headerTintColor: colors.text1, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="job/[id]" options={{ title: "Job details" }} />
        <Stack.Screen name="applicants/[jobId]" options={{ title: "Applicants", contentStyle: padded }} />
        <Stack.Screen name="post" options={{ title: "Post a Job", presentation: "modal", contentStyle: padded }} />
        <Stack.Screen name="dashboard" options={{ title: "Agency Dashboard", contentStyle: padded }} />
        <Stack.Screen name="alerts" options={{ title: "Job Alerts", contentStyle: padded }} />
        <Stack.Screen name="pricing" options={{ title: "Pricing", contentStyle: padded }} />
        <Stack.Screen name="auth" options={{ title: "Account", presentation: "modal", contentStyle: padded }} />
      </Stack>
    </ThemeProvider>
  );

  if (resolvedMode === "blue") {
    return (
      <ImageBackground source={require("../assets/bg-blue.jpg")} resizeMode="cover" style={{ flex: 1, backgroundColor: "#EAF2FF" }}>
        {content}
      </ImageBackground>
    );
  }
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>{content}</View>;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider><RootStack /></AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
