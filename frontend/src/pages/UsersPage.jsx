import { useState, useEffect, useContext } from 'react';
import { Plus, List, Eye, Edit, FileText, Lock, ToggleRight, ToggleLeft, Unlock } from 'lucide-react';
import { api } from '../api.js';
import { LangContext, AuthContext } from '../config/contexts.js';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import Modal from '../components/Modal.jsx';

const UsersPage = ({ showToast }) => {
  const { t } = useContext(LangContext);
  const { user, users, setUsers, auditLogs, addAuditLog } = useContext(AuthContext);
  
  const { items: sortedUsers, requestSort: requestSortUsers, sortConfig: sortUsers } = useSortableTable(users);
  const { items: sortedAudit, requestSort: requestSortAudit, sortConfig: sortAudit } = useSortableTable(auditLogs);

  const [showLogs, setShowLogs] = useState(false);
  const [stateOptions, setStateOptions] = useState([]);
  const [revealedPasswords, setRevealedPasswords] = useState({});
  const [adminAuthModal, setAdminAuthModal] = useState({ isOpen: false, targetUserId: null, adminPwd: '' });
  const [userModal, setUserModal] = useState({ isOpen: false, mode: 'add', formData: { fullName: '', username: '', role: 'Coordonnateur Régional', state: '', password: '' } });
  const [userLogsModal, setUserLogsModal] = useState({ isOpen: false, user: null });

  useEffect(() => {
    api.getSettings().then(settings => {
      const states = settings.filter(s => s.type === 'states' && s.isActive !== false).map(s => s.label);
      setStateOptions(['URSAC', ...states]);
    }).catch(() => setStateOptions(['URSAC']));
  }, []);

  const isMainAdmin = user?.role?.includes('Admin') || user?.username?.toLowerCase() === 'admin';

  const handleResetPwd = async (userObj) => { 
    try {
      const newPwd = Math.random().toString(36).slice(-8);
      await api.updateUser(userObj.id, { ...userObj, password: newPwd, mustChangePassword: true, tempPassword: newPwd });
      const freshUsers = await api.getUsers();
      setUsers(freshUsers);
      
      const subject = encodeURIComponent("Réinitialisation de votre compte RAMP");
      const body = encodeURIComponent(`Bonjour ${userObj.fullName || ''},\n\nSuite à votre demande, votre mot de passe pour l'application RAMP a été généré automatiquement.\n\nVos nouveaux identifiants de connexion sont :\n\n- Nom d'utilisateur : ${userObj.username}\n- Mot de passe temporaire : ${newPwd}\n\nUn changement de mot de passe vous sera exigé à votre prochaine connexion pour garantir la sécurité de votre compte.\n\nCordialement,\nL'équipe RAMP`);
      window.location.href = `mailto:${userObj.username}?subject=${subject}&body=${body}`;
      
      if (showToast) showToast(`Mot de passe réinitialisé. Client de messagerie ouvert pour ${userObj.username}.`, 'success'); 
      addAuditLog(`Réinitialisation et envoi email (mailto): ${userObj.username}`);
    } catch(e) {
      if (showToast) showToast('Erreur: ' + e.message, 'error');
    }
  };
  const attemptReveal = (targetUserId) => { if (isMainAdmin) { setAdminAuthModal({ isOpen: true, targetUserId, adminPwd: '' }); } else { showToast("Seul l'Administrateur principal peut démasquer les mots de passe.", "error"); } };
  const confirmReveal = async () => { try { await api.verifyPassword(adminAuthModal.adminPwd); setRevealedPasswords({ ...revealedPasswords, [adminAuthModal.targetUserId]: true }); addAuditLog(`Démasquage de mot de passe du user ID: ${adminAuthModal.targetUserId}`); setAdminAuthModal({ isOpen: false, targetUserId: null, adminPwd: '' }); showToast("Autorisation accordée.", "success"); } catch { showToast("Mot de passe administrateur incorrect.", "error"); } };

  const toggleUserStatus = async (id) => {
    const u = users.find(u => u.id === id);
    if (u.username?.toLowerCase() === 'admin' || u.id === user.id) { if (showToast) showToast("Impossible de désactiver son propre compte ou le compte Admin principal.", "error"); return; }
    try { await api.toggleUserStatus(id); const freshUsers = await api.getUsers(); setUsers(freshUsers); if (showToast) showToast('Statut utilisateur mis à jour', 'success'); } catch(e) { if (showToast) showToast('Erreur: ' + e.message, 'error'); }
  };

  const handleSaveUser = async () => {
    const { mode, formData } = userModal;
    if (!formData.fullName || !formData.username || !formData.role) { if (showToast) showToast('Veuillez remplir tous les champs obligatoires.', 'error'); return; }
    if (mode === 'add' && !formData.password) { if (showToast) showToast('Le mot de passe est obligatoire pour un nouvel utilisateur.', 'error'); return; }
    try {
      if (mode === 'add') {
        if (users.some(u => u.username.toLowerCase() === formData.username.toLowerCase())) { if (showToast) showToast('Ce nom d\'utilisateur existe déjà.', 'error'); return; }
        await api.createUser(formData); if (showToast) showToast('Utilisateur créé avec succès.', 'success');
      } else {
        if (users.some(u => u.id !== formData.id && u.username.toLowerCase() === formData.username.toLowerCase())) { if (showToast) showToast('Ce nom d\'utilisateur existe déjà.', 'error'); return; }
        await api.updateUser(formData.id, formData); if (showToast) showToast('Utilisateur modifié avec succès.', 'success');
      }
      const freshUsers = await api.getUsers(); setUsers(freshUsers);
      setUserModal({ isOpen: false, mode: 'add', formData: { fullName: '', username: '', role: 'Coordonnateur Régional', password: '' } });
    } catch(e) { if (showToast) showToast('Erreur: ' + e.message, 'error'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">{t.users}</h2>
        <div className="flex gap-2 w-full md:w-auto">
          {isMainAdmin && (<button onClick={() => setUserModal({ isOpen: true, mode: 'add', formData: { fullName: '', username: '', role: 'Coordonnateur Régional', state: '', password: '' } })} className="flex-1 md:flex-none justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 font-medium transition"><Plus size={18} /> {t.add || 'Ajouter'}</button>)}
          <button onClick={() => setShowLogs(!showLogs)} className="flex-1 md:flex-none justify-center px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 flex items-center gap-2 font-medium transition"><List size={18} /> {showLogs ? t.hide_logs : t.show_logs}</button>
        </div>
      </div>

      {!showLogs ? (
        <div className="bg-white p-6 rounded-xl shadow-sm border overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-3 cursor-pointer select-none" onClick={() => requestSortUsers('fullName')}>Nom et Prénom <SortIcon columnKey="fullName" sortConfig={sortUsers} /></th>
                <th className="p-3 cursor-pointer select-none" onClick={() => requestSortUsers('username')}>{t.username} (Courriel) <SortIcon columnKey="username" sortConfig={sortUsers} /></th>
                <th className="p-3 cursor-pointer select-none" onClick={() => requestSortUsers('role')}>Rôle <SortIcon columnKey="role" sortConfig={sortUsers} /></th>
                <th className="p-3 cursor-pointer select-none" onClick={() => requestSortUsers('state')}>État <SortIcon columnKey="state" sortConfig={sortUsers} /></th>
                <th className="p-3 cursor-pointer select-none" onClick={() => requestSortUsers('isActive')}>Statut <SortIcon columnKey="isActive" sortConfig={sortUsers} /></th>
                <th className="p-3">{t.password}</th>
                <th className="p-3 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody>
              {sortedUsers.map(u => (
                <tr key={u.id} className={`border-b hover:bg-gray-50 ${u.isActive === false ? 'opacity-75' : ''}`}>
                  <td className="p-3 font-medium text-gray-800 whitespace-nowrap">{u.fullName || '-'}</td>
                  <td className="p-3 font-bold"><div className="flex items-center gap-2"><div className={`w-8 h-8 rounded-full ${u.isActive === false ? 'bg-gray-200 text-gray-500' : 'bg-blue-100 text-blue-800'} flex items-center justify-center shrink-0`}>{u.username[0]?.toUpperCase()}</div><span className="truncate">{u.username}</span></div></td>
                  <td className="p-3"><span className={`px-2 py-1 rounded text-xs whitespace-nowrap ${u.isActive === false ? 'bg-gray-200 text-gray-600' : 'bg-blue-50 text-blue-700'}`}>{u.role}</span></td>
                  <td className="p-3">{u.state ? <span className="px-2 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-indigo-50 text-indigo-700 border border-indigo-200">{u.state}</span> : <span className="text-gray-300 text-xs italic">—</span>}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${u.isActive !== false ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>{u.isActive !== false ? 'Actif' : 'Inactif'}</span></td>
                  <td className="p-3 font-mono"><div className="flex items-center gap-2">{revealedPasswords[u.id] ? (u.tempPassword ? <span className="text-green-700 font-bold">{u.tempPassword}</span> : <span className="text-xs italic text-gray-400">Modifié par l'utilisateur</span>) : '••••••••'}{!revealedPasswords[u.id] && (<button onClick={() => attemptReveal(u.id)} className="text-gray-400 hover:text-blue-600" title="Démasquer"><Eye size={16} /></button>)}</div></td>
                  <td className="p-3 text-right">
                    <div className="flex justify-end items-center gap-1">
                      <button onClick={() => toggleUserStatus(u.id)} className={`p-1.5 rounded transition ${u.isActive !== false ? 'text-orange-500 hover:bg-orange-50' : 'text-green-600 hover:bg-green-50'}`} title={u.isActive !== false ? 'Désactiver' : 'Activer'}>{u.isActive !== false ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}</button>
                      <button onClick={() => setUserModal({ isOpen: true, mode: 'edit', formData: { ...u, password: '' } })} className="p-1.5 rounded text-blue-500 hover:bg-blue-50 transition" title={t.edit}><Edit size={18} /></button>
                      <button onClick={() => setUserLogsModal({ isOpen: true, user: u })} className="p-1.5 rounded text-blue-500 hover:bg-blue-50 transition" title="Voir l'historique"><FileText size={18} /></button>
                      <button onClick={() => handleResetPwd(u)} className="p-1.5 rounded text-orange-500 hover:bg-orange-50 transition" title={t.reset_pwd}><Lock size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-xl shadow-sm border flex flex-col h-[70vh]">
          <h3 className="font-bold mb-4 shrink-0">{t.audit_logs}</h3>
          <div className="flex-1 overflow-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100 sticky top-0">
                <tr>
                  <th className="p-3 cursor-pointer select-none" onClick={() => requestSortAudit('timestamp')}>Date & Heure <SortIcon columnKey="timestamp" sortConfig={sortAudit} /></th>
                  <th className="p-3 cursor-pointer select-none" onClick={() => requestSortAudit('user')}>Utilisateur <SortIcon columnKey="user" sortConfig={sortAudit} /></th>
                  <th className="p-3 cursor-pointer select-none" onClick={() => requestSortAudit('action')}>Action Réalisée <SortIcon columnKey="action" sortConfig={sortAudit} /></th>
                </tr>
              </thead>
              <tbody>
                {sortedAudit.map(log => (<tr key={log.id} className="border-b hover:bg-gray-50"><td className="p-3 text-gray-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td><td className="p-3 font-medium">{log.user || 'Système'}</td><td className="p-3">{log.action}</td></tr>))}
                {auditLogs.length === 0 && <tr><td colSpan="3" className="p-3 text-center text-gray-500">Aucun log</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={userModal.isOpen} title={userModal.mode === 'add' ? "Ajouter un utilisateur" : "Modifier l'utilisateur"} onClose={() => setUserModal({ ...userModal, isOpen: false })} hideClose={true}>
        <div className="space-y-4">
          <div><label className="block text-sm font-bold mb-1">Nom et Prénom</label><input type="text" className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={userModal.formData.fullName || ''} onChange={(e) => setUserModal({ ...userModal, formData: { ...userModal.formData, fullName: e.target.value } })} placeholder="Ex: Jean Dupont" /></div>
          <div><label className="block text-sm font-bold mb-1">Nom d'utilisateur (Courriel)</label><input type="text" className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={userModal.formData.username || ''} onChange={(e) => setUserModal({ ...userModal, formData: { ...userModal.formData, username: e.target.value } })} placeholder="Ex: jdupont@email.com" /></div>
          <div><label className="block text-sm font-bold mb-1">Rôle</label><select className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={userModal.formData.role || 'Coordonnateur Régional'} onChange={(e) => setUserModal({ ...userModal, formData: { ...userModal.formData, role: e.target.value } })}><option value="Administrateur">Administrateur</option><option value="Coordonnateur Régional">Coordonnateur Régional</option><option value="Coordonnateur National">Coordonnateur National</option></select></div>
          <div><label className="block text-sm font-bold mb-1">État de provenance</label><select className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none bg-white" value={userModal.formData.state || ''} onChange={(e) => setUserModal({ ...userModal, formData: { ...userModal.formData, state: e.target.value } })}><option value="">— Aucun —</option>{stateOptions.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
          <div><label className="block text-sm font-bold mb-1">{userModal.mode === 'add' ? "Mot de passe temporaire" : "Nouveau mot de passe (optionnel)"}</label><input type="text" className="w-full border p-2 rounded focus:ring-2 focus:ring-blue-500 outline-none" value={userModal.formData.password || ''} onChange={(e) => setUserModal({ ...userModal, formData: { ...userModal.formData, password: e.target.value } })} placeholder={userModal.mode === 'add' ? "Mot de passe provisoire" : "Laisser vide pour ne pas modifier"} /><p className="text-xs text-gray-500 mt-1.5 leading-tight">{userModal.mode === 'add' ? "L'utilisateur devra obligatoirement modifier ce mot de passe lors de sa première connexion." : "S'il est renseigné, l'utilisateur devra le modifier à la prochaine connexion."}</p></div>
          <div className="flex justify-end gap-3 mt-6">
            <button onClick={() => setUserModal({ ...userModal, isOpen: false })} className="px-4 py-2 border rounded hover:bg-gray-100 font-medium">{t.cancel || 'Annuler'}</button>
            <button onClick={handleSaveUser} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 font-medium">{t.save || 'Enregistrer'}</button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={adminAuthModal.isOpen} title="Autorisation" onClose={() => setAdminAuthModal({ ...adminAuthModal, isOpen: false })}>
        <p className="mb-4 text-sm text-gray-600">Entrez votre mot de passe administrateur pour démasquer ce mot de passe.</p>
        <input type="password" placeholder={t.password} value={adminAuthModal.adminPwd} onChange={(e) => setAdminAuthModal({ ...adminAuthModal, adminPwd: e.target.value })} className="w-full border p-3 rounded-lg mb-4 focus:ring-2 focus:ring-blue-500 outline-none" />
        <button onClick={confirmReveal} className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg flex justify-center items-center gap-2 hover:bg-blue-700"><Unlock size={18} /> Confirmer</button>
      </Modal>

      <Modal isOpen={userLogsModal.isOpen} title={`Historique de : ${userLogsModal.user?.fullName || userLogsModal.user?.username}`} onClose={() => setUserLogsModal({ isOpen: false, user: null })}>
        <div className="max-h-[60vh] overflow-y-auto">
          <table className="w-full text-sm text-left border"><thead className="bg-gray-100 sticky top-0"><tr><th className="p-3 border-b">Date & Heure</th><th className="p-3 border-b">Action Réalisée</th></tr></thead>
            <tbody>{auditLogs.filter(log => log.user === userLogsModal.user?.username).map(log => (<tr key={log.id} className="border-b hover:bg-gray-50"><td className="p-3 text-gray-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td><td className="p-3 font-medium">{log.action}</td></tr>))}{auditLogs.filter(log => log.user === userLogsModal.user?.username).length === 0 && (<tr><td colSpan="2" className="p-4 text-center text-gray-500">Aucun historique disponible pour cet utilisateur.</td></tr>)}</tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};

export default UsersPage;
