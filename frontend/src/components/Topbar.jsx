import { useContext } from 'react';
import { LogOut, Sun, Globe } from 'lucide-react';
import { AuthContext, ThemeContext, LangContext } from '../config/contexts.js';

const Topbar = () => {
  const { user, setUser, addAuditLog } = useContext(AuthContext);
  const { theme, setTheme, colors } = useContext(ThemeContext);
  const { lang, setLang, t } = useContext(LangContext);

  const handleLogout = () => {
    addAuditLog('Déconnexion manuelle');
    setUser(null);
  };

  return (
    <div className="bg-white h-16 border-b flex items-center justify-between px-4 md:px-6 shadow-sm shrink-0 print:hidden">
      <div className="flex items-center gap-4">
        <div className="font-semibold text-gray-700 text-lg hidden md:block truncate pr-4">
          {t.app_name}
        </div>
        <div className="font-semibold text-gray-700 text-lg md:hidden">RAMP</div>
      </div>

      <div className="flex items-center gap-4 md:gap-6">
        <div className="flex items-center gap-1 md:gap-2 text-sm">
          <Globe size={16} className="text-gray-500" />
          <select value={lang} onChange={e => setLang(e.target.value)} className="bg-transparent outline-none cursor-pointer text-gray-700">
            <option value="fr">FR</option>
            <option value="en">EN</option>
            <option value="pt">PT</option>
          </select>
        </div>
        <div className="flex items-center gap-1 md:gap-2 text-sm">
          <Sun size={16} className="text-gray-500" />
          <select value={theme} onChange={e => setTheme(e.target.value)} className="bg-transparent outline-none cursor-pointer text-gray-700">
            <option value="blue">Bleu</option>
            <option value="green">Vert</option>
            <option value="gray">Gris</option>
          </select>
        </div>
        
        <div className="h-6 w-px bg-gray-300 hidden sm:block"></div>
        
        <div className="flex items-center gap-3">
          <div className={`w-8 h-8 rounded-full ${colors.primary} text-white flex items-center justify-center font-bold`}>
            {user?.username?.charAt(0)}
          </div>
          <div className="text-sm hidden sm:block">
            <div className="font-bold text-gray-800 leading-tight">{user?.username}</div>
            <div className="text-xs text-gray-500">{user?.role}</div>
          </div>
        </div>

        <button onClick={handleLogout} className="text-gray-500 hover:text-red-500 transition ml-2" title={t.logout}>
          <LogOut size={20} />
        </button>
      </div>
    </div>
  );
};

export default Topbar;
