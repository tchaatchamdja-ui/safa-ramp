import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import Constants from 'expo-constants';
import { store } from '../lib/db';
import { tokenStore } from '../lib/auth';
import { setBaseUrl } from '../lib/api';
import { uid } from '../lib/id';
import { deletePhoto } from '../lib/photos';
import { newInspection, type Inspection, type Utilisateur } from '../lib/inspection';
import { EMPTY_REF, refreshReferentiel, syncAll, type Referentiel } from '../lib/sync';

interface Ctx {
  ready: boolean;
  user: Utilisateur | null;
  serverUrl: string;
  online: boolean;
  syncing: boolean;
  referentiel: Referentiel;
  inspections: Inspection[];
  current: Inspection | null;
  login: (user: Utilisateur, token: string, serverUrl: string) => Promise<void>;
  logout: () => Promise<void>;
  start: () => Promise<Inspection>;
  open: (id: string) => Promise<Inspection | null>;
  update: (patch: Partial<Inspection> | ((prev: Inspection) => Inspection)) => Promise<void>;
  remove: (id: string) => Promise<void>;
  sync: (silent?: boolean) => Promise<void>;
  notice: string | null;
}

const AppContext = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppContext);
  if (!c) throw new Error('useApp hors AppProvider');
  return c;
};

const DEFAULT_URL = (Constants.expoConfig?.extra?.apiUrl as string | undefined) || '';

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<Utilisateur | null>(null);
  const [serverUrl, setServerUrl] = useState(DEFAULT_URL);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [referentiel, setReferentiel] = useState<Referentiel>(EMPTY_REF);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [current, setCurrentState] = useState<Inspection | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const currentRef = useRef<Inspection | null>(null);
  const syncingRef = useRef(false);

  const setCurrent = useCallback((i: Inspection | null) => { currentRef.current = i; setCurrentState(i); }, []);
  const reload = useCallback(async () => setInspections(await store.listInspections()), []);
  const flash = useCallback((msg: string) => { setNotice(msg); setTimeout(() => setNotice(null), 3500); }, []);

  useEffect(() => {
    (async () => {
      const url = (await store.get<string>('serverUrl')) || DEFAULT_URL;
      setServerUrl(url); setBaseUrl(url);
      const token = await tokenStore.get();
      setUser(token ? await store.get<Utilisateur>('user') : null);
      setReferentiel((await store.get<Referentiel>('referentiel')) || EMPTY_REF);
      await reload();
      setReady(true);
    })();
    return NetInfo.addEventListener((st) => setOnline(!!st.isConnected && st.isInternetReachable !== false));
  }, [reload]);

  const sync = useCallback(async (silent = false) => {
    if (syncingRef.current) return;
    syncingRef.current = true; setSyncing(true);
    try {
      try { setReferentiel(await refreshReferentiel()); } catch { /* référentiel conservé en cache */ }
      const r = await syncAll();
      await reload();
      if (currentRef.current) setCurrent(await store.getInspection(currentRef.current.id));
      if (r.authError) Alert.alert('Session expirée', 'Reconnectez-vous pour synchroniser les inspections.');
      else if (r.pending === 0) { if (!silent) flash('Rien à synchroniser.'); }
      else if (r.failed === 0) flash(`${r.ok} inspection(s) transmise(s) au back-office.`);
      else flash(`${r.ok} transmise(s), ${r.failed} en échec.`);
    } finally { syncingRef.current = false; setSyncing(false); }
  }, [reload, setCurrent, flash]);

  // Synchronisation automatique au retour du réseau
  useEffect(() => { if (online && user && ready) sync(true); }, [online, user, ready, sync]);

  const login = useCallback(async (u: Utilisateur, token: string, url: string) => {
    await tokenStore.set(token);
    await store.set('user', u);
    await store.set('serverUrl', url);
    setServerUrl(url); setBaseUrl(url); setUser(u);
  }, []);

  const logout = useCallback(async () => {
    await tokenStore.clear(); await store.del('user'); setUser(null);
  }, []);

  const start = useCallback(async () => {
    const last = (await store.listInspections())[0];
    const insp = await store.saveInspection(newInspection(uid(), user, { pays: last?.pays, aeroport: last?.aeroport }));
    setCurrent(insp); await reload();
    return insp;
  }, [user, reload, setCurrent]);

  const open = useCallback(async (id: string) => {
    if (currentRef.current?.id === id) return currentRef.current;
    const insp = await store.getInspection(id);
    setCurrent(insp);
    return insp;
  }, [setCurrent]);

  const update = useCallback(async (patch: Partial<Inspection> | ((prev: Inspection) => Inspection)) => {
    const prev = currentRef.current;
    if (!prev) return;
    const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
    setCurrent(next);
    await store.saveInspection(next);
    await reload();
  }, [reload, setCurrent]);

  const remove = useCallback(async (id: string) => {
    const insp = await store.getInspection(id);
    insp?.findings.forEach((f) => f.photos.forEach(deletePhoto));
    await store.deleteInspection(id);
    if (currentRef.current?.id === id) setCurrent(null);
    await reload();
  }, [reload, setCurrent]);

  return (
    <AppContext.Provider value={{ ready, user, serverUrl, online, syncing, referentiel, inspections, current, login, logout, start, open, update, remove, sync, notice }}>
      {children}
    </AppContext.Provider>
  );
}
