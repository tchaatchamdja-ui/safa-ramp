const getHeaders = () => {
  const token = localStorage.getItem('ramp_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

const handleResponse = async (res) => {
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const errorMsg = errorData.error || 'Erreur réseau';
    
    // Déconnexion globale si token expiré ou accès refusé
    if ((res.status === 401 || res.status === 403) && (errorMsg.includes('Token') || errorMsg.includes('Accès'))) {
      localStorage.removeItem('ramp_token');
      localStorage.removeItem('ramp_user');
      window.dispatchEvent(new Event('session-expired'));
    }
    
    throw new Error(errorMsg);
  }
  return res.json();
};

export const api = {
  // Auth
  login: async (username, password) => {
    const res = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    return handleResponse(res);
  },
  changePassword: async (username, oldPassword, newPassword) => {
    const res = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, oldPassword, newPassword }) });
    return handleResponse(res);
  },
  verifyPassword: async (password) => {
    const res = await fetch('/api/auth/verify-password', { method: 'POST', headers: getHeaders(), body: JSON.stringify({ password }) });
    return handleResponse(res);
  },
  
  // Users
  getUsers: async () => handleResponse(await fetch('/api/users', { headers: getHeaders() })),
  createUser: async (data) => handleResponse(await fetch('/api/users', { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) })),
  updateUser: async (id, data) => handleResponse(await fetch(`/api/users/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) })),
  toggleUserStatus: async (id) => handleResponse(await fetch(`/api/users/${id}/status`, { method: 'PATCH', headers: getHeaders() })),
  
  // Audit
  getAuditLogs: async () => handleResponse(await fetch('/api/users/audit', { headers: getHeaders() })),
  
  // Inspections
  getInspections: async () => handleResponse(await fetch('/api/inspections', { headers: getHeaders() })),
  importInspections: async (data) => handleResponse(await fetch('/api/inspections/import', { method: 'POST', headers: getHeaders(), body: JSON.stringify({ data }) })),
  deleteInspection: async (id) => handleResponse(await fetch(`/api/inspections/${id}`, { method: 'DELETE', headers: getHeaders() })),

  // Settings
  getSettings: async () => handleResponse(await fetch('/api/settings', { headers: getHeaders() })),
  createSetting: async (data) => handleResponse(await fetch('/api/settings', { method: 'POST', headers: getHeaders(), body: JSON.stringify(data) })),
  updateSetting: async (id, data) => handleResponse(await fetch(`/api/settings/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) })),
  toggleSettingStatus: async (id) => handleResponse(await fetch(`/api/settings/${id}/status`, { method: 'PATCH', headers: getHeaders() })),
  deleteSetting: async (id) => handleResponse(await fetch(`/api/settings/${id}`, { method: 'DELETE', headers: getHeaders() })),

  // Dépôt de fichiers
  getDepots: async () => handleResponse(await fetch('/api/depot', { headers: getHeaders() })),
  createDepot: async (formData) => {
    const token = localStorage.getItem('ramp_token');
    const res = await fetch('/api/depot', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: formData });
    return handleResponse(res);
  },
  updateDepot: async (id, data) => handleResponse(await fetch(`/api/depot/${id}`, { method: 'PUT', headers: getHeaders(), body: JSON.stringify(data) })),
  deleteDepot: async (id) => handleResponse(await fetch(`/api/depot/${id}`, { method: 'DELETE', headers: getHeaders() })),
  downloadDepot: async (id, filename) => {
    const token = localStorage.getItem('ramp_token');
    const res = await fetch(`/api/depot/${id}/download`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!res.ok) { 
      const err = await res.json().catch(() => ({}));
      const errorMsg = err.error || 'Erreur de téléchargement';
      if ((res.status === 401 || res.status === 403) && (errorMsg.includes('Token') || errorMsg.includes('Accès'))) {
        localStorage.removeItem('ramp_token'); localStorage.removeItem('ramp_user'); window.dispatchEvent(new Event('session-expired'));
      }
      throw new Error(errorMsg); 
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }
};
