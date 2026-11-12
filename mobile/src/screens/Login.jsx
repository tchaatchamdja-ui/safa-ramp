import { useState } from 'react';
import { api } from '../lib/api.js';
import { db } from '../lib/db.js';

export default function Login({ online, onLogged }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [mustChange, setMustChange] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = async ({ token, user }) => {
    await db.set('token', token);
    await db.set('user', user);
    onLogged(user);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      if (mustChange) {
        if (newPwd.length < 6) throw new Error('Le nouveau mot de passe doit contenir au moins 6 caractères.');
        await finish(await api.changePassword(username, password, newPwd));
      } else {
        const res = await api.login(username.trim(), password);
        if (res.user.mustChangePassword) { setMustChange(true); return; }
        await finish(res);
      }
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="login">
      <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" className="login-logo" />
      <h1>SAFA Terrain</h1>
      <p className="muted">Inspection sur l'aire de trafic — référentiel EASA</p>
      <form onSubmit={submit} className="card">
        <label>Identifiant<input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required disabled={mustChange} /></label>
        <label>Mot de passe<input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={mustChange} /></label>
        {mustChange && (
          <label>Nouveau mot de passe (1ʳᵉ connexion)
            <input type="password" autoComplete="new-password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        {!online && <p className="warn">Hors-ligne : la première connexion nécessite le réseau.</p>}
        <button className="btn btn-primary btn-block" disabled={busy || !online}>{busy ? '…' : mustChange ? 'Changer et continuer' : 'Se connecter'}</button>
      </form>
      <p className="muted small">Mêmes identifiants que le back-office RAMP.</p>
    </div>
  );
}
