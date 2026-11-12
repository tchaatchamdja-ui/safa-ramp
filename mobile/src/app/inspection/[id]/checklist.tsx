import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router } from 'expo-router';
import { useInspection } from '../../../lib/useInspection';
import { CATEGORIES, ITEMS, SECTIONS, type Item, type SectionId } from '../../../data/easa';
import { setItemState, stats, type EtatItem, type Inspection } from '../../../lib/inspection';
import { deletePhoto } from '../../../lib/photos';
import { Badge, Button, Chip, T, s } from '../../../components/ui';
import { colors } from '../../../components/theme';
import { confirm } from '../../../lib/confirm';

const CAT_COLOR = Object.fromEntries(CATEGORIES.map((c) => [c.code, c.color]));
const SEG: { v: EtatItem; label: string; on: string }[] = [
  { v: 'C', label: 'Conforme', on: colors.ok }, { v: 'E', label: 'Écart', on: colors.ko }, { v: 'NA', label: 'N/A', on: colors.na }
];

function ItemRow({ it, insp, onState, id }: { it: Item; insp: Inspection; onState: (code: string, v: EtatItem) => void; id: string }) {
  const [info, setInfo] = useState(false);
  const st = insp.items[it.code];
  const fs = insp.findings.filter((f) => f.itemCode === it.code);
  const border = st === 'C' ? colors.ok : st === 'E' ? colors.ko : st === 'NA' ? colors.na : colors.border;
  return (
    <View style={[st_.item, { borderLeftColor: border }]}>
      <Pressable onPress={() => setInfo(!info)} style={[s.row, { alignItems: 'flex-start' }]} accessibilityHint="Afficher les consignes">
        <Text style={st_.code}>{it.code}</Text>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '600' }}>{it.label}</Text>
          <Text style={[T.muted, T.small]}>{it.en}</Text>
        </View>
        <Text style={{ color: colors.navy2, fontSize: 18 }}>ⓘ</Text>
      </Pressable>
      {info && (
        <View style={st_.guide}>
          <Text style={T.small}>{it.guide}</Text>
          {!!it.ref && <Text style={[T.small, T.muted]}>Réf. : {it.ref}</Text>}
        </View>
      )}
      <View style={[s.row, { marginTop: 10 }]}>
        {SEG.map((b) => (
          <Pressable key={b.v} accessibilityRole="button" accessibilityLabel={`${it.code} ${b.label}`} accessibilityState={{ selected: st === b.v }}
            onPress={() => onState(it.code, b.v)}
            style={[st_.seg, b.v === 'NA' && { flex: 0.6 }, st === b.v && { backgroundColor: b.on, borderColor: b.on }]}>
            <Text style={[{ fontWeight: '600' }, st === b.v && { color: '#fff' }]}>{b.label}</Text>
          </Pressable>
        ))}
      </View>
      {st === 'E' && (
        <View style={{ marginTop: 8, gap: 6 }}>
          {fs.map((f) => (
            <Pressable key={f.id} style={st_.finding} onPress={() => router.push({ pathname: '/inspection/[id]/finding', params: { id, itemCode: it.code, findingId: f.id } })}>
              <Badge text={`Cat ${f.categorie || '?'}`} color={CAT_COLOR[f.categorie] || '#999'} />
              <Text style={{ flex: 1, fontSize: 14 }} numberOfLines={2}>{f.description || 'Sans description'}</Text>
              {f.categorie !== 'G' && !!f.action && <Chip text={`Cl. ${f.action}`} />}
            </Pressable>
          ))}
          <Button small title="＋ Ajouter un constat" onPress={() => router.push({ pathname: '/inspection/[id]/finding', params: { id, itemCode: it.code } })} />
        </View>
      )}
    </View>
  );
}

export default function Checklist() {
  const { id, insp, update } = useInspection();
  const [section, setSection] = useState<SectionId>((insp?.lastSection as SectionId) || 'A');
  if (!insp) return <ActivityIndicator style={{ marginTop: 40 }} />;
  const st = stats(insp);

  const choose = (sec: SectionId) => { setSection(sec); update({ lastSection: sec }); };

  const onState = (code: string, v: EtatItem) => {
    const apply = () => {
      const { next, removed } = setItemState(insp, code, v);
      removed.forEach((f) => f.photos.forEach(deletePhoto));
      update(next);
      if (v === 'E' && insp.items[code] !== 'E') router.push({ pathname: '/inspection/[id]/finding', params: { id, itemCode: code } });
    };
    const n = insp.findings.filter((f) => f.itemCode === code).length;
    if (insp.items[code] === 'E' && n > 0) {
      confirm('Supprimer les constats ?', `${n} constat(s) de ${code} seront supprimés.`, 'Supprimer', apply, true);
    } else apply();
  };

  const idx = SECTIONS.findIndex((x) => x.id === section);
  const items = ITEMS.filter((i) => i.section === section);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{
        title: `${insp.exploitant || 'Inspection'} ${insp.immatriculation}`,
        headerRight: () => <Button small title="Vol" onPress={() => router.push(`/inspection/${id}/identification`)} />
      }} />
      <View style={st_.tabs}>
        {SECTIONS.map((sec) => {
          const its = ITEMS.filter((i) => i.section === sec.id);
          const done = its.filter((i) => insp.items[i.code]).length;
          const ecarts = its.some((i) => insp.items[i.code] === 'E');
          return (
            <Pressable key={sec.id} accessibilityRole="tab" accessibilityState={{ selected: section === sec.id }} onPress={() => choose(sec.id)} style={[st_.tab, section === sec.id && st_.tabOn]}>
              <Text style={st_.tabId}>{sec.id}</Text>
              <Text style={[T.muted, { fontSize: 11 }]}>{done}/{its.length}{ecarts ? ' ●' : ''}</Text>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.code}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ListHeaderComponent={<Text style={[T.h2, { marginTop: 0 }]}>{section}. {SECTIONS[idx].label} <Text style={[T.muted, T.small]}>· {st.inspected}/{ITEMS.length} items · {st.total} constat(s)</Text></Text>}
        renderItem={({ item }) => <ItemRow it={item} insp={insp} onState={onState} id={id} />}
      />
      <View style={s.footer}>
        {idx > 0 && <Button title="‹" onPress={() => choose(SECTIONS[idx - 1].id)} />}
        {idx < SECTIONS.length - 1
          ? <Button style={{ flex: 1 }} title="Section suivante ›" onPress={() => choose(SECTIONS[idx + 1].id)} />
          : <View style={{ flex: 1 }} />}
        <Button variant="primary" title="Synthèse" onPress={() => router.push(`/inspection/${id}/summary`)} />
      </View>
    </View>
  );
}

const st_ = StyleSheet.create({
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.navy },
  tabId: { fontWeight: '800', fontSize: 18, color: colors.navy },
  item: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.line, borderLeftWidth: 5, borderRadius: 10, padding: 12, marginBottom: 10 },
  code: { fontWeight: '800', color: colors.navy, width: 42 },
  guide: { backgroundColor: '#f8fafc', borderRadius: 8, padding: 8, marginTop: 8 },
  seg: { flex: 1, minHeight: 46, borderWidth: 1, borderColor: colors.border, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  finding: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: '#fecaca', backgroundColor: '#fef2f2', borderRadius: 8, padding: 8 }
});
