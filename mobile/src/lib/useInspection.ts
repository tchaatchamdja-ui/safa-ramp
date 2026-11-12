import { useEffect } from 'react';
import { useLocalSearchParams } from 'expo-router';
import { useApp } from '../context/AppContext';

/** Charge l'inspection désignée par le paramètre de route `id` dans le contexte. */
export function useInspection() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  useEffect(() => { if (id && app.current?.id !== id) app.open(id); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const insp = app.current?.id === id ? app.current : null;
  return { id, insp, ...app };
}
