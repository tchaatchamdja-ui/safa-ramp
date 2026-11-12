import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useInspection } from '../../../lib/useInspection';
import { ACTIONS, CATEGORIES, ITEM_BY_CODE, SUGGESTIONS, actionParDefaut, actionsAutorisees, type Categorie } from '../../../data/easa';
import { findingErrors, removeFinding, upsertFinding, type Constat } from '../../../lib/inspection';
import { capturePhotos, deletePhoto } from '../../../lib/photos';
import { uid } from '../../../lib/id';
import { Button, Card, Field, Label, Screen, T, s } from '../../../components/ui';
import { colors } from '../../../components/theme';
import { confirm } from '../../../lib/confirm';

const MAX_PHOTOS = 6;

export default function FindingScreen() {
  const { itemCode, findingId } = useLocalSearchParams<{ itemCode: string; findingId?: string }>();
  const { insp, update } = useInspection();
  const item = ITEM_BY_CODE[itemCode];
  const existing = insp?.findings.find((f) => f.id === findingId);
  const [f, setF] = useState<Constat>(() => existing || { id: uid(), itemCode, description: '', categorie: '', action: '', stdRef: item?.ref || '', photos: [] });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const saved = useRef(false);
  const added = useRef<string[]>([]);
  const removedPhotos = useRef<string[]>([]);
  const inspRef = useRef(insp);
  useEffect(() => { inspRef.current = insp; }, [insp]);

  // Sortie sans enregistrer : photos prises jetées, item « Écart » sans constat remis à « non inspecté »
  useEffect(() => () => {
    if (saved.current) return;
    added.current.forEach(deletePhoto);
    const cur = inspRef.current;
    if (cur && cur.items[itemCode] === 'E' && !cur.findings.some((x) => x.itemCode === itemCode)) {
      update((p) => { const items = { ...p.items }; delete items[itemCode]; return { ...p, items }; });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!insp || !item) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const errors = findingErrors(f);
  const allowed = actionsAutorisees(f.categorie);

  const setCat = (categorie: Categorie) => setF((p) => ({
    ...p, categorie, action: p.action && actionsAutorisees(categorie).includes(p.action as never) ? p.action : actionParDefaut(categorie)
  }));

  const addPhotos = async (source: 'camera' | 'library') => {
    setBusy(true);
    try {
      const uris = await capturePhotos(source, MAX_PHOTOS - f.photos.length);
      added.current.push(...uris);
      setF((p) => ({ ...p, photos: [...p.photos, ...uris].slice(0, MAX_PHOTOS) }));
    } catch (e) { Alert.alert('Photo', (e as Error).message); } finally { setBusy(false); }
  };

  const dropPhoto = (uri: string) => {
    setF((p) => ({ ...p, photos: p.photos.filter((x) => x !== uri) }));
    if (added.current.includes(uri)) { deletePhoto(uri); added.current = added.current.filter((x) => x !== uri); }
    else removedPhotos.current.push(uri); // photo déjà enregistrée : supprimée seulement si on valide
  };

  const save = async () => {
    setTried(true);
    if (errors.length) return;
    saved.current = true;
    removedPhotos.current.forEach(deletePhoto);
    await update((p) => upsertFinding(p, f));
    router.back();
  };

  const remove = () => confirm('Supprimer ce constat ?', '', 'Supprimer', async () => {
    saved.current = true;
    [...f.photos, ...removedPhotos.current].forEach(deletePhoto);
    await update((p) => removeFinding(p, f.id));
    router.back();
  }, true);

  return (
    <Screen footer={<>
      {existing && <Button variant="danger" title="Supprimer" onPress={remove} />}
      <Button style={{ flex: 1 }} variant="primary" title="Enregistrer le constat" onPress={save} testID="save-finding" />
    </>}>
      <Stack.Screen options={{ title: `Constat ${item.code}`, headerLeft: () => <Button small title="Annuler" onPress={() => router.back()} /> }} />
      <Text style={[T.h3, { marginBottom: 12 }]}>{item.code} — {item.label}</Text>

      {SUGGESTIONS[itemCode] && (
        <Card>
          <Text style={[T.muted, T.small]}>Libellés suggérés (exemples non officiels)</Text>
          <View style={st.chips}>
            {SUGGESTIONS[itemCode].map((sg) => (
              <Pressable key={sg} style={st.sugg} onPress={() => setF((p) => ({ ...p, description: sg }))}><Text style={T.small}>{sg}</Text></Pressable>
            ))}
          </View>
        </Card>
      )}

      <Field label="Description du constat" required multiline value={f.description} onChangeText={(v) => setF((p) => ({ ...p, description: v }))} placeholder="Décrire factuellement l'écart constaté…" />

      <Card>
        <Label required>Catégorie</Label>
        <View style={st.cats}>
          {CATEGORIES.map((c) => (
            <Pressable key={c.code} accessibilityRole="radio" accessibilityState={{ selected: f.categorie === c.code }} onPress={() => setCat(c.code)}
              style={[st.cat, f.categorie === c.code && { borderColor: c.color, backgroundColor: c.color + '1a' }]}>
              <Text style={{ color: c.color, fontWeight: '800' }}>{c.label}</Text>
              <Text style={[T.muted, { fontSize: 12 }]}>{c.desc}</Text>
            </Pressable>
          ))}
        </View>
      </Card>

      {!!f.categorie && f.categorie !== 'G' && (
        <Card>
          <Label required>Classe d'action</Label>
          {ACTIONS.filter((a) => allowed.includes(a.code)).map((a) => (
            <Pressable key={a.code} accessibilityRole="radio" accessibilityState={{ selected: f.action === a.code }} onPress={() => setF((p) => ({ ...p, action: a.code }))} style={st.radioRow}>
              <View style={[st.radio, f.action === a.code && st.radioOn]} />
              <Text style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{a.label}</Text> — {a.desc}</Text>
            </Pressable>
          ))}
          {f.categorie === '3' && <Text style={[T.muted, T.small]}>Cat 3 : information au CDB (cl. 1) et à l'autorité/exploitant (cl. 2) incluses ; choisir la mesure de classe 3.</Text>}
          {f.action === '3d' && <Text style={[T.warn, T.small, { marginTop: 4 }]}>Interdiction d'exploitation immédiate : informer sans délai l'autorité compétente.</Text>}
        </Card>
      )}

      <Field label="Référence normative" value={f.stdRef} onChangeText={(v) => setF((p) => ({ ...p, stdRef: v }))} />

      <Card>
        <View style={[s.row, { justifyContent: 'space-between' }]}>
          <Text style={{ fontWeight: '700' }}>Photos ({f.photos.length}/{MAX_PHOTOS})</Text>
          {busy && <ActivityIndicator />}
        </View>
        {f.photos.length < MAX_PHOTOS && (
          <View style={[s.row, { marginTop: 8 }]}>
            <Button small style={{ flex: 1 }} title="📷 Prendre" onPress={() => addPhotos('camera')} disabled={busy} />
            <Button small style={{ flex: 1 }} title="🖼 Galerie" onPress={() => addPhotos('library')} disabled={busy} />
          </View>
        )}
        <View style={st.photos}>
          {f.photos.map((p) => (
            <View key={p} style={st.photo}>
              <Image source={{ uri: p }} style={{ width: '100%', height: '100%', borderRadius: 8 }} />
              <Pressable accessibilityLabel="Retirer la photo" onPress={() => dropPhoto(p)} style={st.photoX}><Text style={{ color: '#fff', fontWeight: '700' }}>×</Text></Pressable>
            </View>
          ))}
        </View>
      </Card>

      {tried && errors.length > 0 && <Text style={T.error}>À compléter : {errors.join(', ')}</Text>}
    </Screen>
  );
}

const st = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  sugg: { borderWidth: 1, borderColor: colors.line, backgroundColor: '#f1f5f9', borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  cats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cat: { width: '48%', flexGrow: 1, borderWidth: 2, borderColor: colors.line, borderRadius: 10, padding: 10, backgroundColor: '#fff' },
  radioRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 8 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.border, marginTop: 2 },
  radioOn: { borderColor: colors.navy, backgroundColor: colors.navy },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  photo: { width: 96, height: 96 },
  photoX: { position: 'absolute', top: 4, right: 4, width: 26, height: 26, borderRadius: 13, backgroundColor: 'rgba(0,0,0,.6)', alignItems: 'center', justifyContent: 'center' }
});
