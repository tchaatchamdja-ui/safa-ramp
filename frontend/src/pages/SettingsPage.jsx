import { useState, useEffect, useContext } from 'react';
import { Plus, Edit, Trash2, ToggleRight, ToggleLeft, FileDown } from 'lucide-react';
import { api } from '../api.js';
import { LangContext, AuthContext } from '../config/contexts.js';
import { SAFA_ITEMS, INITIAL_STATES } from '../config/constants.js';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import Modal from '../components/Modal.jsx';

const SettingsPage = ({ showToast }) => {
  const { t } = useContext(LangContext);
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('states');
  const [modalState, setModalState] = useState({ isOpen: false, mode: 'add', tab: '', formData: {} });
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, tab: '', id: null });
  const isMainAdmin = user?.role?.includes('Admin') || user?.username?.toLowerCase() === 'admin';

  const loadSettings = async () => {
    try {
      const settings = await api.getSettings();
      if(settings.length > 0) {
        const grouped = { states: [], exploitants: [], aeronefs: [], items: [], categories: [], actions: [] };
        settings.forEach(s => { if(grouped[s.type]) grouped[s.type].push(s); });
        setData(grouped);
      }
    } catch(e) { }
  };

  useEffect(() => { loadSettings(); }, []);

  const toggleStatus = async (tab, id) => {
    if (!isMainAdmin) { if (showToast) showToast("Seul l'Administrateur principal peut modifier le statut.", "error"); return; }
    try { await api.toggleSettingStatus(id); await loadSettings(); if (showToast) showToast('Statut mis à jour', 'success'); } catch(e) { if (showToast) showToast('Erreur: ' + e.message, 'error'); }
  };

  const [data, setData] = useState({
    states: INITIAL_STATES.map((s, i) => ({ id: `state_${i}`, label: s })),
    exploitants: [{ id: 'exp_1', label: 'Asky Airlines' }, { id: 'exp_2', label: 'Air Côte d\'Ivoire' }, { id: 'exp_3', label: 'Air Sénégal' }, { id: 'exp_4', label: 'Sky Mali' }, { id: 'exp_5', label: 'Air Burkina' }, { id: 'exp_6', label: 'Mauritania Airlines' }],
    aeronefs: [{ id: 'ac_1', label: 'B737-800' }, { id: 'ac_2', label: 'A320neo' }, { id: 'ac_3', label: 'A330-900' }, { id: 'ac_4', label: 'B737-500' }, { id: 'ac_5', label: 'E195' }, { id: 'ac_6', label: 'Q400' }],
    items: SAFA_ITEMS,
    categories: [{ id: 'cat_1', label: 'Cat 1' }, { id: 'cat_2', label: 'Cat 2' }, { id: 'cat_3', label: 'Cat 3' }, { id: 'cat_G', label: 'Cat G' }],
    actions: [{ id: 'act_1', code: '1', label: 'Information au commandant de bord' }, { id: 'act_2', code: '2', label: 'Information à l\'autorité e à l\'opérateur' }, { id: 'act_3a', code: '3a', label: 'Restriction de vol' }, { id: 'act_3b', code: '3b', label: 'Actions correctives avant le vol' }, { id: 'act_3c', code: '3c', label: 'Immobilisation de l\u2019aéronef' }]
  });

  const tabs = [
    { id: 'states', label: t.tab_states }, { id: 'exploitants', label: t.tab_operators }, { id: 'aeronefs', label: t.tab_aircrafts },
    { id: 'items', label: t.tab_items }, { id: 'categories', label: t.tab_cats }, { id: 'actions', label: t.tab_actions }
  ];

  const confirmDelete = (tab, id) => { if (!isMainAdmin) { if (showToast) showToast("Seul l'Administrateur principal peut supprimer.", "error"); return; } setDeleteModal({ isOpen: true, tab, id }); };
  const executeDelete = async () => { const { tab, id } = deleteModal; try { await api.deleteSetting(id); await loadSettings(); setDeleteModal({ isOpen: false, tab: '', id: null }); if (showToast) showToast('Élément supprimé', 'success'); } catch(e) { if (showToast) showToast('Erreur: ' + e.message, 'error'); } };
  const openAddModal = (tab) => { if (!isMainAdmin) { if (showToast) showToast("Seul l'Administrateur principal peut ajouter.", "error"); return; } setModalState({ isOpen: true, mode: 'add', tab, formData: { label: '', code: '', cat: '', ponderation: '' } }); };
  const openEditModal = (tab, item) => { if (!isMainAdmin) { if (showToast) showToast("Seul l'Administrateur principal peut modifier.", "error"); return; } setModalState({ isOpen: true, mode: 'edit', tab, formData: { ponderation: '', ...item } }); };

  const handleModalSave = async () => {
    const { tab, mode, formData } = modalState;
    if (!formData.label) { if (showToast) showToast("Le libellé est obligatoire", "error"); return; }
    try {
      if (mode === 'add') {
        const payload = { type: tab, label: formData.label };
        if (tab === 'items' || tab === 'actions') payload.code = formData.code;
        if (tab === 'items') payload.cat = formData.cat || 'Custom';
        if (tab === 'categories' || tab === 'actions') payload.ponderation = formData.ponderation;
        await api.createSetting(payload); if (showToast) showToast('Élément ajouté', 'success');
      } else {
        await api.updateSetting(formData.id, formData); if (showToast) showToast('Élément modifié', 'success');
      }
      await loadSettings(); setModalState({ ...modalState, isOpen: false });
    } catch(e) { if (showToast) showToast('Erreur: ' + e.message, 'error'); }
  };

  const exportExcel = (tabName, list) => {
    if (!window.XLSX) { if (showToast) showToast('Bibliothèque Excel non chargée', 'error'); return; }
    const ws = window.XLSX.utils.json_to_sheet(list); const wb = window.XLSX.utils.book_new(); window.XLSX.utils.book_append_sheet(wb, ws, tabName); window.XLSX.writeFile(wb, `parametres_${tabName}.xlsx`);
  };

  const currentDataRaw = data[activeTab] || [];
  const { items: currentData, requestSort: requestSortSettings, sortConfig: sortSettings } = useSortableTable(currentDataRaw);

  return (
    <div className="bg-white rounded-xl shadow-sm min-h-full flex flex-col">
      <div className="flex border-b overflow-x-auto">
        {tabs.map(tab => (<button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-b-2 border-blue-600 text-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}>{tab.label}</button>))}
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex justify-end mb-4">
          <div className="flex gap-2 w-full sm:w-auto">
            <button onClick={() => exportExcel(activeTab, currentData)} className="flex-1 sm:flex-none justify-center items-center gap-2 px-3 py-1.5 border border-green-600 text-green-700 rounded hover:bg-green-50 flex text-sm transition"><FileDown size={16} /> {t.export_excel.split(' ')[0]}</button>
            <button onClick={() => openAddModal(activeTab)} className={`flex-1 sm:flex-none justify-center items-center gap-2 px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium transition flex text-sm ${!isMainAdmin ? 'opacity-50 cursor-not-allowed' : ''}`}><Plus size={16} /> {t.add || 'Ajouter'}</button>
          </div>
        </div>
        <div className="flex-1 overflow-auto border rounded-lg bg-gray-50">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600 sticky top-0 shadow-sm z-10">
              <tr>
                {(activeTab === 'items' || activeTab === 'actions') && <th className="py-2 px-3 border-b border-gray-200 cursor-pointer select-none" onClick={() => requestSortSettings('code')}>{t.code || 'Code'} <SortIcon columnKey="code" sortConfig={sortSettings} /></th>}
                <th className="py-2 px-3 border-b border-gray-200 cursor-pointer select-none" onClick={() => requestSortSettings('label')}>{t.col_label || 'Libellé / Valeur'} <SortIcon columnKey="label" sortConfig={sortSettings} /></th>
                {activeTab === 'items' && <th className="py-2 px-3 border-b border-gray-200 cursor-pointer select-none" onClick={() => requestSortSettings('cat')}>{t.category || 'Catégorie'} <SortIcon columnKey="cat" sortConfig={sortSettings} /></th>}
                {(activeTab === 'categories' || activeTab === 'actions') && <th className="py-2 px-3 border-b border-gray-200 text-center cursor-pointer select-none" onClick={() => requestSortSettings('ponderation')}>{t.weight || 'Pondération'} <SortIcon columnKey="ponderation" sortConfig={sortSettings} /></th>}
                <th className="py-2 px-3 border-b border-gray-200 w-24 text-center cursor-pointer select-none" onClick={() => requestSortSettings('isActive')}>{t.status || 'Statut'} <SortIcon columnKey="isActive" sortConfig={sortSettings} /></th>
                <th className="py-2 px-3 border-b border-gray-200 w-32 text-center">{t.actions || 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {currentData.map(item => (
                <tr key={item.id} className={`border-b border-gray-200 hover:bg-white transition-colors ${item.isActive === false ? 'opacity-60 bg-gray-100' : ''}`}>
                  {(activeTab === 'items' || activeTab === 'actions') && <td className="py-1.5 px-3 font-bold text-gray-700">{item.code || '-'}</td>}
                  <td className="py-1.5 px-3 font-medium text-gray-800">{item.label}</td>
                  {activeTab === 'items' && <td className="py-1.5 px-3"><span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold">{item.cat || '-'}</span></td>}
                  {(activeTab === 'categories' || activeTab === 'actions') && <td className="py-1.5 px-3 font-bold text-blue-700 text-center">{item.ponderation !== null && item.ponderation !== undefined ? item.ponderation : '-'}</td>}
                  <td className="py-1.5 px-3 text-center"><span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${item.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-500'}`}>{item.isActive !== false ? (t.active || 'Actif') : (t.inactive || 'Inactif')}</span></td>
                  <td className="py-1.5 px-3 text-center">
                    <div className="flex justify-center gap-1">
                      <button onClick={() => toggleStatus(activeTab, item.id)} className={`p-1.5 rounded transition ${item.isActive !== false ? 'text-orange-500 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`} title={item.isActive !== false ? 'Désactiver' : 'Activer'}>{item.isActive !== false ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}</button>
                      <button onClick={() => openEditModal(activeTab, item)} className={`p-1.5 rounded transition text-blue-500 hover:bg-blue-50 ${!isMainAdmin ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={!isMainAdmin} title={t.edit}><Edit size={18} /></button>
                      <button onClick={() => confirmDelete(activeTab, item.id)} className={`p-1.5 rounded transition text-red-500 hover:bg-red-50 ${!isMainAdmin ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={!isMainAdmin} title={t.delete}><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {currentData.length === 0 && <tr><td colSpan="5" className="p-4 text-center text-gray-500 bg-white">Aucune donnée disponible pour "{tabs.find(t => t.id === activeTab)?.label}"</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={modalState.isOpen} title={modalState.mode === 'add' ? `Ajouter (${tabs.find(t => t.id === modalState.tab)?.label})` : `Modifier (${tabs.find(t => t.id === modalState.tab)?.label})`} onClose={() => setModalState({ ...modalState, isOpen: false })}>
        <div className="space-y-4">
          {(modalState.tab === 'items' || modalState.tab === 'actions') && (<div><label className="block text-sm font-bold border-b mb-1 pb-1 text-gray-700">Code Piste / Action</label><input type="text" className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" value={modalState.formData.code || ''} onChange={e => setModalState({ ...modalState, formData: { ...modalState.formData, code: e.target.value } })} placeholder="Ex: A01, 3a, etc." /></div>)}
          <div><label className="block text-sm font-bold border-b mb-1 pb-1 text-gray-700">{t.col_label || 'Libellé / Valeur'}</label><input type="text" className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" value={modalState.formData.label || ''} onChange={e => setModalState({ ...modalState, formData: { ...modalState.formData, label: e.target.value } })} placeholder="Saisir la valeur..." /></div>
          {(modalState.tab === 'categories' || modalState.tab === 'actions') && (<div><label className="block text-sm font-bold border-b mb-1 pb-1 text-gray-700">{t.weight || 'Pondération'}</label><input type="number" step="0.1" className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" value={modalState.formData.ponderation || ''} onChange={e => setModalState({ ...modalState, formData: { ...modalState.formData, ponderation: e.target.value } })} placeholder="Ex: 0.5, 1.2, 5" /></div>)}
          {modalState.tab === 'items' && (<div><label className="block text-sm font-bold border-b mb-1 pb-1 text-gray-700">Domaine / Catégorie</label><input type="text" className="w-full border border-gray-300 p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" value={modalState.formData.cat || ''} onChange={e => setModalState({ ...modalState, formData: { ...modalState.formData, cat: e.target.value } })} placeholder="Ex: Flight Deck, Cargo..." /></div>)}
          <button onClick={handleModalSave} className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 transition mt-6 shadow-sm">{t.save || 'Enregistrer'}</button>
        </div>
      </Modal>

      <Modal isOpen={deleteModal.isOpen} title="Confirmation de suppression" onClose={() => setDeleteModal({ isOpen: false, tab: '', id: null })}>
        <p className="text-gray-700 mb-6">Êtes-vous sûr de vouloir supprimer cet élément de référence ? Cette action pourrait impacter l'affichage des historiques liés.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteModal({ isOpen: false, tab: '', id: null })} className="px-5 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition">Annuler</button>
          <button onClick={executeDelete} className="px-5 py-2.5 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition flex items-center gap-2"><Trash2 size={18} /> Confirmer la suppression</button>
        </div>
      </Modal>
    </div>
  );
};

export default SettingsPage;
