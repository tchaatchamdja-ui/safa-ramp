import { useState, useEffect, useContext } from 'react';
import { ShieldAlert, Printer, FileDown } from 'lucide-react';
import { api } from './api.js';
import { AuthContext, ThemeContext, LangContext, NavigationContext } from './config/contexts.js';
import { THEME_COLORS } from './config/constants.js';
import { TRANSLATIONS } from './config/translations.js';
import { formatDate } from './utils/helpers.js';
import { useSortableTable, SortIcon } from './hooks/useSortableTable.jsx';

// Components
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Toast from './components/Toast.jsx';

// Pages
import LoginPage from './pages/LoginPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import StatisticsPage from './pages/StatisticsPage.jsx';
import ImportPage from './pages/ImportPage.jsx';
import InspectionsList from './pages/InspectionsList.jsx';
import AnomaliesList from './pages/AnomaliesList.jsx';
import UsersPage from './pages/UsersPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import DepotPage from './pages/DepotPage.jsx';

// --- ROUTER & VIEW DOC ---
const AppRouter = (props) => {
  const { currentRoute } = useContext(NavigationContext);
  const { user } = useContext(AuthContext);
  const { t } = useContext(LangContext);
  const [viewDoc, setViewDoc] = useState(null);
  const routerProps = { ...props, viewDoc, setViewDoc };
  const { items: sortedViewDocAnomalies, requestSort: requestSortVD, sortConfig: sortVD } = useSortableTable(viewDoc?.anomalies || []);

  const exportReportPDF = () => {
    if (!window.jspdf) { props.showToast?.('Bibliothèque PDF non chargée. Veuillez patienter.', 'error'); return; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.setFontSize(18); doc.setTextColor(10, 35, 66); doc.text("SAFA RAMP INSPECTION REPORT", 14, 20);
    doc.setFontSize(10); doc.setTextColor(100); doc.text("UEMOA / MAURITANIA", 14, 26);
    doc.setTextColor(0); doc.setFontSize(12);
    doc.text(`${t.date}: ${formatDate(viewDoc.date)}`, 140, 20);
    doc.text(`${t.state}: ${viewDoc.pays || '-'}`, 140, 26);
    doc.autoTable({ startY: 35, theme: 'plain', body: [[`${t.operator}:`, viewDoc.exploitant || '-', `${t.aircraft}:`, viewDoc.aeronef || '-'], [`${t.registration}:`, viewDoc.immatriculation || '-', `${t.flight}:`, viewDoc.vol || '-']], styles: { fontSize: 11, cellPadding: 2 }, columnStyles: { 0: { fontStyle: 'bold' }, 2: { fontStyle: 'bold' } } });
    doc.setFontSize(14); doc.text(`Identified Deviations (${viewDoc.anomalies.length})`, 14, doc.lastAutoTable.finalY + 15);
    const anomaliesData = viewDoc.anomalies.map(a => [a.itemCode, a.categorie, a.stdRef, a.description, a.action]);
    doc.autoTable({ startY: doc.lastAutoTable.finalY + 20, head: [['Item', 'Cat', 'Std Ref', 'Description', 'Action', 'Statut']], body: anomaliesData.length > 0 ? anomaliesData.map(row => [...row, viewDoc.status || '']) : [['-', '-', '-', 'Aucun écart constaté', '-', '-']], theme: 'grid', headStyles: { fillColor: [10, 35, 66] } });
    doc.save(`Rapport_SAFA_${viewDoc.exploitant}_${formatDate(viewDoc.date)}.pdf`);
  };

  if (viewDoc) {
    return (
      <div className="bg-white p-6 md:p-8 rounded-xl shadow-sm max-w-4xl mx-auto print:shadow-none print:w-full print:p-0">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 print:hidden border-b pb-4">
          <button onClick={() => setViewDoc(null)} className="text-blue-600 hover:underline font-bold flex items-center gap-1">← Retour à la liste</button>
          <div className="flex gap-3 w-full sm:w-auto">
            <button onClick={() => window.print()} className="flex-1 sm:flex-none justify-center bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-700 transition font-medium shadow-sm"><Printer size={18} /> Imprimer</button>
            <button onClick={exportReportPDF} className="flex-1 sm:flex-none justify-center bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition font-medium shadow-sm"><FileDown size={18} /> {t.export_pdf}</button>
          </div>
        </div>
        <div className="print-area">
          <div className="flex items-center justify-between border-b-2 border-blue-900 pb-4 mb-6">
            <div className="flex items-center gap-4"><ShieldAlert size={40} className="text-blue-900" /><div><h1 className="text-2xl font-bold text-blue-900">SAFA RAMP INSPECTION REPORT</h1><p className="text-sm text-gray-500">UEMOA / MAURITANIA</p></div></div>
            <div className="text-right text-sm"><p><strong>{t.date}:</strong> {formatDate(viewDoc.date)}</p><p><strong>{t.state}:</strong> {viewDoc.pays || '-'}</p></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 bg-gray-50 p-4 rounded border">
            <div><span className="text-gray-500">{t.operator}:</span> <strong className="text-lg block">{viewDoc.exploitant || '-'}</strong></div>
            <div><span className="text-gray-500">{t.aircraft}:</span> <strong className="block">{viewDoc.aeronef || '-'}</strong></div>
            <div><span className="text-gray-500">{t.registration}:</span> <strong className="block">{viewDoc.immatriculation || '-'}</strong></div>
            <div><span className="text-gray-500">{t.flight}:</span> <strong className="block">{viewDoc.vol || '-'}</strong></div>
          </div>
          <h3 className="font-bold text-lg mb-4 border-b pb-2">Identified Deviations ({viewDoc.anomalies.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse border border-gray-300 mb-8">
              <thead className="bg-blue-900 text-white">
                <tr>
                  <th className="border p-3 cursor-pointer select-none" onClick={() => requestSortVD('itemCode')}>Item <SortIcon columnKey="itemCode" sortConfig={sortVD} /></th>
                  <th className="border p-3 text-center cursor-pointer select-none" onClick={() => requestSortVD('categorie')}>Category <SortIcon columnKey="categorie" sortConfig={sortVD} /></th>
                  <th className="border p-3 cursor-pointer select-none" onClick={() => requestSortVD('stdRef')}>Std Ref <SortIcon columnKey="stdRef" sortConfig={sortVD} /></th>
                  <th className="border p-3 w-2/5 cursor-pointer select-none" onClick={() => requestSortVD('description')}>Description <SortIcon columnKey="description" sortConfig={sortVD} /></th>
                  <th className="border p-3 text-center cursor-pointer select-none" onClick={() => requestSortVD('action')}>Action <SortIcon columnKey="action" sortConfig={sortVD} /></th>
                  <th className="border p-3 cursor-pointer select-none">Statut</th>
                </tr>
              </thead>
              <tbody>
                {sortedViewDocAnomalies.map((a, idx) => (<tr key={idx} className="border-b hover:bg-gray-50"><td className="border p-3 text-center font-bold">{a.itemCode}</td><td className={`border p-3 text-center font-bold ${a.categorie === '3' ? 'text-red-600' : ''}`}>{a.categorie}</td><td className="border p-3">{a.stdRef}</td><td className="border p-3 text-gray-700">{a.description}</td><td className="border p-3 text-center font-medium">{a.action}</td><td className="border p-3 text-indigo-700 font-medium">{viewDoc.status || <span className="text-gray-300">—</span>}</td></tr>))}
                {viewDoc.anomalies.length === 0 && <tr><td colSpan="6" className="p-4 text-center font-medium text-gray-500">Aucun écart constaté.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="mt-12 text-xs text-gray-400 text-center">Généré par le Système RAMP - Les données de l'inspecteur sont anonymisées.</div>
        </div>
      </div>
    );
  }

  switch(currentRoute) {
    case 'dashboard': return <Dashboard {...routerProps} />;
    case 'statistics': return <StatisticsPage {...routerProps} />;
    case 'import': return user?.role === 'Coordonnateur Régional' ? <Dashboard {...routerProps} /> : <ImportPage {...routerProps} />;
    case 'inspections': return <InspectionsList {...routerProps} />;
    case 'anomalies': return <AnomaliesList {...routerProps} />;
    case 'users': return <UsersPage {...routerProps} />;
    case 'depot': return <DepotPage {...routerProps} />;
    case 'settings': return <SettingsPage {...routerProps} />;
    default: return <Dashboard {...routerProps} />;
  }
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [user, setUser] = useState(null);
  const [theme, setTheme] = useState('blue');
  const [lang, setLang] = useState('fr');
  const [currentRoute, setCurrentRoute] = useState('dashboard');
  const [collapsed, setCollapsed] = useState(false);

  const [inspections, setInspections] = useState([]);
  const [users, setUsers] = useState([
    { id: 1, fullName: 'Administrateur Principal', username: 'admin', password: 'admin', role: 'Coordonnateur Régional', mustChangePassword: true, isActive: true }
  ]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [toast, setToast] = useState(null);

  const t = TRANSLATIONS[lang];
  const colors = THEME_COLORS[theme];
  const showToast = (message, type = 'info') => setToast({ message, type });

  const addAuditLog = async (action, username = user?.username) => {
    if (!user) return;
    try { await api.getAuditLogs(); } catch (e) { console.error(e); }
  };

  // Restore session
  useEffect(() => {
    const token = localStorage.getItem('ramp_token');
    const savedUser = localStorage.getItem('ramp_user');
    if (token && savedUser) { try { setUser(JSON.parse(savedUser)); } catch(e){} }
  }, []);

  // Load data when authenticated
  useEffect(() => {
    if (user) {
      Promise.all([api.getInspections(), api.getUsers(), api.getAuditLogs()])
        .then(([inspData, usersData, auditData]) => { setInspections(inspData); setUsers(usersData); setAuditLogs(auditData); })
        .catch(e => { 
          if (!e.message.includes('Token') && !e.message.includes('Accès')) { 
            showToast("Erreur de chargement des données", "error"); 
          }
        });
    }
  }, [user]);

  // Global Session Expiration Listener
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      showToast('Votre session a expiré, veuillez vous reconnecter.', 'info');
    };
    window.addEventListener('session-expired', handleSessionExpired);
    return () => window.removeEventListener('session-expired', handleSessionExpired);
  }, []);

  // Inactivity timeout (30 min)
  useEffect(() => {
    let timeoutId;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      if (user) { timeoutId = setTimeout(() => { setUser(null); showToast('Déconnexion automatique (inactivité)', 'info'); }, 30 * 60 * 1000); }
    };
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keypress', resetTimer);
    resetTimer();
    return () => { window.removeEventListener('mousemove', resetTimer); window.removeEventListener('keypress', resetTimer); clearTimeout(timeoutId); };
  }, [user]);

  // Load CDN libraries (xlsx, jspdf)
  useEffect(() => {
    if (!window.XLSX) { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.async = true; document.body.appendChild(s); }
    if (!window.jspdf) {
      const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.async = true;
      s.onload = () => { const s2 = document.createElement('script'); s2.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js'; s2.async = true; document.body.appendChild(s2); };
      document.body.appendChild(s);
    }
  }, []);

  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => { setUser(u); addAuditLog('Connexion réussie', u.username); }}
        users={users} colors={colors} lang={lang} setLang={setLang} t={t}
        onUpdateUser={(updatedUser) => { setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u)); addAuditLog('Mot de passe modifié lors de la première connexion', updatedUser.username); }}
      />
    );
  }

  return (
    <AuthContext.Provider value={{ user, setUser, users, setUsers, auditLogs, addAuditLog }}>
      <ThemeContext.Provider value={{ theme, setTheme, colors }}>
        <LangContext.Provider value={{ lang, setLang, t }}>
          <NavigationContext.Provider value={{ currentRoute, setCurrentRoute, collapsed, setCollapsed }}>
            <div className="flex h-screen bg-gray-50 overflow-hidden font-sans print:bg-white text-gray-800">
              <Sidebar />
              <div className="flex-1 flex flex-col h-screen overflow-hidden print:overflow-visible">
                <Topbar />
                <main className="flex-1 overflow-y-auto p-4 md:p-6 relative print:p-0">
                  <AppRouter inspections={inspections} setInspections={setInspections} showToast={showToast} />
                </main>
              </div>
              {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            </div>
          </NavigationContext.Provider>
        </LangContext.Provider>
      </ThemeContext.Provider>
    </AuthContext.Provider>
  );
}
