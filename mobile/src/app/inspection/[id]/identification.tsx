import { ActivityIndicator, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useInspection } from '../../../lib/useInspection';
import { identificationErrors, nowHM, today } from '../../../lib/inspection';
import { Button, Card, Field, Screen, SuggestField, T, s } from '../../../components/ui';

export default function Identification() {
  const { id, insp, update, referentiel } = useInspection();
  if (!insp) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const set = (k: keyof typeof insp) => (v: string) => update({ [k]: v });
  const up = (k: keyof typeof insp) => (v: string) => update({ [k]: v.toUpperCase() });
  const errors = identificationErrors(insp);

  return (
    <Screen footer={<Button style={{ flex: 1 }} variant="primary" title="Check-list EASA ›" onPress={() => router.replace(`/inspection/${id}/checklist`)} />}>
      <Card>
        <Text style={T.h3}>Lieu et date</Text>
        <View style={s.row}>
          <Field style={{ flex: 1 }} label="Date (AAAA-MM-JJ)" required value={insp.date} onChangeText={set('date')} keyboardType="numbers-and-punctuation" placeholder={today()} />
          <Field style={{ flex: 1 }} label="Aéroport (OACI)" value={insp.aeroport} onChangeText={up('aeroport')} maxLength={4} autoCapitalize="characters" placeholder="DIAP" />
        </View>
        <View style={[s.row, { alignItems: 'flex-end' }]}>
          <Field style={{ flex: 1 }} label="Heure début" value={insp.heureDebut} onChangeText={set('heureDebut')} keyboardType="numbers-and-punctuation" placeholder="HH:MM" maxLength={5} />
          <Field style={{ flex: 1 }} label="Heure fin" value={insp.heureFin} onChangeText={set('heureFin')} keyboardType="numbers-and-punctuation" placeholder="HH:MM" maxLength={5} />
          <Button small title="Maint." onPress={() => update({ heureFin: nowHM() })} style={{ marginBottom: 12 }} />
        </View>
        <SuggestField label="État d'inspection" required value={insp.pays} onChangeText={set('pays')} options={referentiel.states} />
        <Field label="Inspecteur(s)" value={insp.inspecteurs} onChangeText={set('inspecteurs')} />
      </Card>
      <Card>
        <Text style={T.h3}>Exploitant et aéronef</Text>
        <SuggestField label="Exploitant" required value={insp.exploitant} onChangeText={set('exploitant')} options={referentiel.exploitants} />
        <SuggestField label="État de l'exploitant" value={insp.etatExploitant} onChangeText={set('etatExploitant')} options={referentiel.states} />
        <SuggestField label="Type d'aéronef" required value={insp.aeronef} onChangeText={set('aeronef')} options={referentiel.aeronefs} autoCapitalize="characters" />
        <View style={s.row}>
          <Field style={{ flex: 1 }} label="Immatriculation" required value={insp.immatriculation} onChangeText={up('immatriculation')} autoCapitalize="characters" placeholder="TU-TSX" />
          <Field style={{ flex: 1 }} label="N° de vol" value={insp.vol} onChangeText={up('vol')} autoCapitalize="characters" placeholder="HF500" />
        </View>
        <View style={s.row}>
          <Field style={{ flex: 1 }} label="Provenance (OACI)" value={insp.provenance} onChangeText={up('provenance')} maxLength={4} autoCapitalize="characters" />
          <Field style={{ flex: 1 }} label="Destination (OACI)" value={insp.destination} onChangeText={up('destination')} maxLength={4} autoCapitalize="characters" />
        </View>
      </Card>
      {errors.length > 0 && <Text style={[T.warn, T.small]}>À compléter : {errors.join(', ')}</Text>}
    </Screen>
  );
}
