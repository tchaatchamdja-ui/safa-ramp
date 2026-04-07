import { useState, useEffect, useContext, useRef } from 'react';
import { Upload, Download, Edit, Trash2, FileText, X, Check, FolderOpen, Calendar, User } from 'lucide-react';
import { api } from '../api.js';
import { AuthContext } from '../config/contexts.js';
import Modal from '../components/Modal.jsx';

const MONTHS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
];

const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 6 }, (_, i) => String(currentYear - i));

const formatSize = (bytes) => {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
};

const formatDate = (d) => new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const getFileIcon = (originalName) => {
  const ext = (originalName || '').split('.').pop().toLowerCase();
  const colors = { xlsx: 'text-green-600', xls: 'text-green-600', csv: 'text-teal-600', pdf: 'text-red-600', docx: 'text-blue-600', doc: 'text-blue-600', zip: 'text-yellow-600', rar: 'text-yellow-600' };
  return colors[ext] || 'text-gray-500';
};

const DepotPage = ({ showToast }) => {
  const { user } = useContext(AuthContext);
  const fileInputRef = useRef(null);

  const [depots, setDepots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Modal d'informations avant dépôt
  const [uploadModal, setUploadModal] = useState({ isOpen: false, file: null, name: '', year: String(currentYear), month: MONTHS[new Date().getMonth()] });
  // Modal de modification
  const [editModal, setEditModal] = useState({ isOpen: false, depot: null, name: '', year: '', month: '' });
  // Modal de confirmation suppression
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, depot: null });

  // Filtres
  const [filterYear, setFilterYear] = useState('');
  const [filterMonth, setFilterMonth] = useState('');
  const [filterUser, setFilterUser] = useState('');

  const isAdmin = user?.role?.includes('Admin') || user?.username?.toLowerCase() === 'admin';
  const isNational = user?.role === 'Coordonnateur National';
  const isRegional = user?.role === 'Coordonnateur Régional';

  const canUpload = isAdmin || isNational;
  const canModify = (depot) => isAdmin || user?.username === depot.uploadedBy;
  const canDownload = (depot) => isAdmin || user?.username === depot.uploadedBy || isRegional;

  const loadDepots = async () => {
    try {
      const data = await api.getDepots();
      setDepots(data);
    } catch (e) {
      showToast?.('Erreur de chargement des dépôts : ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDepots(); }, []);

  // Étape 1 : sélection du fichier → ouvre la modal d'informations
  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setUploadModal({
      isOpen: true,
      file,
      name: file.name.replace(/\.[^/.]+$/, ''), // Nom sans extension par défaut
      year: String(currentYear),
      month: MONTHS[new Date().getMonth()]
    });
  };

  // Étape 2 : confirmer et envoyer le fichier
  const handleUploadConfirm = async () => {
    const { file, name, year, month } = uploadModal;
    if (!name.trim()) { showToast?.('Le nom du fichier est obligatoire.', 'error'); return; }
    if (!year) { showToast?.('L\'année est obligatoire.', 'error'); return; }
    if (!month) { showToast?.('Le mois est obligatoire.', 'error'); return; }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', name.trim());
      formData.append('year', year);
      formData.append('month', month);
      await api.createDepot(formData);
      setUploadModal({ isOpen: false, file: null, name: '', year: String(currentYear), month: MONTHS[new Date().getMonth()] });
      showToast?.('Fichier déposé avec succès.', 'success');
      loadDepots();
    } catch (e) {
      showToast?.('Erreur lors du dépôt : ' + e.message, 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = async () => {
    try {
      await api.updateDepot(editModal.depot.id, { name: editModal.name, year: editModal.year, month: editModal.month });
      showToast?.('Informations mises à jour.', 'success');
      setEditModal({ isOpen: false, depot: null, name: '', year: '', month: '' });
      loadDepots();
    } catch (e) {
      showToast?.('Erreur : ' + e.message, 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await api.deleteDepot(deleteModal.depot.id);
      showToast?.('Dépôt supprimé.', 'success');
      setDeleteModal({ isOpen: false, depot: null });
      loadDepots();
    } catch (e) {
      showToast?.('Erreur : ' + e.message, 'error');
    }
  };

  const handleDownload = async (depot) => {
    try {
      await api.downloadDepot(depot.id, depot.originalName);
      showToast?.(`Téléchargement de "${depot.name}" en cours...`, 'success');
    } catch (e) {
      showToast?.('Erreur de téléchargement : ' + e.message, 'error');
    }
  };

  // Filtrage
  const filtered = depots.filter(d =>
    (!filterYear || d.year === filterYear) &&
    (!filterMonth || d.month === filterMonth) &&
    (!filterUser || d.uploadedBy.toLowerCase().includes(filterUser.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Dépôt de Fichiers</h2>
          <p className="text-sm text-gray-500 mt-0.5">Gestion centralisée des fichiers des inspecteurs</p>
        </div>
        {canUpload && (
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition shadow-sm"
          >
            <Upload size={18} /> Déposer un fichier
          </button>
        )}
        <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} />
      </div>

      {/* Filtres */}
      <div className="bg-white rounded-xl shadow-sm border p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Année</label>
            <select className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50" value={filterYear} onChange={e => setFilterYear(e.target.value)}>
              <option value="">Toutes les années</option>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Mois</label>
            <select className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}>
              <option value="">Tous les mois</option>
              {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Déposant</label>
            <input
              type="text"
              placeholder="Rechercher par déposant..."
              className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50"
              value={filterUser}
              onChange={e => setFilterUser(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tableau des dépôts */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400">
            <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            Chargement des dépôts...
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FolderOpen size={48} className="text-gray-200 mx-auto mb-3" />
            <p className="text-gray-400 font-medium">Aucun dépôt trouvé</p>
            <p className="text-gray-300 text-sm mt-1">{canUpload ? 'Cliquez sur "Déposer un fichier" pour commencer.' : 'Aucun fichier disponible.'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3 font-semibold text-gray-600">Fichier</th>
                  <th className="p-3 font-semibold text-gray-600">Période</th>
                  <th className="p-3 font-semibold text-gray-600">Déposant</th>
                  <th className="p-3 font-semibold text-gray-600">Date de dépôt</th>
                  <th className="p-3 font-semibold text-gray-600">Taille</th>
                  <th className="p-3 text-right font-semibold text-gray-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(depot => (
                  <tr key={depot.id} className="border-b hover:bg-gray-50 transition-colors">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <FileText size={22} className={`shrink-0 ${getFileIcon(depot.originalName)}`} />
                        <div>
                          <p className="font-semibold text-gray-800">{depot.name}</p>
                          <p className="text-xs text-gray-400 truncate max-w-[200px]">{depot.originalName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-gray-400" />
                        <span className="font-medium text-gray-700">{depot.month} {depot.year}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <User size={14} className="text-gray-400" />
                        <span className="text-gray-700">{depot.uploadedBy}</span>
                      </div>
                    </td>
                    <td className="p-3 text-gray-500 text-xs whitespace-nowrap">{formatDate(depot.uploadedAt)}</td>
                    <td className="p-3 text-gray-500 text-xs">{formatSize(depot.fileSize)}</td>
                    <td className="p-3">
                      <div className="flex justify-end items-center gap-1">
                        {canDownload(depot) && (
                          <button
                            onClick={() => handleDownload(depot)}
                            className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-50 transition"
                            title="Télécharger"
                          >
                            <Download size={17} />
                          </button>
                        )}
                        {canModify(depot) && (
                          <>
                            <button
                              onClick={() => setEditModal({ isOpen: true, depot, name: depot.name, year: depot.year, month: depot.month })}
                              className="p-1.5 rounded-lg text-orange-500 hover:bg-orange-50 transition"
                              title="Modifier"
                            >
                              <Edit size={17} />
                            </button>
                            <button
                              onClick={() => setDeleteModal({ isOpen: true, depot })}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition"
                              title="Supprimer"
                            >
                              <Trash2 size={17} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer stats */}
        {!loading && filtered.length > 0 && (
          <div className="px-4 py-2.5 bg-gray-50 border-t text-xs text-gray-500 flex justify-between items-center">
            <span>{filtered.length} dépôt(s) affiché(s)</span>
            <span>Total : {formatSize(filtered.reduce((sum, d) => sum + (d.fileSize || 0), 0))}</span>
          </div>
        )}
      </div>

      {/* ======== MODAL DÉPÔT ======== */}
      <Modal isOpen={uploadModal.isOpen} title="Informations du fichier" onClose={() => setUploadModal({ ...uploadModal, isOpen: false })} hideClose={uploading}>
        <div className="space-y-4">
          {/* Aperçu du fichier sélectionné */}
          {uploadModal.file && (
            <div className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <FileText size={24} className={getFileIcon(uploadModal.file.name)} />
              <div className="min-w-0">
                <p className="font-medium text-gray-800 text-sm truncate">{uploadModal.file.name}</p>
                <p className="text-xs text-gray-500">{formatSize(uploadModal.file.size)}</p>
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-bold mb-1">Nom du fichier <span className="text-red-500">*</span></label>
            <input
              type="text"
              className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={uploadModal.name}
              onChange={e => setUploadModal({ ...uploadModal, name: e.target.value })}
              placeholder="Ex: Rapport Inspection Mali - Mars 2025"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold mb-1">Année <span className="text-red-500">*</span></label>
              <select
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                value={uploadModal.year}
                onChange={e => setUploadModal({ ...uploadModal, year: e.target.value })}
              >
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Mois <span className="text-red-500">*</span></label>
              <select
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                value={uploadModal.month}
                onChange={e => setUploadModal({ ...uploadModal, month: e.target.value })}
              >
                {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              onClick={() => setUploadModal({ ...uploadModal, isOpen: false })}
              disabled={uploading}
              className="px-4 py-2 border rounded-lg hover:bg-gray-100 font-medium disabled:opacity-50"
            >
              <X size={16} className="inline mr-1" /> Annuler
            </button>
            <button
              onClick={handleUploadConfirm}
              disabled={uploading}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold flex items-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> Envoi...</>
              ) : (
                <><Check size={16} /> Déposer</>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* ======== MODAL MODIFICATION ======== */}
      <Modal isOpen={editModal.isOpen} title="Modifier les informations" onClose={() => setEditModal({ ...editModal, isOpen: false })}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1">Nom du fichier</label>
            <input
              type="text"
              className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              value={editModal.name}
              onChange={e => setEditModal({ ...editModal, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-bold mb-1">Année</label>
              <select
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                value={editModal.year}
                onChange={e => setEditModal({ ...editModal, year: e.target.value })}
              >
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1">Mois</label>
              <select
                className="w-full border p-2.5 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                value={editModal.month}
                onChange={e => setEditModal({ ...editModal, month: e.target.value })}
              >
                {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setEditModal({ ...editModal, isOpen: false })} className="px-4 py-2 border rounded-lg hover:bg-gray-100 font-medium">Annuler</button>
            <button onClick={handleEdit} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold flex items-center gap-2">
              <Check size={16} /> Enregistrer
            </button>
          </div>
        </div>
      </Modal>

      {/* ======== MODAL SUPPRESSION ======== */}
      <Modal isOpen={deleteModal.isOpen} title="Confirmer la suppression" onClose={() => setDeleteModal({ isOpen: false, depot: null })}>
        <div>
          <p className="text-gray-700 mb-2">Êtes-vous sûr de vouloir supprimer ce dépôt ?</p>
          {deleteModal.depot && (
            <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-lg mb-5">
              <FileText size={20} className="text-red-400 shrink-0" />
              <div>
                <p className="font-semibold text-gray-800">{deleteModal.depot.name}</p>
                <p className="text-xs text-gray-500">{deleteModal.depot.month} {deleteModal.depot.year} · {deleteModal.depot.uploadedBy}</p>
              </div>
            </div>
          )}
          <p className="text-sm text-red-600 mb-5">⚠ Cette action est irréversible. Le fichier sera définitivement supprimé.</p>
          <div className="flex justify-end gap-3">
            <button onClick={() => setDeleteModal({ isOpen: false, depot: null })} className="px-4 py-2 border rounded-lg hover:bg-gray-100 font-medium">Annuler</button>
            <button onClick={handleDelete} className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-bold flex items-center gap-2">
              <Trash2 size={16} /> Supprimer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DepotPage;
