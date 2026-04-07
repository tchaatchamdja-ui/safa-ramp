import React, { useState, useEffect, useContext } from 'react';
import { ChevronDown, ChevronRight, FileDown } from 'lucide-react';
import { api } from '../api.js';
import { LangContext } from '../config/contexts.js';
import { parseDate } from '../utils/helpers.js';
import { useAdvancedFilters } from '../hooks/useAdvancedFilters.jsx';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import AdvancedFilterBar from '../components/AdvancedFilterBar.jsx';
import { SAFA_ITEMS } from '../config/constants.js';

const StatisticsPage = ({ inspections }) => {
  const { t } = useContext(LangContext);
  const filters = useAdvancedFilters(inspections);
  const [catWeights, setCatWeights] = useState({});
  const [itemLabels, setItemLabels] = useState({});
  const [situationOpen, setSituationOpen] = useState(true);
  const [expandedRows, setExpandedRows] = useState({});
  const [monthlyOpen, setMonthlyOpen] = useState(true);
  const [yearlyOpen, setYearlyOpen] = useState(true);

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

        const itemsDb = rawSettings.filter(s => s.type === 'items');
        const mapping = {};
        SAFA_ITEMS.forEach(it => { mapping[it.code] = it.label; });
        itemsDb.forEach(it => { mapping[it.code] = it.label; });
        setItemLabels(mapping);
      } catch (e) {
        console.error("Failed to load settings", e);
      }
    };
    fetchSettings();
  }, []);

  const totalInsp = filters.filteredInspections.length;
  const totalExploitants = new Set(filters.filteredInspections.map(i => i.exploitant)).size;
  const totalEcarts = filters.filteredAnomalies.length;
  const totalItems = filters.filteredInspections.reduce((sum, i) => sum + (i.itemsInspectes || 0), 0);
  const ratio = totalInsp ? (totalEcarts / totalInsp).toFixed(2) : '0.00';

  const catCounts = { '1': 0, '2': 0, '3': 0, 'G': 0 };
  const secCounts = { 'Flight Deck': 0, 'Safety/Cabin': 0, 'Aircraft Condition': 0, 'Cargo': 0, 'General': 0 };
  const actCounts = {};
  const itemCounts = {};
  const expCounts = {};

  filters.filteredAnomalies.forEach(a => {
    if(catCounts[a.categorie] !== undefined) catCounts[a.categorie]++;
    else catCounts['G']++;

    const code = a.itemCode ? a.itemCode.charAt(0) : '?';
    const mapChap = { 'A': 'Flight Deck', 'B': 'Safety/Cabin', 'C': 'Aircraft Condition', 'D': 'Cargo', 'E': 'General' };
    const chap = mapChap[code] || 'General';
    secCounts[chap]++;

    const act = a.action || 'N/A';
    actCounts[act] = (actCounts[act] || 0) + 1;

    const item = a.itemCode || 'Inconnu';
    itemCounts[item] = (itemCounts[item] || 0) + 1;

    const op = a.inspection.exploitant || 'Inconnu';
    const catWeight = catWeights[a.categorie] !== undefined ? catWeights[a.categorie] : 1;
    if (!expCounts[op]) expCounts[op] = { weightedScore: 0, itemsInspectes: 0 };
    expCounts[op].weightedScore += catWeight;
  });

  // itemsInspectes comes from inspection-level field
  filters.filteredInspections.forEach(i => {
    const op = i.exploitant || 'Inconnu';
    if (!expCounts[op]) expCounts[op] = { weightedScore: 0, itemsInspectes: 0 };
    expCounts[op].itemsInspectes += (i.itemsInspectes || 0);
  });

  const topItems = Object.entries(itemCounts).sort((a,b) => b[1]-a[1]).slice(0, 10);
  // Score normalisé = score pondéré / items inspectés
  const topExploitants = Object.entries(expCounts)
    .map(([op, data]) => [op, data.itemsInspectes > 0 ? data.weightedScore / data.itemsInspectes : 0])
    .sort((a,b) => b[1]-a[1])
    .slice(0, 10);

  const aeroCounts = {};
  const paysCounts = {};
  const anneeCounts = {};
  const moisCounts = Array(12).fill(0);

  filters.filteredInspections.forEach(i => {
    const aero = i.aeronef || 'Inconnu';
    aeroCounts[aero] = (aeroCounts[aero] || 0) + 1;
    const pays = i.pays || 'Inconnu';
    paysCounts[pays] = (paysCounts[pays] || 0) + 1;
    if (i.date) {
      const d = parseDate(i.date);
      if (d) {
        const year = d.getFullYear();
        const month = d.getMonth();
        anneeCounts[year] = (anneeCounts[year] || 0) + 1;
        moisCounts[month]++;
      }
    }
  });

  const topAeronefs = Object.entries(aeroCounts).sort((a,b) => b[1]-a[1]).slice(0, 10);
  const topPays = Object.entries(paysCounts).sort((a,b) => b[1]-a[1]);
  const evolutionAnnuelle = Object.entries(anneeCounts).sort((a,b) => a[0].localeCompare(b[0]));
  const moisNoms = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const maxMois = Math.max(...moisCounts, 1);
  const maxAnnee = Math.max(...Object.values(anneeCounts), 1);

  const opSituationRaw = {};
  filters.filteredInspections.forEach(i => {
    const op = i.exploitant || 'Inconnu';
    if(!opSituationRaw[op]) opSituationRaw[op] = { 
      insp: 0, items: 0, 
      cat1: 0, cat2: 0, cat3: 0, catG: 0, 
      closed1: 0, closed2: 0, closed3: 0, closedG: 0,
      score1: 0, score2: 0, score3: 0, scoreG: 0, scoreTotal: 0,
      totalEcarts: 0, closedEcarts: 0, itemsDetails: {} 
    };
    opSituationRaw[op].insp += 1;
    opSituationRaw[op].items += (i.itemsInspectes || 0);
  });

  const isClosed = (status) => {
    const s = String(status || '').toLowerCase();
    return ['c', 'clos', 'closed', 'cloture', 'clôturé', 'ferme', 'fermé', 'solde', 'soldé'].some(k => s.includes(k)) || s === 'c';
  };

  filters.filteredAnomalies.forEach(a => {
    const op = a.inspection.exploitant || 'Inconnu';
    const catWeight = catWeights[a.categorie] !== undefined ? catWeights[a.categorie] : 1;
    const closed = isClosed(a.inspection.status);
    const itemCode = a.itemCode || 'Inconnu';

    if(opSituationRaw[op]) {
        opSituationRaw[op].scoreTotal += catWeight;
        opSituationRaw[op].totalEcarts += 1;
        if (closed) opSituationRaw[op].closedEcarts += 1;

        let catProp = 'catG', scoreProp = 'scoreG', closedProp = 'closedG';
        if (a.categorie === '1') { catProp = 'cat1'; scoreProp = 'score1'; closedProp = 'closed1'; }
        else if (a.categorie === '2') { catProp = 'cat2'; scoreProp = 'score2'; closedProp = 'closed2'; }
        else if (a.categorie === '3') { catProp = 'cat3'; scoreProp = 'score3'; closedProp = 'closed3'; }
        
        opSituationRaw[op][catProp] += 1;
        opSituationRaw[op][scoreProp] += catWeight;
        if (closed) opSituationRaw[op][closedProp] += 1;

        if (!opSituationRaw[op].itemsDetails[itemCode]) opSituationRaw[op].itemsDetails[itemCode] = { code: itemCode, total: 0, closed: 0, cat1: 0, cat2: 0, cat3: 0, catG: 0, closed1: 0, closed2: 0, closed3: 0, closedG: 0 };
        const it = opSituationRaw[op].itemsDetails[itemCode];
        it.total += 1;
        it[catProp] += 1;
        if (closed) { it.closed += 1; it[closedProp] += 1; }
    }
  });

  const calcTaux = (closed, total) => total > 0 ? `${Math.round((closed/total)*100)}%` : '—';

  const situationList = Object.entries(opSituationRaw).map(([op, data]) => {
    const calcScore = (val) => data.items > 0 ? (val / data.items).toFixed(3) : '0.000';
    const itemsArr = Object.values(data.itemsDetails).map(it => ({
       ...it,
       tauxCloture: calcTaux(it.closed, it.total),
       taux1: calcTaux(it.closed1, it.cat1),
       taux2: calcTaux(it.closed2, it.cat2),
       taux3: calcTaux(it.closed3, it.cat3),
       tauxG: calcTaux(it.closedG, it.catG),
    })).sort((a,b) => b.total - a.total);

    return { 
      exploitant: op, inspections: data.insp, items: data.items,
      cat1: data.cat1, cat2: data.cat2, cat3: data.cat3, catG: data.catG,
      taux1: calcTaux(data.closed1, data.cat1),
      taux2: calcTaux(data.closed2, data.cat2),
      taux3: calcTaux(data.closed3, data.cat3),
      tauxG: calcTaux(data.closedG, data.catG),
      score1: calcScore(data.score1), score2: calcScore(data.score2), score3: calcScore(data.score3), scoreG: calcScore(data.scoreG), scoreTotal: calcScore(data.scoreTotal),
      totalEcarts: data.totalEcarts, tauxCloture: calcTaux(data.closedEcarts, data.totalEcarts), itemsDetails: itemsArr
    };
  }).sort((a, b) => parseFloat(b.scoreTotal) - parseFloat(a.scoreTotal));

  const { items: sortedSituation, requestSort: requestSortSituation, sortConfig: sortSituation } = useSortableTable(situationList);

  const toggleRow = (op, e) => {
    e.stopPropagation();
    setExpandedRows(prev => ({ ...prev, [op]: !prev[op] }));
  };

  const exportSituationExcel = () => {
    if (!window.XLSX) return;
    const excelData = [];
    sortedSituation.forEach(row => {
      excelData.push({
        'Exploitant': row.exploitant, 'Type Ligne': 'Exploitant (Total)', 'Item SAFA': 'Tous',
        'Nb Inspections': row.inspections, 'Items Inspectés': row.items,
        'Nb Cat 1': row.cat1, 'Taux Clôt. Cat 1': row.taux1, 'Score Cat 1': parseFloat(row.score1),
        'Nb Cat 2': row.cat2, 'Taux Clôt. Cat 2': row.taux2, 'Score Cat 2': parseFloat(row.score2),
        'Nb Cat 3': row.cat3, 'Taux Clôt. Cat 3': row.taux3, 'Score Cat 3': parseFloat(row.score3),
        'Nb Cat G': row.catG, 'Taux Clôt. Cat G': row.tauxG, 'Score Cat G': parseFloat(row.scoreG),
        'Total Ecarts': row.totalEcarts, 'Taux Clôture Global': row.tauxCloture, 'Score Global': parseFloat(row.scoreTotal)
      });
      row.itemsDetails.forEach(it => {
        const fullLabel = itemLabels[it.code] ? `${it.code} - ${itemLabels[it.code]}` : it.code;
        excelData.push({
          'Exploitant': row.exploitant, 'Type Ligne': 'Détail (Item)', 'Item SAFA': fullLabel,
          'Nb Inspections': '-', 'Items Inspectés': '-',
          'Nb Cat 1': it.cat1, 'Taux Clôt. Cat 1': it.taux1, 'Score Cat 1': '-',
          'Nb Cat 2': it.cat2, 'Taux Clôt. Cat 2': it.taux2, 'Score Cat 2': '-',
          'Nb Cat 3': it.cat3, 'Taux Clôt. Cat 3': it.taux3, 'Score Cat 3': '-',
          'Nb Cat G': it.catG, 'Taux Clôt. Cat G': it.tauxG, 'Score Cat G': '-',
          'Total Ecarts': it.total, 'Taux Clôture Global': it.tauxCloture, 'Score Global': '-'
        });
      });
    });
    const ws = window.XLSX.utils.json_to_sheet(excelData);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Situation Ecarts");
    window.XLSX.writeFile(wb, "situation_ecarts.xlsx");
  };

  return (
    <div className="space-y-6 flex flex-col min-h-full">
      <div className="shrink-0 flex justify-between items-center print:hidden">
         <h2 className="text-2xl font-bold text-gray-800">{t.statistics}</h2>
      </div>
      <div className="shrink-0 w-full"><AdvancedFilterBar filters={filters} showSearch={false} /></div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 shrink-0">
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-blue-500"><div className="text-gray-500 text-xs font-semibold uppercase">{t.total_inspections || "Nombre d'inspections"}</div><div className="text-2xl font-bold mt-1 text-gray-800">{totalInsp}</div></div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-indigo-500"><div className="text-gray-500 text-xs font-semibold uppercase">{t.total_operators || "Exploitants inspectés"}</div><div className="text-2xl font-bold mt-1 text-gray-800">{totalExploitants}</div></div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-teal-500"><div className="text-gray-500 text-xs font-semibold uppercase">Items Inspectés</div><div className="text-2xl font-bold mt-1 text-gray-800">{totalItems}</div></div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-red-500"><div className="text-gray-500 text-xs font-semibold uppercase">{t.ecarts_registered || "Nombre total d'écarts"}</div><div className="text-2xl font-bold mt-1 text-gray-800">{totalEcarts}</div></div>
        <div className="bg-white p-4 rounded-xl shadow-sm border-l-4 border-orange-500"><div className="text-gray-500 text-xs font-semibold uppercase">{t.ratio_ecarts || "Ratio Écarts/Insp."}</div><div className="text-2xl font-bold mt-1 text-gray-800">{ratio}</div></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.dist_cat || "Écarts par Catégorie"}</h3><div className="space-y-4">{['1', '2', '3', 'G'].map(cat => { const val = catCounts[cat]; const max = Math.max(...Object.values(catCounts), 1); const color = cat === '3' ? 'bg-red-500' : cat === '2' ? 'bg-orange-500' : cat === '1' ? 'bg-yellow-400' : 'bg-gray-400'; return (<div key={cat}><div className="flex justify-between text-sm mb-1"><span className="font-medium">{t.category || "Catégorie"} {cat}</span><span className="font-bold">{val}</span></div><div className="w-full bg-gray-100 rounded-full h-2"><div className={`${color} h-2 rounded-full`} style={{ width: `${(val/max)*100}%` }}></div></div></div>); })}</div></div>
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.analysis_domain || "Écarts par Section SAFA"}</h3><div className="space-y-4">{Object.entries(secCounts).map(([sec, val]) => { const max = Math.max(...Object.values(secCounts), 1); return (<div key={sec}><div className="flex justify-between text-sm mb-1"><span className="font-medium truncate pr-2">{sec}</span><span className="font-bold text-blue-600">{val}</span></div><div className="w-full bg-gray-100 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full" style={{ width: `${(val/max)*100}%` }}></div></div></div>); })}</div></div>
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.deviations_by_action || "Écarts par Classe d'Action"}</h3><div className="space-y-4">{Object.entries(actCounts).sort((a,b) => b[1]-a[1]).slice(0, 5).map(([act, val]) => { const max = Math.max(...Object.values(actCounts), 1); return (<div key={act}><div className="flex justify-between text-sm mb-1"><span className="font-medium">{t.actions || "Action"} {act}</span><span className="font-bold text-purple-600">{val}</span></div><div className="w-full bg-gray-100 rounded-full h-2"><div className="bg-purple-500 h-2 rounded-full" style={{ width: `${(val/max)*100}%` }}></div></div></div>); })}{Object.keys(actCounts).length === 0 && <div className="text-sm text-gray-400 italic">{t.no_data || "Aucune donnée"}</div>}</div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 shrink-0">
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.top_10_items || "Top 10 Items SAFA"}</h3><div className="space-y-3">{topItems.map(([item, count], idx) => (<div key={item} className="flex items-center text-sm"><span className="w-6 font-bold text-gray-400">{idx + 1}.</span><span className="flex-1 font-semibold">{item}</span><span className="font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">{count}</span></div>))}{topItems.length === 0 && <div className="text-sm text-gray-400 italic">{t.no_data || "Aucune donnée"}</div>}</div></div>
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.top_operators_dev || "Top Exploitants (Score Pond./Items)"}</h3><div className="space-y-3">{topExploitants.map(([exp, score], idx) => (<div key={exp} className="flex items-center text-sm"><span className="w-6 font-bold text-gray-400">{idx + 1}.</span><span className="flex-1 font-semibold truncate pr-2" title={exp}>{exp}</span><span className="font-bold bg-red-50 text-red-700 px-2 py-0.5 rounded">{typeof score === 'number' ? score.toFixed(3) : score}</span></div>))}{topExploitants.length === 0 && <div className="text-sm text-gray-400 italic">{t.no_data || "Aucune donnée"}</div>}</div></div>
        <div className="bg-white p-6 rounded-xl shadow-sm border"><h3 className="font-bold text-lg mb-4 text-gray-800 border-b pb-2">{t.top_aircrafts || "Top 10 Aéronefs (inspections)"}</h3><div className="space-y-3">{topAeronefs.map(([aero, count], idx) => (<div key={aero} className="flex items-center text-sm"><span className="w-6 font-bold text-gray-400">{idx + 1}.</span><span className="flex-1 font-semibold">{aero}</span><span className="font-bold bg-green-50 text-green-700 px-2 py-0.5 rounded">{count}</span></div>))}{topAeronefs.length === 0 && <div className="text-sm text-gray-400 italic">{t.no_data || "Aucune donnée"}</div>}</div></div>
      </div>

      <div className="flex flex-col gap-6 shrink-0">
        <div className="bg-white rounded-xl shadow-sm border w-full overflow-hidden">
          <div 
            className="p-4 md:p-6 bg-gray-50 flex items-center justify-between cursor-pointer select-none hover:bg-gray-100 transition-colors"
            onClick={() => setSituationOpen(!situationOpen)}
          >
            <div className="flex items-center gap-3">
              {situationOpen ? <ChevronDown size={24} className="text-gray-500" /> : <ChevronRight size={24} className="text-gray-500" />}
              <h3 className="font-bold text-lg text-gray-800">Situation des écarts (par Exploitant)</h3>
            </div>
            <button 
              onClick={(e) => { e.stopPropagation(); exportSituationExcel(); }}
              className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 flex items-center gap-2 shadow-sm transition"
              title="Exporter en Excel"
            >
              <FileDown size={18} /> <span className="hidden sm:inline">Exporter xlsx</span>
            </button>
          </div>
          
          {situationOpen && (
            <div className="p-4 md:p-6 border-t border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-center border-collapse whitespace-nowrap">
                  <thead>
                    <tr className="bg-blue-900 text-white">
                      {/* L'exploitant prendra le chevron */}
                      <th rowSpan="2" className="p-3 text-left border cursor-pointer select-none" onClick={() => requestSortSituation('exploitant')}>Exploitant <SortIcon columnKey="exploitant" sortConfig={sortSituation} /></th>
                      <th rowSpan="2" className="p-3 border cursor-pointer select-none" onClick={() => requestSortSituation('inspections')}>Nb Insp. <SortIcon columnKey="inspections" sortConfig={sortSituation} /></th>
                      <th rowSpan="2" className="p-3 border cursor-pointer select-none" onClick={() => requestSortSituation('items')}>Items Insp. <SortIcon columnKey="items" sortConfig={sortSituation} /></th>
                      <th colSpan="4" className="p-2 border font-medium">Nombre d'écarts par Catégorie</th>
                      <th colSpan="4" className="p-2 border font-medium">Score (Pond./Items) par Catégorie</th>
                      <th rowSpan="2" className="p-3 border font-bold cursor-pointer select-none" onClick={() => requestSortSituation('tauxCloture')}>Taux Clôture<br/><span className="text-xs font-normal">Global</span> <SortIcon columnKey="tauxCloture" sortConfig={sortSituation} /></th>
                      <th rowSpan="2" className="p-3 border font-bold bg-blue-800 cursor-pointer select-none" onClick={() => requestSortSituation('scoreTotal')}>Score Global <SortIcon columnKey="scoreTotal" sortConfig={sortSituation} /></th>
                    </tr>
                    <tr className="bg-slate-100 text-gray-700 text-xs uppercase tracking-wider">
                      {/* Ecarts */}
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('cat1')}>Cat 1 <SortIcon columnKey="cat1" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('cat2')}>Cat 2 <SortIcon columnKey="cat2" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('cat3')}>Cat 3 <SortIcon columnKey="cat3" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('catG')}>Cat G <SortIcon columnKey="catG" sortConfig={sortSituation} /></th>
                      {/* Scores */}
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('score1')}>Sc. 1 <SortIcon columnKey="score1" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('score2')}>Sc. 2 <SortIcon columnKey="score2" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('score3')}>Sc. 3 <SortIcon columnKey="score3" sortConfig={sortSituation} /></th>
                      <th className="p-2 border cursor-pointer select-none hover:bg-slate-200" onClick={() => requestSortSituation('scoreG')}>Sc. G <SortIcon columnKey="scoreG" sortConfig={sortSituation} /></th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedSituation.map((row, idx) => (
                      <React.Fragment key={idx}>
                        <tr className={`border-b hover:bg-blue-50/50 transition-colors ${expandedRows[row.exploitant] ? 'bg-blue-50/30' : ''}`} onClick={(e) => toggleRow(row.exploitant, e)}>
                          <td className="p-3 text-left font-bold text-gray-800 border-x flex items-center gap-2 cursor-pointer">
                            <button className="text-gray-400 hover:text-gray-700 p-0.5 rounded transition">
                               {expandedRows[row.exploitant] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                            <span className="truncate pr-2" title={row.exploitant}>{row.exploitant}</span>
                          </td>
                          <td className="p-3 font-medium bg-gray-50/50 border-x">{row.inspections}</td>
                          <td className="p-3 font-medium bg-teal-50/30 text-teal-800 border-x">{row.items}</td>
                          {/* Ecarts */}
                          <td className="p-3 text-yellow-700 border-x">{row.cat1}</td>
                          <td className="p-3 text-orange-700 border-x">{row.cat2}</td>
                          <td className="p-3 text-red-700 font-bold border-x">{row.cat3}</td>
                          <td className="p-3 text-gray-500 border-x">{row.catG}</td>
                          {/* Scores */}
                          <td className="p-3 text-yellow-800 bg-yellow-50/30 border-x">{row.score1}</td>
                          <td className="p-3 text-orange-800 bg-orange-50/30 border-x">{row.score2}</td>
                          <td className="p-3 text-red-800 font-bold bg-red-50/30 border-x">{row.score3}</td>
                          <td className="p-3 text-gray-600 bg-gray-50/50 border-x">{row.scoreG}</td>
                          {/* Global */}
                          <td className="p-3 font-bold border-x text-emerald-700 bg-emerald-50/50 min-w-[5rem]">{row.tauxCloture}</td>
                          <td className="p-3 font-bold text-blue-900 bg-blue-50 border-x">{row.scoreTotal}</td>
                        </tr>
                        {/* Zone Sous-table Dépliante - Items SAFA */}
                        {expandedRows[row.exploitant] && row.itemsDetails.length > 0 && (
                          <tr className="bg-gray-50/80 border-b">
                             <td colSpan="13" className="p-4 border-x">
                                 <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                                   <div className="bg-gray-100 text-xs font-bold text-gray-600 px-3 py-2 uppercase border-b flex justify-between">
                                      <span>Détail par Item SAFA pour {row.exploitant} ({row.itemsDetails.length} items avec anomalies)</span>
                                      <span className="text-emerald-700">Taux de clôture global : {row.tauxCloture}</span>
                                   </div>
                                   <table className="w-full text-xs text-center border-collapse bg-white">
                                       <thead className="bg-slate-50 text-gray-500 border-b">
                                           <tr>
                                              <th rowSpan="2" className="p-2 border-r font-semibold">Item Référentiel SAFA</th>
                                              <th colSpan="4" className="p-1 border-r font-semibold">Nombre d'écarts par Cat.</th>
                                              <th rowSpan="2" className="p-1 border-r font-semibold bg-emerald-50 text-emerald-800">Taux Clôture<br/>Global (Item)</th>
                                              <th colSpan="4" className="p-1 font-semibold">Taux Clôture par Catégorie</th>
                                           </tr>
                                           <tr className="bg-slate-100 uppercase text-[10px] tracking-wider border-b">
                                              {/* Nbs */}
                                              <th className="p-1 border-r border-t w-12 text-yellow-700">C1</th><th className="p-1 border-r border-t w-12 text-orange-700">C2</th><th className="p-1 border-r border-t w-12 text-red-700">C3</th><th className="p-1 border-r border-t w-12 text-gray-600">CG</th>
                                              {/* Taux */}
                                              <th className="p-1 border-r border-t w-12 text-yellow-700">Taux C1</th><th className="p-1 border-r border-t w-12 text-orange-700">Taux C2</th><th className="p-1 border-r border-t w-12 text-red-700">Taux C3</th><th className="p-1 border-t w-12 text-gray-600">Taux CG</th>
                                           </tr>
                                       </thead>
                                       <tbody>
                                           {row.itemsDetails.map(it => {
                                              const fullLabel = itemLabels[it.code] ? `${it.code} - ${itemLabels[it.code]}` : it.code;
                                              return (
                                              <tr key={it.code} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                                                 <td className="p-2 border-r font-bold text-gray-700 text-left bg-slate-50">{fullLabel}</td>
                                                 <td className="p-1 border-r font-medium text-yellow-700">{it.cat1 || '-'}</td>
                                                 <td className="p-1 border-r font-medium text-orange-700">{it.cat2 || '-'}</td>
                                                 <td className="p-1 border-r font-bold text-red-700">{it.cat3 || '-'}</td>
                                                 <td className="p-1 border-r font-medium text-gray-500">{it.catG || '-'}</td>
                                                 
                                                 <td className="p-1 border-r font-bold text-emerald-700 bg-emerald-50/30">{it.tauxCloture}</td>
                                                 
                                                 <td className="p-1 border-r ">{it.cat1 > 0 ? <span className={it.taux1==='100%'?'text-emerald-600':it.taux1==='0%'?'text-red-500':'text-orange-500'}>{it.taux1}</span> : <span className="text-gray-300">-</span>}</td>
                                                 <td className="p-1 border-r ">{it.cat2 > 0 ? <span className={it.taux2==='100%'?'text-emerald-600':it.taux2==='0%'?'text-red-500':'text-orange-500'}>{it.taux2}</span> : <span className="text-gray-300">-</span>}</td>
                                                 <td className="p-1 border-r font-medium">{it.cat3 > 0 ? <span className={it.taux3==='100%'?'text-emerald-600':it.taux3==='0%'?'text-red-500':'text-orange-500'}>{it.taux3}</span> : <span className="text-gray-300">-</span>}</td>
                                                 <td className="p-1 ">{it.catG > 0 ? <span className={it.tauxG==='100%'?'text-emerald-600':it.tauxG==='0%'?'text-red-500':'text-orange-500'}>{it.tauxG}</span> : <span className="text-gray-300">-</span>}</td>
                                              </tr>
                                              );
                                           })}
                                       </tbody>
                                   </table>
                                 </div>
                             </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                    {situationList.length === 0 && <tr><td colSpan="13" className="p-6 text-center text-gray-500 italic">Aucun exploitant disponible</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border w-full overflow-hidden">
          <div 
            className="p-4 md:p-6 bg-gray-50 flex items-center justify-between cursor-pointer select-none hover:bg-gray-100 transition-colors"
            onClick={() => setMonthlyOpen(!monthlyOpen)}
          >
            <div className="flex items-center gap-3">
              {monthlyOpen ? <ChevronDown size={24} className="text-gray-500" /> : <ChevronRight size={24} className="text-gray-500" />}
              <h3 className="font-bold text-lg text-gray-800">{t.monthly_evo || "Évolution Mensuelle"}</h3>
            </div>
          </div>
          {monthlyOpen && (
            <div className="p-4 md:p-6 border-t border-gray-200">
               <div className="relative w-full overflow-x-auto min-h-[300px] flex items-center justify-center">
                  <svg viewBox="0 0 600 250" className="w-full h-auto min-w-[500px]" preserveAspectRatio="xMidYMid meet">
                    {/* Grille horizontale */}
                    {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                       const y = 30 + (200 - 30) * (1 - ratio);
                       const val = Math.round(maxMois * ratio);
                       return (
                         <g key={`grid-${ratio}`}>
                           <line x1="40" y1={y} x2="560" y2={y} stroke="#e5e7eb" strokeWidth="1" strokeDasharray="4 4"/>
                           <text x="30" y={y+4} fontSize="10" fill="#9ca3af" textAnchor="end">{val}</text>
                         </g>
                       );
                    })}
                    {/* Courbe */}
                    <path 
                      d={`M ${moisCounts.map((count, idx) => {
                        const x = 40 + (idx / 11) * 520;
                        const y = 200 - (maxMois > 0 ? (count / maxMois) * 170 : 0);
                        return `${x},${y}`;
                      }).join(' L ')}`} 
                      fill="none" stroke="#10b981" strokeWidth="3" className="drop-shadow-sm" 
                    />
                    {/* Points et Labels */}
                    {moisCounts.map((count, idx) => {
                       const x = 40 + (idx / 11) * 520;
                       const y = 200 - (maxMois > 0 ? (count / maxMois) * 170 : 0);
                       return (
                         <g key={idx} className="group cursor-default">
                           {count > 0 && <text x={x} y={y - 12} fontSize="11" fill="#065f46" fontWeight="bold" textAnchor="middle">{count}</text>}
                           <circle cx={x} cy={y} r="5" fill="#10b981" stroke="#fff" strokeWidth="2" className="transition-all group-hover:r-7 group-hover:fill-[#059669]" />
                           <text x={x} y={220} fontSize="11" fill="#4b5563" fontWeight="500" textAnchor="middle">{moisNoms[idx]}</text>
                         </g>
                       );
                    })}
                  </svg>
               </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border w-full overflow-hidden">
          <div 
            className="p-4 md:p-6 bg-gray-50 flex items-center justify-between cursor-pointer select-none hover:bg-gray-100 transition-colors"
            onClick={() => setYearlyOpen(!yearlyOpen)}
          >
            <div className="flex items-center gap-3">
              {yearlyOpen ? <ChevronDown size={24} className="text-gray-500" /> : <ChevronRight size={24} className="text-gray-500" />}
              <h3 className="font-bold text-lg text-gray-800">{t.yearly_evo || "Évolution Annuelle"}</h3>
            </div>
          </div>
          {yearlyOpen && (
            <div className="p-4 md:p-6 border-t border-gray-200">
               <div className="flex items-end h-64 gap-4 px-2 sm:px-6 justify-center">
                 {evolutionAnnuelle.map(([annee, count]) => (<div key={annee} className="flex flex-col items-center group h-full justify-end w-16 sm:w-24"><div className="w-full bg-blue-200 group-hover:bg-blue-400 transition-colors rounded-t flex flex-col justify-end min-h-[20px]" style={{ height: `${maxAnnee > 0 ? (count/maxAnnee)*100 : 0}%` }}><span className="text-center text-sm font-bold text-blue-900 mb-1">{count}</span></div><span className="text-sm text-gray-600 mt-2 font-semibold">{annee}</span></div>))}
                 {evolutionAnnuelle.length === 0 && <div className="w-full text-center text-sm text-gray-400 italic self-center">{t.no_data || "Aucune donnée"}</div>}
               </div>
            </div>
          )}
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border w-full h-full flex flex-col">
          <h3 className="font-bold text-base mb-2 text-gray-800 border-b pb-1">{t.insp_by_state || "Inspections par Pays"}</h3>
          <div className="space-y-2 overflow-y-auto flex-1 pr-1">
            {topPays.map(([pays, count]) => { const max = Math.max(...topPays.map(p => p[1]), 1); return (<div key={pays}><div className="flex justify-between text-xs mb-0.5"><span className="font-medium truncate pr-2">{pays}</span><span className="font-bold text-indigo-600">{count}</span></div><div className="w-full bg-gray-100 rounded-full h-1.5"><div className="bg-indigo-500 h-1.5 rounded-full transition-all" style={{ width: `${(count/max)*100}%` }}></div></div></div>); })}
            {topPays.length === 0 && <div className="text-sm text-gray-400 italic">{t.no_data || "Aucune donnée"}</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatisticsPage;
