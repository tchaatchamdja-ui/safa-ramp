import { useState, useMemo } from 'react';

export const useSortableTable = (items, config = null) => {
  const [sortConfig, setSortConfig] = useState(config);

  const sortedItems = useMemo(() => {
    let sortableItems = [...items];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        let aValue = sortConfig.key.includes('.') ? sortConfig.key.split('.').reduce((o, i) => o ? o[i] : null, a) : a[sortConfig.key];
        let bValue = sortConfig.key.includes('.') ? sortConfig.key.split('.').reduce((o, i) => o ? o[i] : null, b) : b[sortConfig.key];
        
        if (aValue == null) aValue = '';
        if (bValue == null) bValue = '';
        
        if (typeof aValue === 'string') aValue = aValue.toLowerCase();
        if (typeof bValue === 'string') bValue = bValue.toLowerCase();

        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [items, sortConfig]);

  const requestSort = (key) => {
    let direction = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  return { items: sortedItems, requestSort, sortConfig };
};

export const SortIcon = ({ columnKey, sortConfig }) => {
  if (!sortConfig || sortConfig.key !== columnKey) return <span className="opacity-30 inline-block ml-1">↕</span>;
  return <span className="inline-block ml-1 font-bold text-blue-600">{sortConfig.direction === 'ascending' ? '↑' : '↓'}</span>;
};
