import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ACTIONS, CATEGORIES, ITEMS, REFERENTIEL_VERSION, SECTIONS } from '../data/easa';
import { Card, Screen, T } from '../components/ui';
import { colors } from '../components/theme';

export default function Referentiel() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Screen>
      <Text style={[T.muted, T.small]}>{REFERENTIEL_VERSION}. Sources : Règl. (UE) 965/2012 (ARO.RAMP), Règl. (CE) 2111/2005, check-list d'inspection au sol EASA.</Text>
      <Text style={T.h2}>Catégories de constats</Text>
      {CATEGORIES.map((c) => <Text key={c.code} style={{ marginBottom: 4 }}><Text style={{ color: c.color, fontWeight: '700' }}>{c.label}</Text> — {c.desc}</Text>)}
      <Text style={T.h2}>Classes d'actions</Text>
      {ACTIONS.map((a) => <Text key={a.code} style={{ marginBottom: 4 }}><Text style={{ fontWeight: '700' }}>{a.label}</Text> — {a.desc}</Text>)}
      <Text style={[T.muted, T.small, { marginVertical: 8 }]}>Cat 1 → classe 1 · Cat 2 → classe 2 · Cat 3 → classe 2 + classe 3 (a à d).</Text>
      {SECTIONS.map((sec) => {
        const its = ITEMS.filter((i) => i.section === sec.id);
        return (
          <Card key={sec.id}>
            <Pressable onPress={() => setOpen(open === sec.id ? null : sec.id)}>
              <Text style={{ fontWeight: '700', color: colors.navy }}>{open === sec.id ? '▾' : '▸'} {sec.id}. {sec.label} <Text style={T.muted}>({its.length} items)</Text></Text>
            </Pressable>
            {open === sec.id && its.map((i) => (
              <View key={i.code} style={{ marginTop: 10 }}>
                <Text><Text style={{ fontWeight: '700' }}>{i.code}</Text> {i.label} <Text style={[T.muted, T.small]}>/ {i.en}</Text></Text>
                <Text style={T.small}>{i.guide}</Text>
                {!!i.ref && <Text style={[T.muted, T.small]}>Réf. : {i.ref}</Text>}
              </View>
            ))}
          </Card>
        );
      })}
    </Screen>
  );
}
