import { useEffect, useRef, useState } from 'react';
import { PanResponder, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Button } from './ui';
import { colors } from './theme';
import { signatureDataUrl, strokesToPath, type Point } from '../lib/signature';

/** Signature tactile du commandant de bord, exportée en SVG. */
export default function SignaturePad({ hasValue, onChange, onDrawingChange }:
  { hasValue: boolean; onChange: (dataUrl: string) => void; onDrawingChange?: (drawing: boolean) => void }) {
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const size = useRef({ w: 300, h: 160 });
  const live = useRef<Point[][]>([]);

  // Derniers callbacks reçus (le PanResponder est créé une seule fois)
  const cb = useRef({ onChange, onDrawingChange });
  useEffect(() => { cb.current = { onChange, onDrawingChange }; }, [onChange, onDrawingChange]);

  const commit = () => { setStrokes([...live.current]); };
  // Les refs ne sont lues que dans les gestionnaires d'événements, jamais pendant le rendu
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      cb.current.onDrawingChange?.(true);
      live.current = [...live.current, [[e.nativeEvent.locationX, e.nativeEvent.locationY]]];
      commit();
    },
    onPanResponderMove: (e) => {
      const last = live.current[live.current.length - 1];
      last.push([e.nativeEvent.locationX, e.nativeEvent.locationY]);
      commit();
    },
    onPanResponderRelease: () => {
      cb.current.onDrawingChange?.(false);
      cb.current.onChange(signatureDataUrl(live.current, size.current.w, size.current.h));
    }
  }));

  const clear = () => { live.current = []; setStrokes([]); onChange(''); };
  const onLayout = (e: LayoutChangeEvent) => { size.current = { w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height }; };

  return (
    <View>
      <View style={st.pad} onLayout={onLayout} {...responder.panHandlers} accessibilityLabel="Zone de signature">
        <Svg width="100%" height="100%">
          <Path d={strokesToPath(strokes)} stroke={colors.navy} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        {strokes.length === 0 && <Text style={st.hint}>{hasValue ? 'Signature enregistrée — signer à nouveau pour remplacer' : 'Signer ici'}</Text>}
      </View>
      <Button small title="Effacer" onPress={clear} style={{ alignSelf: 'flex-end', marginTop: 6 }} />
    </View>
  );
}

const st = StyleSheet.create({
  pad: { height: 160, borderWidth: 1, borderStyle: 'dashed', borderColor: '#94a3b8', borderRadius: 8, backgroundColor: '#fff', overflow: 'hidden' },
  hint: { position: 'absolute', alignSelf: 'center', top: 68, color: '#94a3b8' }
});
