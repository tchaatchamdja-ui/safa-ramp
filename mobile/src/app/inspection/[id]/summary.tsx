import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useInspection } from '../../../lib/useInspection';
import { ACTIONS, CATEGORIES, ITEMS, ITEM_BY_CODE } from '../../../data/easa';
import { closingErrors, nowHM, stats, statutServeur } from '../../../lib/inspection';
import SignaturePad from '../../../components/SignaturePad';
import { Button, Card, Field, Screen, T, s } from '../../../components/ui';
import { colors } from '../../../components/theme';
import { confirm } from '../../../lib/confirm';

export default function Summary() {
  const { id, insp, update, online, sync } = useInspection();
  const [signing, setSigning] = useState(false);
  if (!insp) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const st = stats(insp);
  const errors = closingErrors(insp);
  const maxAction = ACTIONS.find((a) => a.code === st.maxAction);

  const close = () => confirm("Clôturer l'inspection ?", 'Elle ne sera plus modifiable après synchronisation.', 'Clôturer', async () => {
    await update({ statutLocal: 'cloturee', heureFin: insp.heureFin || nowHM(), closedAt: new Date().toISOString() });
    router.dismissTo(`/inspection/${id}/report`);
    if (online) sync(true);
  });

  return (
    <Screen scrollEnabled={!signing} footer={<>
      <Button title="Aperçu" onPress={() => router.push(`/inspection/${id}/report`)} />
      <Button style={{ flex: 1 }} variant="primary" title="Clôturer l'inspection" disabled={errors.length > 0} onPress={close} testID="close-inspection" />
    </>}>
      {/* Le défilement est bloqué pendant la signature (scrollEnabled) pour ne pas interrompre le tracé */}
      <View>
        <Card>
          <View style={[s.row, { justifyContent: 'space-between' }]}>
            <View style={{ alignItems: 'center' }}><Text style={{ fontSize: 22, fontWeight: '800' }}>{st.inspected}<Text style={[T.muted, { fontSize: 12 }]}>/{ITEMS.length}</Text></Text><Text style={[T.muted, { fontSize: 11 }]}>items</Text></View>
            {CATEGORIES.map((c) => (
              <View key={c.code} style={{ alignItems: 'center' }}><Text style={{ fontSize: 22, fontWeight: '800', color: c.color }}>{st.byCat[c.code]}</Text><Text style={[T.muted, { fontSize: 11 }]}>{c.label}</Text></View>
            ))}
          </View>
          {maxAction && <Text style={[T.small, { marginTop: 10 }, maxAction.code.startsWith('3') && T.error]}>Classe d'action la plus élevée : <Text style={{ fontWeight: '700' }}>{maxAction.label}</Text> — {maxAction.desc}</Text>}
          <Text style={[T.small, T.muted, { marginTop: 4 }]}>Statut transmis au back-office : <Text style={{ fontWeight: '700' }}>{statutServeur(insp)}</Text></Text>
        </Card>

        {insp.findings.length > 0 && (
          <Card>
            <Text style={T.h3}>Constats</Text>
            {insp.findings.map((f) => (
              <Pressable key={f.id} style={{ marginBottom: 8 }} onPress={() => router.push({ pathname: '/inspection/[id]/finding', params: { id, itemCode: f.itemCode, findingId: f.id } })}>
                <Text><Text style={{ fontWeight: '700' }}>{f.itemCode}</Text> {ITEM_BY_CODE[f.itemCode]?.label} — Cat {f.categorie}{f.action ? `, cl. ${f.action}` : ''}</Text>
                <Text style={[T.small, T.muted]}>{f.description}{f.photos.length ? ` · ${f.photos.length} photo(s)` : ''}</Text>
              </Pressable>
            ))}
          </Card>
        )}

        <Field label="Observations générales" multiline value={insp.observations} onChangeText={(v) => update({ observations: v })} />
        <Field label="Heure de fin (HH:MM)" value={insp.heureFin} onChangeText={(v) => update({ heureFin: v })} keyboardType="numbers-and-punctuation" maxLength={5} placeholder={nowHM()} />

        <Card>
          <Text style={T.h3}>Accusé de réception du commandant de bord</Text>
          <Field label="Nom du CDB" value={insp.nomCdb} onChangeText={(v) => update({ nomCdb: v })} />
          <SignaturePad hasValue={!!insp.signatureCdb} onChange={(v) => update({ signatureCdb: v })} onDrawingChange={setSigning} />
          <Text style={[T.small, T.muted, { marginTop: 6 }]}>Facultatif : le refus de signer n'empêche pas la clôture (le mentionner en observation).</Text>
        </Card>

        {errors.length > 0 && (
          <Card style={{ borderColor: '#fcd34d', backgroundColor: '#fffbeb' }}>
            <Text style={{ fontWeight: '700', color: colors.warn }}>Avant clôture :</Text>
            {errors.map((e) => <Text key={e} style={T.small}>• {e}</Text>)}
          </Card>
        )}
      </View>
    </Screen>
  );
}
