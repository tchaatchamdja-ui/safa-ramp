import { useState, useRef, useContext } from 'react';
import { Upload, FileSpreadsheet, Eye, Trash2 } from 'lucide-react';
import { api } from '../api.js';
import { LangContext, AuthContext } from '../config/contexts.js';
import { generateId } from '../utils/helpers.js';
import Modal from '../components/Modal.jsx';

const ImportPage = ({ inspections, setInspections, showToast }) => {
  const { t } = useContext(LangContext);
  const { addAuditLog, user, setUser } = useContext(AuthContext);
  const [previewData, setPreviewData] = useState([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [password, setPassword] = useState('');
  const fileInputRef = useRef();

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!window.XLSX) { if (showToast) showToast('Le module Excel n\'est pas encore chargé.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target.result);
        const workbook = window.XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const rawData = window.XLSX.utils.sheet_to_json(worksheet, { defval: '' });
        if (rawData.length === 0) { if (showToast) showToast('Fichier invalide', 'error'); return; }
        const grouped = {};
        // Normalize header names: remove accents, lowercase, collapse spaces/underscores
        const normalize = (str) => str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s_-]+/g, '');
        const findCol = (row, ...targets) => {
          const keys = Object.keys(row);
          for (const target of targets) {
            const normTarget = normalize(target);
            const found = keys.find(k => normalize(k) === normTarget);
            if (found !== undefined) return row[found];
          }
          return undefined;
        };
        rawData.forEach(row => {
          const formatExcelDate = (val) => {
            if (!val) return '';
            if (typeof val === 'number') {
              const date = new Date(Math.round((val - 25569) * 86400 * 1000));
              return date.toISOString().split('T')[0];
            }
            return String(val).trim();
          };
          const date     = formatExcelDate(findCol(row, 'Date'));
          const pays     = String(findCol(row, 'Pays') || '').trim();
          const exploitant = String(findCol(row, 'Exploitant') || '').trim();
          const aeronef  = String(findCol(row, 'Aéronef', 'Aeronef') || '').trim();
          const immatriculation = String(findCol(row, 'Immatriculation') || '').trim();
          const vol      = String(findCol(row, 'N° Vol', 'No Vol', 'Vol', 'N Vol') || '').trim();
          const status   = String(findCol(row, 'Statut', 'Status') || '').trim();
          const rawItems = findCol(row, 'Items Inspectés', 'Items Inspectes', 'Items_Inspectes', 'NbItems', 'Nb Items', 'ItemsInspectes');
          const itemsInspectes = rawItems !== undefined ? (parseInt(rawItems, 10) || 0) : 0;
          const key = `${date}_${pays}_${exploitant}_${aeronef}_${immatriculation}_${vol}`;
          if (!grouped[key]) {
            grouped[key] = { id: generateId(), date, pays, exploitant, aeronef, immatriculation, vol, status, itemsInspectes, anomalies: [] };
          }
          const itemVal = findCol(row, 'Item');
          if (itemVal) {
            grouped[key].anomalies.push({
              id: generateId(),
              itemCode: String(itemVal).trim(),
              stdRef: String(findCol(row, 'Std Ref.', 'Std Ref', 'StdRef') || '').trim(),
              description: String(findCol(row, 'Description') || '').trim(),
              categorie: String(findCol(row, 'Catégorie', 'Categorie', 'Cat') || '').trim(),
              action: String(findCol(row, 'Action') || '').trim(),
              suivi: String(findCol(row, 'Suivi') || '').trim()
            });
          }
        });
        setPreviewData(Object.values(grouped));
      } catch (error) { if (showToast) showToast('Erreur de lecture Excel', 'error'); }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const removePreviewRow = (id) => { setPreviewData(previewData.filter(d => d.id !== id)); };
  const handleCancel = () => { setPreviewData([]); showToast(t.cancel, 'info'); };

  const confirmImport = async () => {
    try {
      // Verify credentials via the API — this also refreshes the JWT token
      const authResult = await api.login(user.username, password);
      // If login succeeds, update the token in localStorage
      localStorage.setItem('ramp_token', authResult.token);
      if (setUser) setUser(authResult.user);
    } catch (e) {
      showToast('Mot de passe incorrect ou session expirée.', 'error');
      return;
    }
    try {
      // Only import non-duplicate rows (not exact duplicates)
      const toImport = previewData.filter(row => checkStatus(row) !== 'duplicate');
      const result = await api.importInspections(toImport);
      showToast(result?.message || 'Importation réussie', 'success');
      setPreviewData([]); setIsConfirming(false); setPassword('');
      const freshData = await api.getInspections();
      setInspections(freshData);
    } catch(e) {
      showToast('Erreur lors de l\'importation: ' + e.message, 'error');
    }
  };

  /**
   * Returns:
   * 'duplicate' -> all keys match AND status AND itemsInspectes identical
   * 'update'    -> 6 keys match but status OR itemsInspectes differs
   * 'new'       -> no match found
   */
  const checkStatus = (insp) => {
    const existing = inspections.find(ex =>
      ex.date === insp.date &&
      ex.pays === insp.pays &&
      ex.exploitant === insp.exploitant &&
      ex.aeronef === insp.aeronef &&
      ex.immatriculation === insp.immatriculation &&
      ex.vol === insp.vol
    );
    if (!existing) return 'new';
    const existingStatus = existing.status || 'Inconnu';
    const newStatus = insp.status || 'Inconnu';
    const statusChanged = existingStatus !== newStatus;
    const itemsChanged = (insp.itemsInspectes || 0) > 0 && (existing.itemsInspectes || 0) !== (insp.itemsInspectes || 0);
    if (statusChanged || itemsChanged) return 'update';
    return 'duplicate';
  };

  const statusBadge = (status) => {
    if (status === 'duplicate') return <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-full">Doublon</span>;
    if (status === 'update') return <span className="text-xs font-bold text-blue-900 bg-blue-100 px-2 py-0.5 rounded-full">Mise à jour</span>;
    return <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded-full">Nouveau</span>;
  };

  const duplicateCount = previewData.filter(r => checkStatus(r) === 'duplicate').length;
  const updateCount   = previewData.filter(r => checkStatus(r) === 'update').length;
  const newCount      = previewData.filter(r => checkStatus(r) === 'new').length;

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex justify-between items-center print:hidden shrink-0">
        <h2 className="text-2xl font-bold text-gray-800">{t.import}</h2>
      </div>
      <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm flex-1 flex flex-col relative min-h-0">
        <div className={`border-2 border-dashed border-gray-300 rounded-xl text-center transition-all shrink-0 ${previewData.length > 0 ? 'p-4 mb-4 flex items-center justify-between gap-4 bg-gray-50' : 'p-8 mb-6 flex flex-col items-center justify-center'}`}>
          {previewData.length === 0 && <Upload className="text-blue-500 mb-4" size={48} />}
          <div className={previewData.length > 0 ? "text-left" : "mb-6"}>
            <p className="text-gray-800 font-medium">{t.import_msg1}</p>
            <p className="text-sm text-gray-500">{t.import_msg2}</p>
          </div>
          <input type="file" accept=".csv, .xlsx, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <button onClick={() => fileInputRef.current.click()} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition flex items-center gap-2 whitespace-nowrap">
            <FileSpreadsheet size={18} /> {previewData.length > 0 ? t.change_file : t.import_btn}
          </button>
        </div>

        {previewData.length > 0 && (
          <div className="flex-1 flex flex-col min-h-0 border rounded-lg overflow-hidden bg-white">
            <div className="bg-gray-100 p-3 border-b flex flex-wrap justify-between items-center gap-2 shrink-0">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Eye className="text-blue-600" /> {t.preview} ({previewData.length})</h3>
              <div className="flex flex-wrap gap-3 text-xs font-medium">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block"></span>{newCount} Nouveau(x)</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-blue-900 inline-block"></span>{updateCount} Mise(s) à jour</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block"></span>{duplicateCount} Doublon(s)</span>
              </div>
            </div>
            <div className="text-xs px-3 py-1.5 bg-gray-50 border-b text-gray-500 flex flex-wrap gap-4">
              <span><span className="font-bold text-red-600">Rouge</span> : Doublon exact (tous les champs identiques)</span>
              <span><span className="font-bold text-blue-900">Bleu foncé</span> : Mise à jour (mêmes clés, statut différent)</span>
            </div>
            <div className="flex-1 overflow-auto relative">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 sticky top-0 z-10 border-b shadow-sm">
                  <tr>
                    <th className="p-3">{t.date}</th>
                    <th className="p-3">{t.state}</th>
                    <th className="p-3">{t.operator}</th>
                    <th className="p-3">{t.registration}</th>
                    <th className="p-3">{t.flight}</th>
                    <th className="p-3">{t.status}</th>
                    <th className="p-3 text-center">Items Insp.</th>
                    <th className="p-3 text-center">{t.deviations}</th>
                    <th className="p-3 text-center">Statut Import</th>
                    <th className="p-3 text-center">{t.actions}</th>
                  </tr>
                </thead>
                <tbody>
                  {previewData.map(row => {
                    const rowStatus = checkStatus(row);
                    const rowClass = rowStatus === 'duplicate'
                      ? 'bg-red-50 text-red-900 border-b border-red-100'
                      : rowStatus === 'update'
                        ? 'bg-blue-50 text-blue-900 border-b border-blue-100'
                        : 'hover:bg-gray-50 border-b';
                    return (
                      <tr key={row.id} className={rowClass}>
                        <td className="p-3 whitespace-nowrap">{row.date || '-'}</td>
                        <td className="p-3">{row.pays || '-'}</td>
                        <td className="p-3 font-medium">{row.exploitant || '-'}</td>
                        <td className="p-3">{row.immatriculation || '-'}</td>
                        <td className="p-3">{row.vol || '-'}</td>
                        <td className="p-3 font-medium">{row.status || '-'}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
                            {row.itemsInspectes ?? 0}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${rowStatus === 'duplicate' ? 'bg-red-200 text-red-800' : rowStatus === 'update' ? 'bg-blue-900 text-white' : 'bg-blue-100 text-blue-800'}`}>
                            {row.anomalies.length}
                          </span>
                        </td>
                        <td className="p-3 text-center">{statusBadge(rowStatus)}</td>
                        <td className="p-3 text-center"><button onClick={() => removePreviewRow(row.id)} className="text-red-500 hover:bg-white p-1 rounded" title={t.delete}><Trash2 size={16} /></button></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="p-4 bg-gray-50 border-t flex justify-between items-center gap-4 shrink-0">
              <p className="text-xs text-gray-500">Les doublons exacts ne seront pas importés.</p>
              <div className="flex gap-3">
                <button onClick={handleCancel} className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-100 font-medium">{t.cancel}</button>
                <button onClick={() => setIsConfirming(true)} disabled={newCount + updateCount === 0} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed">{t.confirm_import} ({newCount + updateCount})</button>
              </div>
            </div>
          </div>
        )}

        <Modal isOpen={isConfirming} title={t.action_required} onClose={() => setIsConfirming(false)}>
          <p className="text-gray-600 mb-4">Veuillez saisir votre mot de passe pour valider.</p>
          <input type="password" placeholder={t.password} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border p-3 rounded-lg mb-6 focus:ring-2 focus:ring-green-500 outline-none" />
          <button onClick={confirmImport} className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition">{t.confirm_import}</button>
        </Modal>
      </div>
    </div>
  );
};

export default ImportPage;
