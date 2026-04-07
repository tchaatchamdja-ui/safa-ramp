import { useContext } from 'react';
import { LayoutDashboard, BarChart2, List, Upload, AlertTriangle, Users, Settings, Menu, ShieldAlert, Inbox } from 'lucide-react';
import { AuthContext, ThemeContext, LangContext, NavigationContext } from '../config/contexts.js';

const Sidebar = () => {
  const { colors } = useContext(ThemeContext);
  const { t } = useContext(LangContext);
  const { currentRoute, setCurrentRoute, collapsed, setCollapsed } = useContext(NavigationContext);

  const { user } = useContext(AuthContext);
  const menu = [
    { id: 'dashboard', icon: LayoutDashboard, label: t.dashboard },
    { id: 'statistics', icon: BarChart2, label: t.statistics },
    { id: 'inspections', icon: List, label: t.inspections },
    { id: 'anomalies', icon: AlertTriangle, label: t.anomalies },
    ...(user?.role === 'Coordonnateur Régional' ? [] : [{ id: 'import', icon: Upload, label: t.import }]),
    { id: 'depot', icon: Inbox, label: 'Dépôt' },
    { id: 'users', icon: Users, label: t.users },
    { id: 'settings', icon: Settings, label: t.settings },
  ];

  return (
    <div className={`${colors.primary} text-white transition-all duration-300 flex flex-col ${collapsed ? 'w-20' : 'w-64'} print:hidden`}>
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'justify-between px-4'} border-b border-white/20 h-16 shrink-0`}>
        {!collapsed && (
          <div className="flex items-center gap-2 overflow-hidden">
            <img 
              src="logo_uemoa.png" 
              alt="Logo UEMOA" 
              className="h-8 bg-white p-1 rounded object-contain shrink-0"
              onError={(e) => { 
                e.target.style.display='none'; 
                document.getElementById('fallback-logo-sidebar').style.display='flex'; 
              }}
            />
            <div id="fallback-logo-sidebar" style={{display: 'none'}} className="items-center justify-center text-white">
              <ShieldAlert size={24} />
            </div>
            <span className="font-bold text-lg tracking-wider ml-1 truncate">RAMP</span>
          </div>
        )}
        <button 
          onClick={() => setCollapsed(!collapsed)} 
          className={`p-2 hover:bg-white/10 rounded-lg text-white transition ${collapsed ? 'w-full flex justify-center' : ''}`}
          title="Menu"
        >
          <Menu size={24} />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        {menu.map(item => (
          <button 
            key={item.id}
            onClick={() => setCurrentRoute(item.id)}
            className={`w-full flex items-center py-3 hover:bg-white/10 transition-colors ${currentRoute === item.id ? colors.active : ''} ${collapsed ? 'justify-center' : 'justify-start px-4 gap-4'}`}
            title={collapsed ? item.label : ''}
          >
            <item.icon size={22} className="shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </button>
        ))}
      </div>

      <div className="p-4 text-xs text-center border-t border-white/20 text-white/70 whitespace-nowrap overflow-hidden shrink-0">
        {!collapsed ? t.copyright : '©'}
      </div>
    </div>
  );
};

export default Sidebar;
