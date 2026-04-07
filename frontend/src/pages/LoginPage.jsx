import { useState, useContext } from 'react';
import { ShieldAlert, Globe, AlertTriangle, Info } from 'lucide-react';
import { api } from '../api.js';
import { LangContext } from '../config/contexts.js';

const LoginPage = ({ onLogin, users, colors, lang, setLang, t, onUpdateUser }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [requirePassChange, setRequirePassChange] = useState(false);
  const [tempUser, setTempUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const data = await api.login(username, password);
      localStorage.setItem('ramp_token', data.token);
      localStorage.setItem('ramp_user', JSON.stringify(data.user));
      if (data.user.mustChangePassword) {
        setTempUser(data.user);
        setRequirePassChange(true);
        setError('');
      } else {
        onLogin(data.user);
      }
    } catch (err) {
      setError(err.message || t.invalid_credentials || 'Identifiants incorrects.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setError(t.pwd_mismatch || 'Les mots de passe ne correspondent pas.');
      return;
    }
    if (newPassword.length < 5) {
      setError(t.pwd_short || 'Le mot de passe doit contenir au moins 5 caractères.');
      return;
    }
    try {
      const data = await api.changePassword(tempUser.username, password, newPassword);
      localStorage.setItem('ramp_token', data.token);
      localStorage.setItem('ramp_user', JSON.stringify(data.user));
      if (onUpdateUser) onUpdateUser(data.user);
      onLogin(data.user);
    } catch (err) {
      setError(err.message || 'Erreur lors du changement de mot de passe');
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-[#F6F6F6] font-sans">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#0a2342] via-[#17508f] to-[#0a2342] relative overflow-hidden flex-col justify-between p-12">
        <div className="absolute top-[-15%] left-[-10%] w-[30rem] h-[30rem] bg-blue-500 rounded-full mix-blend-screen filter blur-[100px] opacity-30"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[25rem] h-[25rem] bg-cyan-400 rounded-full mix-blend-screen filter blur-[100px] opacity-20"></div>

        <div className="relative z-10 flex items-center">
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center text-center mt-[-10%]">

          <h1 className="text-6xl font-black tracking-[0.2em] text-white mb-6 drop-shadow-md">RAMP</h1>
          <p className="text-xl font-medium text-blue-100 max-w-lg leading-relaxed">{t.app_name}</p>
        </div>

        <div className="relative z-10 text-sm text-blue-200/60 font-medium">
          {t.copyright || '© UEMOA / DATC / URSAC'}
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex flex-col relative justify-center items-center p-6 sm:p-12">
        <div className="absolute top-6 right-6 flex p-1 bg-gray-200/60 rounded-xl shadow-inner">
          {['fr', 'en', 'pt'].map(l => (
            <button
              key={l}
              onClick={() => setLang(l)}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all duration-300 ${lang === l ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="w-full max-w-md">


          <div className="bg-[#F6F6F6] p-8 sm:p-10 rounded-[2rem] relative z-10 w-full">
            <div className="mb-8">
              <h2 className="text-3xl font-black text-[#205691] mb-2">{t.login || 'Connexion'}</h2>
              <p className="text-[#205691]/80 text-sm font-medium">{t.login_subtitle || 'Veuillez vous identifier pour accéder à la plateforme.'}</p>
            </div>

            {error && (
              <div className="bg-red-100 border-l-4 border-red-500 text-red-800 p-4 rounded-r-xl mb-6 text-sm font-semibold flex items-center gap-3 transition-all">
                <AlertTriangle size={20} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {requirePassChange ? (
              <form onSubmit={handleChangePassword} className="space-y-5">
                <div className="p-4 bg-[#205691]/10 text-[#205691] text-sm rounded-xl border border-[#205691]/20 font-medium flex gap-3">
                  <Info size={20} className="shrink-0 text-[#205691] mt-0.5" />
                  <span>{t.mandatory_pwd_change || 'Première connexion : modification obligatoire du mot de passe.'}</span>
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#205691] mb-1.5 ml-1">{t.new_password || 'Nouveau mot de passe'}</label>
                  <input type="password" className="w-full px-4 py-3.5 bg-white border border-gray-300 text-[#205691] placeholder-gray-400 rounded-xl focus:ring-4 focus:ring-[#205691]/10 focus:border-[#205691] outline-none transition-all font-medium" value={newPassword} onChange={e => setNewPassword(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[#205691] mb-1.5 ml-1">{t.confirm_password || 'Confirmer le mot de passe'}</label>
                  <input type="password" className="w-full px-4 py-3.5 bg-white border border-gray-300 text-[#205691] placeholder-gray-400 rounded-xl focus:ring-4 focus:ring-[#205691]/10 focus:border-[#205691] outline-none transition-all font-medium" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
                </div>
                <button type="submit" className="w-full mt-2 py-4 text-white bg-[#205691] rounded-xl font-bold transition-all shadow-lg hover:bg-[#17508f] hover:shadow-[#205691]/20 active:scale-[0.98]">
                  {t.save_and_login || 'Enregistrer et se connecter'}
                </button>
              </form>
            ) : forgotMode ? (
              <div className="space-y-6">
                <div className="p-6 bg-orange-50 border border-orange-200 rounded-2xl text-center">
                  <ShieldAlert className="mx-auto text-orange-500 mb-4" size={36} />
                  <p className="text-sm text-orange-900 font-medium leading-relaxed">{t.contact_admin || 'Veuillez contacter votre administrateur ou coordonnateur pour réinitialiser votre mot de passe.'}</p>
                </div>
                <button onClick={() => setForgotMode(false)} className="w-full border-2 border-[#205691]/20 text-[#205691] font-bold py-3.5 rounded-xl hover:bg-[#205691]/5 hover:border-[#205691]/40 transition-all">
                  {t.back_to_login || 'Retour à la connexion'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-[#205691] mb-1.5 ml-1">{t.username || "Nom d'utilisateur"}</label>
                  <input type="text" className="w-full px-4 py-3.5 bg-white border border-gray-300 text-[#205691] placeholder-gray-400 rounded-xl focus:ring-4 focus:ring-[#205691]/10 focus:border-[#205691] outline-none transition-all font-medium" value={username} onChange={e => setUsername(e.target.value)} required placeholder="Saisissez votre identifiant" />
                </div>
                <div>
                  <div className="flex justify-between items-center mb-1.5 ml-1 mr-1">
                    <label className="block text-sm font-bold text-[#205691]">{t.password || 'Mot de passe'}</label>
                  </div>
                  <input type="password" className="w-full px-4 py-3.5 bg-white border border-gray-300 text-[#205691] placeholder-gray-400 rounded-xl focus:ring-4 focus:ring-[#205691]/10 focus:border-[#205691] outline-none transition-all font-medium" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
                </div>
                <div className="flex justify-end">
                  <button type="button" onClick={() => setForgotMode(true)} className="text-sm font-bold text-[#17508f] hover:text-[#205691] transition-colors">{t.forgot_password || 'Mot de passe oublié ?'}</button>
                </div>
                <button type="submit" className="w-full mt-4 py-4 text-white bg-[#205691] rounded-xl font-bold transition-all shadow-lg hover:bg-[#17508f] hover:shadow-[#205691]/20 active:scale-[0.98]">
                  {t.login || 'Connexion'}
                </button>
              </form>
            )}
          </div>

          <div className="mt-8 flex flex-col items-center justify-center relative z-10 w-full">
            <img
              src="logo_uemoa.png"
              alt="Logo UEMOA"
              className="h-24 w-auto object-contain mix-blend-multiply"
              onError={(e) => {
                e.target.style.display = 'none';
                document.getElementById('fallback-uemoa-logo').style.display = 'flex';
              }}
            />
            <div id="fallback-uemoa-logo" style={{ display: 'none' }} className="h-24 flex-col items-center justify-center text-[#205691] opacity-60">
              <Globe size={48} className="mb-2" />
              <span className="font-black tracking-widest text-lg">UEMOA</span>
            </div>
          </div>

          <div className="lg:hidden mt-6 text-center text-sm font-semibold text-gray-400">
            {t.copyright || '© UEMOA / DATC / URSAC'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
