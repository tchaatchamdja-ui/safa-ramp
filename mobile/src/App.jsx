import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from './lib/db.js';
import { newInspection } from './lib/inspection.js';
import { syncAll, refreshReferentiel } from './lib/sync.js';
import Login from './screens/Login.jsx';
import Home from './screens/Home.jsx';
import Identification from './screens/Identification.jsx';
import Checklist from './screens/Checklist.jsx';
import FindingSheet from './screens/FindingSheet.jsx';
import Summary from './screens/Summary.jsx';
import Report from './screens/Report.jsx';
import Referentiel from './screens/Referentiel.jsx';

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  return online;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState(null);
  const [referentiel, setReferentiel] = useState({ states: [], exploitants: [], aeronefs: [] });
  const [inspections, setInspections] = useState([]);
  const [route, setRoute] = useState({ name: 'home' });
  const [current, setCurrentState] = useState(null);
  const currentRef = useRef(null);
  const setCurrent = useCallback((insp) => { currentRef.current = insp; setCurrentState(insp); }, []);
  const [toast, setToast] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const online = useOnline();

  const notify = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const reload = useCallback(async () => setInspections(await db.listInspections()), []);

  useEffect(() => {
    (async () => {
      setUser((await db.get('user')) || null);
      setReferentiel((await db.get('referentiel')) || { states: [], exploitants: [], aeronefs: [] });
      await reload();
      setReady(true);
    })();
  }, [reload]);

  const doSync = useCallback(async (silent = false) => {
    if (syncing) return;
    setSyncing(true);
    try {
      try { setReferentiel(await refreshReferentiel()); } catch { /* référentiel conservé en cache */ }
      const r = await syncAll();
      await reload();
      if (currentRef.current) { const fresh = await db.getInspection(currentRef.current.id); if (fresh) setCurrent(fresh); }
      if (r.authError) notify('Session expirée : reconnectez-vous pour synchroniser.', 'error');
      else if (r.pending === 0) { if (!silent) notify('Rien à synchroniser.'); }
      else if (r.failed === 0) notify(`${r.ok} inspection(s) transmise(s) au back-office.`, 'success');
      else notify(`${r.ok} transmise(s), ${r.failed} en échec.`, 'error');
    } finally { setSyncing(false); }
  }, [syncing, reload, notify, setCurrent]);

  // Synchronisation automatique au retour du réseau
  useEffect(() => { if (online && user && ready) doSync(true); }, [online, user, ready]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mise à jour de l'inspection courante + sauvegarde locale immédiate (renvoie une promesse)
  const update = useCallback(async (patch) => {
    const prev = currentRef.current;
    const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
    setCurrent(next);
    await db.saveInspection(next);
    await reload();
  }, [reload, setCurrent]);

  const open = async (id, screen) => {
    const insp = await db.getInspection(id);
    setCurrent(insp);
    setRoute({ name: screen || (insp.statutLocal === 'brouillon' ? 'checklist' : 'report') });
  };

  const start = async () => {
    const last = inspections[0];
    const insp = newInspection(user, { pays: last?.pays, aeroport: last?.aeroport });
    await db.saveInspection(insp);
    await reload();
    setCurrent(insp);
    setRoute({ name: 'ident' });
  };

  const remove = async (id) => { await db.deleteInspection(id); await reload(); setRoute({ name: 'home' }); };

  const logout = async () => { await db.del('token'); await db.del('user'); setUser(null); };

  if (!ready) return <div className="splash">Chargement…</div>;
  if (!user) return <Login online={online} onLogged={async (u) => { setUser(u); try { setReferentiel(await refreshReferentiel()); } catch { /* hors-ligne */ } }} />;

  const go = (name, extra = {}) => setRoute({ name, ...extra });
  const common = { insp: current, update, go, notify, referentiel, online };

  let screen;
  switch (route.name) {
    case 'ident': screen = <Identification {...common} />; break;
    case 'checklist': screen = <Checklist {...common} />; break;
    case 'finding': screen = <FindingSheet {...common} itemCode={route.itemCode} findingId={route.findingId} />; break;
    case 'summary': screen = <Summary {...common} onClosed={() => { go('report'); if (online) doSync(true); }} />; break;
    case 'report': screen = <Report {...common} onSync={() => doSync()} onDelete={() => remove(current.id)} syncing={syncing} />; break;
    case 'referentiel': screen = <Referentiel go={go} />; break;
    default:
      screen = (
        <Home user={user} inspections={inspections} online={online} syncing={syncing} referentiel={referentiel}
          onNew={start} onOpen={open} onSync={() => doSync()} onLogout={logout} onDelete={remove} go={go} />
      );
  }

  return (
    <>
      {screen}
      {toast && <div className={`toast toast-${toast.type}`} role="status">{toast.msg}</div>}
    </>
  );
}
