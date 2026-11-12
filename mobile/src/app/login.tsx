import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { api, normalizeUrl, setBaseUrl } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Button, Card, Field, T } from '../components/ui';
import { colors } from '../components/theme';

export default function Login() {
  const { login, serverUrl, online } = useApp();
  const [url, setUrl] = useState(serverUrl);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [mustChange, setMustChange] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    const base = normalizeUrl(url);
    if (!/^https?:\/\/.+/.test(base)) { setError("Adresse du serveur invalide (ex. https://ramp.exemple.org)"); return; }
    setBusy(true);
    try {
      setBaseUrl(base);
      if (mustChange) {
        if (newPwd.length < 6) throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.');
        const r = await api.changePassword(username.trim(), password, newPwd);
        await login(r.user, r.token, base);
      } else {
        const r = await api.login(username.trim(), password);
        if (r.user.mustChangePassword) { setMustChange(true); return; }
        await login(r.user, r.token, base);
      }
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: 16 }}>
            <Image source={require('../../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 20 }} />
            <Text style={{ fontSize: 26, fontWeight: '800', color: colors.navy, marginTop: 8 }}>SAFA Terrain</Text>
            <Text style={T.muted}>Inspection sur l'aire de trafic — référentiel EASA</Text>
          </View>
          <Card>
            <Field label="Serveur RAMP" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://ramp.exemple.org" editable={!mustChange} />
            <Field label="Identifiant" value={username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} textContentType="username" editable={!mustChange} />
            <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry textContentType="password" editable={!mustChange} />
            {mustChange && <Field label="Nouveau mot de passe (1ʳᵉ connexion)" value={newPwd} onChangeText={setNewPwd} secureTextEntry textContentType="newPassword" />}
            {!!error && <Text style={[T.error, { marginBottom: 8 }]}>{error}</Text>}
            {!online && <Text style={[T.warn, { marginBottom: 8 }]}>Hors-ligne : la première connexion nécessite le réseau.</Text>}
            <Button variant="primary" title={mustChange ? 'Changer et continuer' : 'Se connecter'} onPress={submit} busy={busy} disabled={!username || !password} />
          </Card>
          <Text style={[T.muted, T.small, { textAlign: 'center' }]}>Mêmes identifiants que le back-office RAMP.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
