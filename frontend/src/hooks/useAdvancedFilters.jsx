import { useState, useMemo } from 'react';
import { parseDate } from '../utils/helpers.js';
import { INITIAL_STATES } from '../config/constants.js';

export const useAdvancedFilters = (inspections) => {
  const [filterYear, setFilterYear] = useState('ALL');
  const [filterTrimestre, setFilterTrimestre] = useState('ALL');
  const [filterState, setFilterState] = useState('ALL');
  const [filterExploitant, setFilterExploitant] = useState('ALL');
  const [filterAeronef, setFilterAeronef] = useState('ALL');
  const [filterImmat, setFilterImmat] = useState('ALL');
  const [filterCat, setFilterCat] = useState('ALL');
  const [filterAction, setFilterAction] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [searchText, setSearchText] = useState('');

  const years = useMemo(() => [...new Set(inspections.map(i => { const d = parseDate(i.date); return d ? d.getFullYear() : null; }).filter(y => y && !isNaN(y)))].sort((a,b)=>b-a), [inspections]);
  const exploitants = useMemo(() => [...new Set(inspections.map(i => i.exploitant).filter(Boolean))].sort(), [inspections]);
  const aeronefs = useMemo(() => [...new Set(inspections.map(i => i.aeronef).filter(Boolean))].sort(), [inspections]);
  const immatriculations = useMemo(() => [...new Set(inspections.map(i => i.immatriculation).filter(Boolean))].sort(), [inspections]);
  const actionsList = useMemo(() => [...new Set(inspections.flatMap(i => i.anomalies.map(a => a.action)).filter(Boolean))].sort(), [inspections]);
  const statusList = useMemo(() => [...new Set(inspections.map(i => i.status).filter(Boolean))].sort(), [inspections]);

  const filteredInspections = useMemo(() => {
    return inspections.filter(i => {
      const d = parseDate(i.date);
      if (filterYear !== 'ALL') {
        const y = d ? d.getFullYear() : null;
        if (String(y) !== String(filterYear)) return false;
      }
      if (filterTrimestre !== 'ALL') {
        if (!d) return false;
        const q = Math.floor(d.getMonth() / 3) + 1;
        if (String(q) !== String(filterTrimestre).replace('T', '')) return false;
      }
      if (filterStatus !== 'ALL' && i.status !== filterStatus) return false;
      if (filterState !== 'ALL' && i.pays !== filterState) return false;
      if (filterExploitant !== 'ALL' && i.exploitant !== filterExploitant) return false;
      if (filterAeronef !== 'ALL' && i.aeronef !== filterAeronef) return false;
      if (filterImmat !== 'ALL' && i.immatriculation !== filterImmat) return false;
      
      if (filterCat !== 'ALL') {
        if (!i.anomalies.some(a => String(a.categorie) === filterCat)) return false;
      }
      if (filterAction !== 'ALL') {
        if (!i.anomalies.some(a => String(a.action) === filterAction)) return false;
      }

      if (searchText) {
        const s = searchText.toLowerCase();
        const matchInsp = (i.exploitant || '').toLowerCase().includes(s) || 
                          (i.immatriculation || '').toLowerCase().includes(s) ||
                          (i.pays || '').toLowerCase().includes(s);
        if (!matchInsp) return false;
      }
      return true;
    });
  }, [inspections, filterYear, filterTrimestre, filterStatus, filterState, filterExploitant, filterAeronef, filterImmat, filterCat, filterAction, searchText]);

  const filteredAnomalies = useMemo(() => {
    let anomalies = filteredInspections.flatMap(i => 
      i.anomalies.map(a => ({ ...a, inspection: i }))
    );
    if (filterCat !== 'ALL') {
       anomalies = anomalies.filter(a => String(a.categorie) === filterCat);
    }
    if (filterAction !== 'ALL') {
       anomalies = anomalies.filter(a => String(a.action) === filterAction);
    }
    if (searchText) {
      const s = searchText.toLowerCase();
      anomalies = anomalies.filter(a => 
        (a.itemCode || '').toLowerCase().includes(s) || 
        (a.description || '').toLowerCase().includes(s) ||
        (a.inspection.exploitant || '').toLowerCase().includes(s) ||
        (a.inspection.immatriculation || '').toLowerCase().includes(s)
      );
    }
    return anomalies;
  }, [filteredInspections, filterCat, filterAction, searchText]);

  const resetFilters = () => {
    setFilterYear('ALL');
    setFilterTrimestre('ALL');
    setFilterState('ALL');
    setFilterExploitant('ALL');
    setFilterAeronef('ALL');
    setFilterImmat('ALL');
    setFilterCat('ALL');
    setFilterAction('ALL');
    setFilterStatus('ALL');
    setSearchText('');
  };

  return {
    filterYear, setFilterYear,
    filterTrimestre, setFilterTrimestre,
    filterState, setFilterState,
    filterExploitant, setFilterExploitant,
    filterAeronef, setFilterAeronef,
    filterImmat, setFilterImmat,
    filterCat, setFilterCat,
    filterAction, setFilterAction,
    filterStatus, setFilterStatus,
    searchText, setSearchText,
    years, exploitants, aeronefs, immatriculations, actionsList, statusList, states: INITIAL_STATES,
    filteredInspections, filteredAnomalies,
    resetFilters
  };
};
