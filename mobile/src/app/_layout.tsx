import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../context/AppContext';
import { colors } from '../components/theme';

function RootStack() {
  const { ready, user, notice } = useApp();
  if (!ready) return <View style={st.splash}><ActivityIndicator size="large" color={colors.navy} /></View>;
  return (
    <>
      <Stack screenOptions={{ headerStyle: { backgroundColor: colors.navy }, headerTintColor: '#fff', headerTitleStyle: { fontWeight: '700' }, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="index" options={{ title: 'SAFA Terrain' }} />
          <Stack.Screen name="referentiel" options={{ title: 'Référentiel EASA' }} />
          <Stack.Screen name="inspection/[id]/identification" options={{ title: 'Identification du vol' }} />
          <Stack.Screen name="inspection/[id]/checklist" options={{ title: 'Check-list EASA' }} />
          <Stack.Screen name="inspection/[id]/finding" options={{ title: 'Constat', presentation: 'modal' }} />
          <Stack.Screen name="inspection/[id]/summary" options={{ title: 'Synthèse' }} />
          <Stack.Screen name="inspection/[id]/report" options={{ title: 'Compte-rendu' }} />
        </Stack.Protected>
      </Stack>
      {notice && <View style={st.toast} pointerEvents="none"><Text style={st.toastText}>{notice}</Text></View>}
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="light" />
        <RootStack />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  toast: { position: 'absolute', bottom: 90, left: 24, right: 24, backgroundColor: '#1e293b', borderRadius: 10, padding: 12 },
  toastText: { color: '#fff', textAlign: 'center' }
});
