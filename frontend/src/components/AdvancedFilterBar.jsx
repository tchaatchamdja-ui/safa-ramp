import { useContext } from 'react';
import { Search, RotateCcw } from 'lucide-react';
import { LangContext } from '../config/contexts.js';

const AdvancedFilterBar = ({
  filters,
  showSearch = true,
  showYear = true,
  showTrimestre = true,
  showState = true,
  showOperator = true,
  showAircraft = true,
  showImmat = true,
  showCat = true,
  showAction = true,
  showStatus = true
}) => {
  const { t } = useContext(LangContext);
  return (
    <div className="flex flex-col gap-3 bg-white p-4 rounded-xl shadow-sm border print:hidden w-full">
      {/* Première Ligne */}
      <div className="flex flex-wrap items-center gap-3 w-full">
        {showSearch && (
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
            <input
              type="text"
              placeholder={t.search}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded text-sm outline-none bg-gray-50 focus:border-blue-500 transition-colors"
              value={filters.searchText} onChange={e => filters.setSearchText(e.target.value)}
            />
          </div>
        )}
        {showYear && (
          <select className="flex-1 min-w-[100px] w-full border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterYear} onChange={e => filters.setFilterYear(e.target.value)}>
            <option value="ALL">{t.all_years || 'Année'}</option>
            {filters.years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
        {showTrimestre && (
          <select className="flex-1 min-w-[100px] w-full border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterTrimestre} onChange={e => filters.setFilterTrimestre(e.target.value)}>
            <option value="ALL">{t.trimestre || 'Trimestre'}</option>
            <option value="T1">T1 (Jan-Mar)</option>
            <option value="T2">T2 (Avr-Juin)</option>
            <option value="T3">T3 (Juil-Sep)</option>
            <option value="T4">T4 (Oct-Déc)</option>
          </select>
        )}
        {showState && (
          <select className="flex-1 min-w-[120px] w-full border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterState} onChange={e => filters.setFilterState(e.target.value)}>
            <option value="ALL">{t.all_states || 'Pays'}</option>
            {filters.states.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
        {showOperator && (
          <select className="flex-1 min-w-[140px] w-full border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterExploitant} onChange={e => filters.setFilterExploitant(e.target.value)}>
            <option value="ALL">{t.all_operators || 'Exploitant'}</option>
            {filters.exploitants.map(op => <option key={op} value={op}>{op}</option>)}
          </select>
        )}
      </div>

      {/* Deuxième Ligne */}
      <div className="flex flex-wrap items-center gap-3 w-full">
        {showAircraft && (
          <select className="flex-1 min-w-[120px] border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterAeronef} onChange={e => filters.setFilterAeronef(e.target.value)}>
            <option value="ALL">{t.all_aircrafts || 'Aéronef'}</option>
            {filters.aeronefs.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
        {showImmat && (
          <select className="flex-1 min-w-[130px] border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterImmat} onChange={e => filters.setFilterImmat(e.target.value)}>
            <option value="ALL">{t.registration || 'Immatriculation'}</option>
            {filters.immatriculations.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
        )}
        {showCat && (
          <select className="flex-1 min-w-[100px] border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterCat} onChange={e => filters.setFilterCat(e.target.value)}>
            <option value="ALL">{t.all_cats || 'Catégorie'}</option>
            {['1', '2', '3', 'G'].map(cat => <option key={cat} value={cat}>Cat {cat}</option>)}
          </select>
        )}
        {showAction && (
          <select className="flex-1 min-w-[100px] border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterAction} onChange={e => filters.setFilterAction(e.target.value)}>
            <option value="ALL">{t.actions || 'Action'}</option>
            {filters.actionsList.map(act => <option key={act} value={act}>Act {act}</option>)}
          </select>
        )}
        {showStatus && (
          <select className="flex-1 min-w-[120px] border border-gray-300 p-2 rounded text-sm outline-none bg-gray-50 focus:border-blue-500" value={filters.filterStatus} onChange={e => filters.setFilterStatus(e.target.value)}>
            <option value="ALL">Statut (Tous)</option>
            {filters.statusList.map(st => <option key={st} value={st}>{st}</option>)}
          </select>
        )}
        <button onClick={filters.resetFilters} className="flex-shrink-0 flex items-center justify-center p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded transition border border-gray-300" title={t.reset}>
          <RotateCcw size={18} />
        </button>
      </div>
    </div>
  );
};

export default AdvancedFilterBar;
