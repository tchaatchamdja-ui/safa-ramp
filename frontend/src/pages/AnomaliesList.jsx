import { useContext } from 'react';
import { Eye, FileDown, Printer, Info } from 'lucide-react';
import { LangContext, AuthContext } from '../config/contexts.js';
import { formatDate } from '../utils/helpers.js';
import { useAdvancedFilters } from '../hooks/useAdvancedFilters.jsx';
import { useSortableTable, SortIcon } from '../hooks/useSortableTable.jsx';
import AdvancedFilterBar from '../components/AdvancedFilterBar.jsx';

const AnomaliesList = ({ inspections, showToast, setViewDoc }) => {
  const { t } = useContext(LangContext);
  const { addAuditLog } = useContext(AuthContext);
  const filters = useAdvancedFilters(inspections);
  const { items: sortedAnomalies, requestSort: requestSortAno, sortConfig: sortAno } = useSortableTable(filters.filteredAnomalies);

  const filteredEcarts = filters.filteredAnomalies.length;
  const uniqueOps = new Set(filters.filteredAnomalies.map(a => a.inspection.exploitant)).size;
  const uniqueInsp = new Set(filters.filteredAnomalies.map(a => a.inspection.id)).size;

  const exportExcel = () => {
    if (!window.XLSX) { if (showToast) showToast('Bibliothèque Excel non chargée', 'error'); return; }
    const data = filters.filteredAnomalies.map(a => ({
      'Exploitant': a.inspection.exploitant || '',
      'Aéronef': a.inspection.aeronef || '',
      'Immatriculation': a.inspection.immatriculation || '',
      'Date': formatDate(a.inspection.date),
      'Vol': a.inspection.vol || '',
      'Item SAFA': a.itemCode,
      'Std Ref': a.stdRef || '',
      'Description': a.description || '',
      'Catégorie': a.categorie || '',
      'Action SAFA': a.action || '',
      'Pays': a.inspection.pays || '',
      'Statut': a.inspection.status || ''
    }));
    const ws = window.XLSX.utils.json_to_sheet(data);
    const wb = window.XLSX.utils.book_new();
    window.XLSX.utils.book_append_sheet(wb, ws, "Ecarts");
    window.XLSX.writeFile(wb, "ecarts_safa.xlsx");
    addAuditLog('Exportation Excel (Ecarts)');
  };

  const exportPDF = () => {
    if (!window.jspdf || !window.jspdf.jsPDF) { if (showToast) showToast('Bibliothèque PDF non chargée', 'error'); return; }
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.text("Liste des écarts SAFA", 14, 15);
    const tableData = filters.filteredAnomalies.map(a => [
      a.inspection.exploitant || '-',
      a.inspection.aeronef || '-',
      a.inspection.immatriculation || '-',
      formatDate(a.inspection.date),
      a.inspection.vol || '-',
      a.itemCode,
      a.stdRef || '-',
      a.description || '-',
      a.categorie || '-',
      a.action || '-',
      a.inspection.pays || '-',
      a.inspection.status || '-'
    ]);
    doc.autoTable({
      head: [['Exploitant', 'Aéronef', 'Immat.', 'Date', 'Vol', 'Item', 'Ref Std', 'Desc.', 'Cat.', 'Action', 'Pays', 'Statut']],
      body: tableData,
      startY: 20,
      theme: 'grid',
      headStyles: { fillColor: [10, 35, 66] },
      styles: { fontSize: 6 },
      columnStyles: { 7: { cellWidth: 40 } }
    });
    doc.save('ecarts_safa.pdf');
    addAuditLog('Exportation PDF (Ecarts)');
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden shrink-0">
        <h2 className="text-2xl font-bold text-gray-800">{t.anomalies}</h2>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button onClick={exportExcel} className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-sm"><FileDown size={18} /> <span>{t.export_excel}</span></button>
          <button onClick={exportPDF} className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm"><Printer size={18} /> <span>{t.export_pdf}</span></button>
        </div>
      </div>
      <div className="shrink-0 w-full"><AdvancedFilterBar filters={filters} /></div>
      <div className="bg-white rounded-xl shadow-sm p-4 md:p-6 flex-1 flex flex-col min-h-0 print:shadow-none print:p-0 w-full">
        <div className="mb-4 text-sm text-gray-700 bg-gray-50/80 p-3 rounded-lg border border-gray-200 flex items-center gap-2 shrink-0">
          <Info size={16} className="text-blue-500" />
          <span>Résultats filtrés : <strong>{filteredEcarts}</strong> écart(s) rattaché(s) à <strong>{uniqueInsp}</strong> inspection(s) sur <strong>{uniqueOps}</strong> exploitant(s).</span>
        </div>
        <div className="flex-1 overflow-auto border rounded-lg print:border-none w-full">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600 sticky top-0 print:bg-gray-200 z-10 shadow-sm">
              <tr>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('itemCode')}>{t.item} <SortIcon columnKey="itemCode" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('inspection.date')}>{t.date} <SortIcon columnKey="inspection.date" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('inspection.exploitant')}>{t.operator} <SortIcon columnKey="inspection.exploitant" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('inspection.immatriculation')}>{t.registration} <SortIcon columnKey="inspection.immatriculation" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('categorie')}>{t.category} <SortIcon columnKey="categorie" sortConfig={sortAno} /></th>
                <th className="p-3 border-b w-1/4 cursor-pointer select-none" onClick={() => requestSortAno('description')}>{t.description} <SortIcon columnKey="description" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('action')}>{t.safa_action} <SortIcon columnKey="action" sortConfig={sortAno} /></th>
                <th className="p-3 border-b cursor-pointer select-none" onClick={() => requestSortAno('inspection.status')}>{t.status || 'Statut'} <SortIcon columnKey="inspection.status" sortConfig={sortAno} /></th>
                <th className="p-3 border-b text-center print:hidden">{t.view}</th>
              </tr>
            </thead>
            <tbody>
              {sortedAnomalies.map(a => (
                <tr key={a.id} className="border-b hover:bg-gray-50">
                  <td className="p-3 font-bold">{a.itemCode}</td>
                  <td className="p-3 whitespace-nowrap">{formatDate(a.inspection.date)}</td>
                  <td className="p-3">{a.inspection.exploitant || '-'}</td>
                  <td className="p-3 text-gray-600 font-medium">{a.inspection.immatriculation || '-'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${a.categorie === '3' ? 'bg-red-100 text-red-800' : a.categorie === '2' ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      Cat {a.categorie || '-'}
                    </span>
                  </td>
                  <td className="p-3 text-gray-700 break-words min-w-[300px]" title={a.description}>{a.description}</td>
                  <td className="p-3 font-mono">{a.action}</td>
                  <td className="p-3 text-gray-700">
                    {a.inspection.status
                      ? <span className="px-2 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">{a.inspection.status}</span>
                      : <span className="text-gray-400 text-xs">—</span>
                    }
                  </td>
                  <td className="p-3 text-center print:hidden">
                    <button onClick={() => setViewDoc(a.inspection)} className="text-blue-500 hover:bg-blue-50 p-1.5 rounded transition" title={t.view}><Eye size={18} /></button>
                  </td>
                </tr>
              ))}
              {filters.filteredAnomalies.length === 0 && <tr><td colSpan="9" className="p-4 text-center text-gray-500">Aucun écart trouvé.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AnomaliesList;
