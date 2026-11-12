import { FlatList, Pressable, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/easa';
import { formatDate, stats, type Inspection } from '../lib/inspection';
import { Badge, Button, Chip, T, s } from '../components/ui';
import { colors } from '../components/theme';
import { confirm } from '../lib/confirm';

const STATUTS = {
  brouillon: { label: 'En cours', color: '#3730a3', bg: '#e0e7ff' },
  cloturee: { label: 'À synchroniser', color: '#92400e', bg: '#fef3c7' },
  synchronisee: { label: 'Synchronisée', color: colors.ok, bg: '#dcfce7' }
} as const;

export default function Home() {
  const { user, inspections, online, syncing, referentiel, start, open, sync, logout } = useApp();
  const pending = inspections.filter((i) => i.statutLocal === 'cloturee').length;

  const create = async () => { const i = await start(); router.push(`/inspection/${i.id}/identification`); };
  const openInsp = async (i: Inspection) => {
    await open(i.id);
    router.push(i.statutLocal === 'brouillon' ? `/inspection/${i.id}/checklist` : `/inspection/${i.id}/report`);
  };

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{
        headerRight: () => <Chip text={online ? 'En ligne' : 'Hors-ligne'} color={online ? colors.ok : colors.ko} bg={online ? '#dcfce7' : '#fee2e2'} />
      }} />
      <FlatList
        data={inspections}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={
          <View>
            <Text style={[T.muted, { marginBottom: 10 }]}>{user?.fullName || user?.username}</Text>
            <Button variant="primary" title="＋ Nouvelle inspection" onPress={create} testID="new-inspection" />
            <View style={[s.row, { marginTop: 8 }]}>
              <Button style={{ flex: 1 }} title={syncing ? 'Synchronisation…' : `⟳ Synchroniser${pending ? ` (${pending})` : ''}`} onPress={() => sync()} disabled={!online || syncing} />
              <Button title="Référentiel EASA" onPress={() => router.push('/referentiel')} />
            </View>
            {!referentiel.fetchedAt && <Text style={[T.warn, T.small, { marginTop: 8 }]}>Listes (exploitants, types, États) non encore téléchargées : synchronisez une fois en ligne.</Text>}
            <Text style={T.h2}>Mes inspections</Text>
            {inspections.length === 0 && <Text style={T.muted}>Aucune inspection sur cet appareil.</Text>}
          </View>
        }
        renderItem={({ item: i }) => {
          const st = stats(i); const sl = STATUTS[i.statutLocal];
          return (
            <Pressable onPress={() => openInsp(i)} style={({ pressed }) => [s.card, pressed && { backgroundColor: '#f8fafc' }]}>
              <View style={[s.row, { justifyContent: 'space-between' }]}>
                <Text style={{ fontWeight: '700', flex: 1 }} numberOfLines={1}>{i.exploitant || 'Exploitant ?'} — {i.immatriculation || '…'}</Text>
                <Chip text={sl.label} color={sl.color} bg={sl.bg} />
              </View>
              <Text style={[T.muted, T.small, { marginTop: 2 }]}>{formatDate(i.date)} · {i.aeroport || i.pays || '—'} · {i.aeronef || '—'}{i.vol ? ` · ${i.vol}` : ''}</Text>
              <View style={[s.row, { marginTop: 6, flexWrap: 'wrap' }]}>
                <Text style={T.small}>{st.inspected} item(s)</Text>
                {CATEGORIES.map((c) => st.byCat[c.code] > 0 && <Badge key={c.code} text={`${c.label}: ${st.byCat[c.code]}`} color={c.color} />)}
              </View>
              {!!i.syncError && i.statutLocal === 'cloturee' && <Text style={[T.error, T.small, { marginTop: 4 }]}>Échec synchro : {i.syncError}</Text>}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <View style={{ marginTop: 12 }}>
            <Button variant="ghost" title="Se déconnecter" onPress={() => confirm('Déconnexion', 'Les inspections restent sur l’appareil.', 'Se déconnecter', logout)} />
            <Text style={[T.muted, T.small, { textAlign: 'center' }]}>Les données restent sur l'appareil jusqu'à leur synchronisation.</Text>
          </View>
        }
      />
    </View>
  );
}
