import { useState, useEffect, useContext } from 'react';
import { api } from '../api.js';
import { LangContext, ThemeContext } from '../config/contexts.js';
import { useAdvancedFilters } from '../hooks/useAdvancedFilters.jsx';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import AdvancedFilterBar from '../components/AdvancedFilterBar.jsx';

const Dashboard = ({ inspections }) => {
  const { t } = useContext(LangContext);
  const { colors } = useContext(ThemeContext);
  const [catWeights, setCatWeights] = useState({});

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const rawSettings = await api.getSettings();
        const cats = rawSettings.filter(s => s.type === 'categories');
        const weights = {};
        cats.forEach(c => {
          let key = c.label;
          if (c.label.includes('1')) key = '1';
          if (c.label.includes('2')) key = '2';
          if (c.label.includes('3')) key = '3';
          if (c.label.includes('G')) key = 'G';
          weights[key] = c.ponderation !== undefined && c.ponderation !== null ? parseFloat(c.ponderation) : 1;
        });
        setCatWeights(weights);
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    };
    fetchSettings();
  }, []);
  
  const filters = useAdvancedFilters(inspections);

  const totalInspections = filters.filteredInspections.length;
  const uniqueOperators = new Set(filters.filteredInspections.map(i => i.exploitant || 'Inconnu')).size;
  const totalEcarts = filters.filteredAnomalies.length;
  const totalItems = filters.filteredInspections.reduce((sum, i) => sum + (i.itemsInspectes || 0), 0);
  const ratio = totalInspections > 0 ? (totalEcarts / totalInspections).toFixed(2) : '0.00';
  
  const catCounts = filters.filteredAnomalies.reduce((acc, a) => {
    const cat = a.categorie || 'Autre';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, { '1': 0, '2': 0, '3': 0, 'G': 0 });

  const itemStats = {};
  const expStats = {};
  
  filters.filteredAnomalies.forEach(a => {
    const code = a.itemCode || 'Inconnu';
    const op = a.inspection.exploitant || 'Inconnu';
    const catWeight = catWeights[a.categorie] !== undefined ? catWeights[a.categorie] : 1;
    
    if (!itemStats[code]) itemStats[code] = { total: 0, 1: 0, 2: 0, 3: 0, 'G': 0 };
    itemStats[code].total += 1;
    itemStats[code][a.categorie] = (itemStats[code][a.categorie] || 0) + 1;
    
    if (!expStats[op]) expStats[op] = { total: 0, score: 0, itemsInspectes: 0, 1: 0, 2: 0, 3: 0, 'G': 0 };
    expStats[op].total += 1;
    expStats[op].score += catWeight;
    // itemsInspectes is summed per operator from inspection data (not per anomaly)
    expStats[op][a.categorie] = (expStats[op][a.categorie] || 0) + 1;
  });

  // Add itemsInspectes from inspection-level data (not anomaly-level)
  filters.filteredInspections.forEach(i => {
    const op = i.exploitant || 'Inconnu';
    if (expStats[op]) {
      expStats[op].itemsInspectes += (i.itemsInspectes || 0);
    }
  });

  const topItems = Object.entries(itemStats).sort((a,b) => b[1].total - a[1].total).slice(0, 5);
  // Score normalisé = score pondéré / items inspectés
  const topExploitants = Object.entries(expStats)
    .map(([op, counts]) => ({
      op, ...counts,
      scoreNorm: counts.itemsInspectes > 0 ? counts.score / counts.itemsInspectes : 0
    }))
    .sort((a, b) => b.scoreNorm - a.scoreNorm)
    .slice(0, 5);
  const { items: sortedTopExploitants, requestSort: requestSortExp, sortConfig: sortExp } = useSortableTable(topExploitants);

  return (
    <div className="space-y-6 flex flex-col min-h-full">
      <div className="flex justify-between items-center print:hidden shrink-0">
        <h2 className="text-2xl font-bold text-gray-800">{t.dashboard}</h2>
      </div>

      <div className="shrink-0 w-full">
        <AdvancedFilterBar 
          filters={filters} 
          showSearch={false} 
          showImmat={false} 
          showAction={false} 
        />
      </div>
      
      {/* KPI Cards - ligne 1 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 shrink-0">
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500 flex flex-col justify-center">
          <div className="text-gray-500 text-xs xl:text-sm font-semibold uppercase">{t.total_inspections}</div>
          <div className="text-2xl font-bold mt-1 text-gray-800">{totalInspections}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-indigo-500 flex flex-col justify-center">
          <div className="text-gray-500 text-xs xl:text-sm font-semibold uppercase">{t.total_operators}</div>
          <div className="text-2xl font-bold mt-1 text-gray-800">{uniqueOperators}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-teal-500 flex flex-col justify-center">
          <div className="text-gray-500 text-xs xl:text-sm font-semibold uppercase">Items Inspectés</div>
          <div className="text-2xl font-bold mt-1 text-gray-800">{totalItems}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-red-500 flex flex-col justify-center">
          <div className="text-gray-500 text-xs xl:text-sm font-semibold uppercase">Total Écarts</div>
          <div className="text-2xl font-bold mt-1 text-gray-800">{totalEcarts}</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-orange-500 flex flex-col justify-center">
          <div className="text-gray-500 text-xs xl:text-sm font-semibold uppercase">Ratio (Écarts/Insp)</div>
          <div className="text-2xl font-bold mt-1 text-gray-800">{ratio}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 shrink-0">
        <div className="bg-white p-3 rounded-lg shadow-sm border flex justify-between items-center">
          <span className="text-gray-600 font-medium text-sm">{t.cat1}</span>
          <span className="font-bold text-yellow-600 bg-yellow-100 px-3 py-1 rounded-full">{catCounts['1']}</span>
        </div>
        <div className="bg-white p-3 rounded-lg shadow-sm border flex justify-between items-center">
          <span className="text-gray-600 font-medium text-sm">{t.cat2}</span>
          <span className="font-bold text-orange-600 bg-orange-100 px-3 py-1 rounded-full">{catCounts['2']}</span>
        </div>
        <div className="bg-white p-3 rounded-lg shadow-sm border flex justify-between items-center">
          <span className="text-gray-600 font-medium text-sm">{t.cat3}</span>
          <span className="font-bold text-red-600 bg-red-100 px-3 py-1 rounded-full">{catCounts['3']}</span>
        </div>
        <div className="bg-white p-3 rounded-lg shadow-sm border flex justify-between items-center">
          <span className="text-gray-600 font-medium text-sm">{t.catG}</span>
          <span className="font-bold text-gray-600 bg-gray-100 px-3 py-1 rounded-full">{catCounts['G']}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 shrink-0">
        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border w-full">
          <h3 className="font-bold text-lg mb-3 text-gray-800">Top 5 des Items par Catégorie</h3>
          <div className="space-y-3">
            {topItems.map(([itemCode, counts]) => {
              const max = Math.max(...topItems.map(i => i[1].total), 1);
              const pct1 = ((counts['1'] || 0) / max) * 100;
              const pct2 = ((counts['2'] || 0) / max) * 100;
              const pct3 = ((counts['3'] || 0) / max) * 100;
              const pctG = ((counts['G'] || 0) / max) * 100;

              return (
                <div key={itemCode}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-bold text-gray-700">Item {itemCode}</span>
                    <span className="font-bold text-gray-800">{counts.total}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 flex overflow-hidden shadow-inner">
                    {pct1 > 0 && <div className="bg-yellow-400 h-full flex items-center justify-center text-[9px] font-bold text-yellow-900" style={{ width: `${pct1}%` }} title={`Cat 1: ${counts['1'] || 0}`}>{counts['1'] > (max*0.05) ? counts['1'] : ''}</div>}
                    {pct2 > 0 && <div className="bg-orange-500 h-full flex items-center justify-center text-[9px] font-bold text-white" style={{ width: `${pct2}%` }} title={`Cat 2: ${counts['2'] || 0}`}>{counts['2'] > (max*0.05) ? counts['2'] : ''}</div>}
                    {pct3 > 0 && <div className="bg-red-600 h-full flex items-center justify-center text-[9px] font-bold text-white" style={{ width: `${pct3}%` }} title={`Cat 3: ${counts['3'] || 0}`}>{counts['3'] > (max*0.05) ? counts['3'] : ''}</div>}
                    {pctG > 0 && <div className="bg-gray-400 h-full flex items-center justify-center text-[9px] font-bold text-white" style={{ width: `${pctG}%` }} title={`Cat G: ${counts['G'] || 0}`}>{counts['G'] > (max*0.05) ? counts['G'] : ''}</div>}
                  </div>
                </div>
              );
            })}
            {topItems.length === 0 && <div className="text-gray-400 italic text-sm">Aucun écart constaté</div>}
          </div>
          {topItems.length > 0 && (
            <div className="flex flex-wrap gap-4 mt-4 text-xs font-semibold justify-center">
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-400 shadow-sm"></span>Cat 1</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-500 shadow-sm"></span>Cat 2</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-600 shadow-sm"></span>Cat 3</div>
              <div className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-gray-400 shadow-sm"></span>Cat G</div>
            </div>
          )}
        </div>

        <div className="bg-white p-4 md:p-6 rounded-xl shadow-sm border w-full">
          <h3 className="font-bold text-lg mb-4 text-gray-800">Top 5 des Exploitants par Catégorie d'Écart</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-center border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="p-2 text-left font-semibold text-gray-600 cursor-pointer select-none" onClick={() => requestSortExp('op')}>Exploitant <SortIcon columnKey="op" sortConfig={sortExp} /></th>
                  <th className="p-2 font-semibold text-yellow-700 cursor-pointer select-none" onClick={() => requestSortExp('1')}>Cat 1 <SortIcon columnKey="1" sortConfig={sortExp} /></th>
                  <th className="p-2 font-semibold text-orange-700 cursor-pointer select-none" onClick={() => requestSortExp('2')}>Cat 2 <SortIcon columnKey="2" sortConfig={sortExp} /></th>
                  <th className="p-2 font-semibold text-red-700 cursor-pointer select-none" onClick={() => requestSortExp('3')}>Cat 3 <SortIcon columnKey="3" sortConfig={sortExp} /></th>
                  <th className="p-2 font-semibold text-gray-600 cursor-pointer select-none" onClick={() => requestSortExp('G')}>Cat G <SortIcon columnKey="G" sortConfig={sortExp} /></th>
                  <th className="p-2 font-bold text-gray-800 cursor-pointer select-none" onClick={() => requestSortExp('scoreNorm')}>Score (Pond./Items) <SortIcon columnKey="scoreNorm" sortConfig={sortExp} /></th>
                </tr>
              </thead>
              <tbody>
                {sortedTopExploitants.map((counts) => (
                  <tr key={counts.op} className="border-b hover:bg-gray-50">
                    <td className="p-2 text-left font-bold text-gray-700">{counts.op}</td>
                    <td className="p-2">{counts['1'] || 0}</td>
                    <td className="p-2">{counts['2'] || 0}</td>
                    <td className="p-2 font-bold text-red-600">{counts['3'] || 0}</td>
                    <td className="p-2 text-gray-500">{counts['G'] || 0}</td>
                    <td className="p-2 font-bold bg-gray-50">{counts.itemsInspectes > 0 ? (counts.score / counts.itemsInspectes).toFixed(3) : '0.000'}</td>
                  </tr>
                ))}
                {topExploitants.length === 0 && <tr><td colSpan="6" className="p-4 text-gray-400 text-sm">Aucun écart constaté</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
