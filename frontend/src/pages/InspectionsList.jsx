import { useContext } from 'react';
import { Eye, Trash2, FileDown, Printer, Info } from 'lucide-react';
import { api } from '../api.js';
import { LangContext, AuthContext } from '../config/contexts.js';
import { formatDate } from '../utils/helpers.js';
import { useAdvancedFilters } from '../hooks/useAdvancedFilters.jsx';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import AdvancedFilterBar from '../components/AdvancedFilterBar.jsx';

const InspectionsList = ({ inspections, setInspections, showToast, setViewDoc }) => {
  const { t } = useContext(LangContext);
  const { user, addAuditLog } = useContext(AuthContext);
  const filters = useAdvancedFilters(inspections);
  const { items: sortedInspections, requestSort: requestSortInsp, sortConfig: sortInsp } = useSortableTable(filters.filteredInspections);

  const filteredCount = filters.filteredInspections.length;
  const uniqueOps = new Set(filters.filteredInspections.map(i => i.exploitant)).size;
  const totalEcarts = filters.filteredInspections.reduce((sum, i) => sum + (i.anomalies?.length || 0), 0);
  const totalItemsInspectes = filters.filteredInspections.reduce((sum, i) => sum + (i.itemsInspectes || 0), 0);

  const handleDelete = async (id) => {
    if(window.confirm('Confirmer la suppression ?')) {
      try { await api.deleteInspection(id); const freshData = await api.getInspections(); setInspections(freshData); } catch(e) { if(showToast) showToast('Erreur: ' + e.message, 'error'); }
    }
  };

  const exportExcel = () => {
    if (!window.XLSX) { if (showToast) showToast('Bibliothèque Excel non chargée', 'error'); return; }
    const data = [];
    filters.filteredInspections.forEach(i => {
      if (i.anomalies && i.anomalies.length > 0) {
        i.anomalies.forEach((a, index) => { data.push({ 'Date': formatDate(i.date), 'Pays': i.pays || '', 'Exploitant': i.exploitant || '', 'Aéronef': i.aeronef || '', 'Immatriculation': i.immatriculation || '', 'N° Vol': i.vol || '', 'Statut': i.status || '', 'Items Inspectés': i.itemsInspectes || 0, 'Ecarts': index + 1, 'Item': a.itemCode || '', 'Std Ref.': a.stdRef || '', 'Description': a.description || '', 'Catégorie': a.categorie || '', 'Action': a.action || '' }); });
      } else { data.push({ 'Date': formatDate(i.date), 'Pays': i.pays || '', 'Exploitant': i.exploitant || '', 'Aéronef': i.aeronef || '', 'Immatriculation': i.immatriculation || '', 'N° Vol': i.vol || '', 'Statut': i.status || '', 'Items Inspectés': i.itemsInspectes || 0, 'Ecarts': 0, 'Item': '', 'Std Ref.': '', 'Description': 'Aucun écart constaté', 'Catégorie': '', 'Action': '' }); }
    });
    const ws = window.XLSX.utils.json_to_sheet(data); const wb = window.XLSX.utils.book_new(); window.XLSX.utils.book_append_sheet(wb, ws, "Inspections"); window.XLSX.writeFile(wb, "inspections_safa.xlsx");
    addAuditLog('Exportation Excel (Inspections détaillée)');
  };

  const exportPDF = () => {
    if (!window.jspdf || !window.jspdf.jsPDF) { if (showToast) showToast('Bibliothèque PDF non chargée', 'error'); return; }
    const { jsPDF } = window.jspdf; const doc = new jsPDF({ orientation: 'landscape' }); doc.text("Liste des inspections SAFA", 14, 15);
    const tableData = filters.filteredInspections.map(i => [formatDate(i.date), i.pays, i.exploitant, i.aeronef, i.immatriculation, i.itemsInspectes || 0, i.anomalies.length]);
    doc.autoTable({ head: [[t.date, t.state, t.operator, t.aircraft, t.registration, 'Items Insp.', t.deviations]], body: tableData, startY: 20, theme: 'grid', headStyles: { fillColor: [10, 35, 66] } });
    doc.save('inspections_safa.pdf'); addAuditLog('Exportation PDF (Inspections)');
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden shrink-0">
        <h2 className="text-2xl font-bold text-gray-800">{t.inspections}</h2>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button onClick={exportExcel} className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-sm transition"><FileDown size={18} /> <span>{t.export_excel}</span></button>
          <button onClick={exportPDF} className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm transition"><Printer size={18} /> <span>{t.export_pdf}</span></button>
        </div>
      </div>
      <div className="shrink-0 w-full"><AdvancedFilterBar filters={filters} showSearch={false} showAction={false} /></div>
      <div className="bg-white rounded-xl shadow-sm p-4 md:p-6 flex-1 flex flex-col min-h-0 print:shadow-none print:p-0 w-full">
        <div className="mb-4 text-sm text-gray-700 bg-gray-50/80 p-3 rounded-lg border border-gray-200 flex items-center gap-2 shrink-0">
          <Info size={16} className="text-blue-500" />
          <span>Résultats filtrés : <strong>{filteredCount}</strong> inspection(s), <strong>{uniqueOps}</strong> exploitant(s), <strong>{totalItemsInspectes}</strong> items inspectés, <strong>{totalEcarts}</strong> écart(s).</span>
        </div>
        <div className="flex-1 overflow-auto border rounded-lg print:border-none w-full">
          <table className="w-full text-sm text-left whitespace-nowrap">
            <thead className="bg-gray-100 text-gray-600 sticky top-0 print:bg-gray-200 z-10 shadow-sm">
              <tr>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('date')}>{t.date} <SortIcon columnKey="date" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('pays')}>{t.state} <SortIcon columnKey="pays" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('exploitant')}>{t.operator} <SortIcon columnKey="exploitant" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('aeronef')}>{t.aircraft} <SortIcon columnKey="aeronef" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('immatriculation')}>{t.registration} <SortIcon columnKey="immatriculation" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortInsp('itemsInspectes')}>Items Insp. <SortIcon columnKey="itemsInspectes" sortConfig={sortInsp} /></th>
                <th className="p-3 border-b text-center">{t.deviations}</th>
                <th className="p-3 border-b text-center print:hidden">{t.actions}</th>
              </tr>
            </thead>
            <tbody>
              {sortedInspections.map(insp => (
                <tr key={insp.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">{formatDate(insp.date)}</td><td className="p-3">{insp.pays || '-'}</td><td className="p-3 font-medium">{insp.exploitant || '-'}</td><td className="p-3">{insp.aeronef || '-'}</td><td className="p-3">{insp.immatriculation || '-'}</td>
                  <td className="p-3 text-center"><span className="px-2 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800">{insp.itemsInspectes || 0}</span></td>
                  <td className="p-3 text-center"><span className={`px-2 py-1 rounded-full text-xs font-bold ${insp.anomalies.length > 0 ? 'bg-orange-100 text-orange-800' : 'bg-green-100 text-green-800'}`}>{insp.anomalies.length}</span></td>
                  <td className="p-3 flex justify-center gap-2 print:hidden">
                    <button onClick={() => setViewDoc(insp)} className="text-blue-500 hover:bg-blue-50 p-1.5 rounded transition" title={t.view}><Eye size={18} /></button>
                    {user.username === 'Admin' && (<button onClick={() => handleDelete(insp.id)} className="text-red-500 hover:bg-red-50 p-1.5 rounded transition" title={t.delete}><Trash2 size={18} /></button>)}
                  </td>
                </tr>
              ))}
              {filters.filteredInspections.length === 0 && <tr><td colSpan="8" className="p-4 text-center text-gray-500">Aucune donnée</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default InspectionsList;
