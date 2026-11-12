import { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useInspection } from '../../../lib/useInspection';
import { ACTIONS, ITEMS, ITEM_BY_CODE, SECTIONS } from '../../../data/easa';
import { formatDate, stats, statutServeur } from '../../../lib/inspection';
import { reportHtml } from '../../../lib/report';
import { photoToDataUrl } from '../../../lib/photos';
import { Button, Card, Screen, T } from '../../../components/ui';
import { confirm } from '../../../lib/confirm';

const ETAT: Record<string, string> = { C: 'Conforme', E: 'Écart', NA: 'N/A' };

export default function Report() {
  const { id, insp, update, online, sync, syncing, remove } = useInspection();
  const [busy, setBusy] = useState(false);
  const st = useMemo(() => (insp ? stats(insp) : null), [insp]);
  if (!insp || !st) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const draft = insp.statutLocal === 'brouillon';
  const synced = insp.statutLocal === 'synchronisee';

  const exportPdf = async () => {
    setBusy(true);
    try {
      const photos: Record<string, string> = {};
      for (const f of insp.findings) for (const p of f.photos) { try { photos[p] = await photoToDataUrl(p); } catch { /* photo absente */ } }
      const { uri } = await Print.printToFileAsync({ html: reportHtml(insp, photos) });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: 'Compte-rendu SAFA' });
      else Alert.alert('PDF généré', uri);
    } catch (e) { Alert.alert('PDF', (e as Error).message); } finally { setBusy(false); }
  };

  const confirmDelete = () => confirm('Supprimer définitivement cette inspection de l’appareil ?', '', 'Supprimer', async () => { await remove(id); router.dismissTo('/'); }, true);

  return (
    <Screen footer={<>
      {!synced && <Button variant="danger" title="Supprimer" onPress={confirmDelete} />}
      {insp.statutLocal === 'cloturee' && <Button title="Rouvrir" onPress={async () => { await update({ statutLocal: 'brouillon' }); router.replace(`/inspection/${id}/checklist`); }} />}
      {draft
        ? <Button style={{ flex: 1 }} title="Continuer la saisie" onPress={() => router.dismissTo(`/inspection/${id}/checklist`)} />
        : <Button style={{ flex: 1 }} title="PDF / Partager" onPress={exportPdf} busy={busy} />}
      {insp.statutLocal === 'cloturee' && <Button variant="primary" title={online ? 'Synchroniser' : 'Hors-ligne'} disabled={!online} busy={syncing} onPress={() => sync()} />}
    </>}>
      {draft && <Text style={[T.warn, T.small]}>Brouillon — non clôturé.</Text>}
      {synced && <Text style={[T.ok, T.small]}>Synchronisée avec le back-office le {new Date(insp.syncedAt!).toLocaleString('fr-FR')}.</Text>}
      {insp.statutLocal === 'cloturee' && <Text style={[T.warn, T.small]}>En attente de synchronisation{insp.syncError ? ` — dernière tentative : ${insp.syncError}` : ''}.</Text>}

      <Card style={{ marginTop: 10 }}>
        <Text style={T.h3}>{insp.exploitant} — {insp.immatriculation}</Text>
        <Text>{formatDate(insp.date)} {insp.heureDebut}{insp.heureFin ? ` – ${insp.heureFin}` : ''} · {insp.aeroport || '—'} ({insp.pays})</Text>
        <Text>{insp.aeronef}{insp.vol ? ` · vol ${insp.vol}` : ''} · {insp.provenance || '—'} → {insp.destination || '—'}</Text>
        <Text style={T.muted}>Inspecteur(s) : {insp.inspecteurs || '—'}</Text>
        <Text style={{ marginTop: 6 }}>Statut : <Text style={{ fontWeight: '700' }}>{statutServeur(insp)}</Text>{st.maxAction ? ` · classe max. ${st.maxAction}` : ''}</Text>
      </Card>

      <Card>
        <Text style={T.h3}>Items inspectés ({st.inspected})</Text>
        {SECTIONS.map((sec) => {
          const its = ITEMS.filter((i) => i.section === sec.id && insp.items[i.code]);
          return its.length ? <Text key={sec.id} style={[T.small, { marginBottom: 4 }]}><Text style={{ fontWeight: '700' }}>{sec.id}. {sec.label} : </Text>{its.map((i) => `${i.code} (${ETAT[insp.items[i.code]]})`).join(', ')}</Text> : null;
        })}
      </Card>

      <Card>
        <Text style={T.h3}>Constats ({insp.findings.length})</Text>
        {insp.findings.length === 0 && <Text>Aucun écart constaté.</Text>}
        {insp.findings.map((f) => (
          <View key={f.id} style={{ marginBottom: 8 }}>
            <Text><Text style={{ fontWeight: '700' }}>{f.itemCode}</Text> {ITEM_BY_CODE[f.itemCode]?.label} — Cat {f.categorie}{f.categorie !== 'G' ? `, ${ACTIONS.find((a) => a.code === f.action)?.label}` : ''}</Text>
            <Text style={T.small}>{f.description}</Text>
            <Text style={[T.small, T.muted]}>{f.stdRef}{f.photos.length ? ` · ${f.photos.length} photo(s)` : ''}</Text>
          </View>
        ))}
      </Card>
      {!!insp.observations && <Card><Text style={T.h3}>Observations</Text><Text>{insp.observations}</Text></Card>}
      <Text style={[T.small, T.muted]}>CDB : {insp.nomCdb || '—'} {insp.signatureCdb ? '(signé)' : '(non signé)'}</Text>
    </Screen>
  );
}
