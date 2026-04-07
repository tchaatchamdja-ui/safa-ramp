export const generateId = () => Math.random().toString(36).substr(2, 9);

export const parseDate = (dateStr) => {
  if (!dateStr) return null;
  let d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;
  if (typeof dateStr === 'string') {
    const parts = dateStr.split(/[-/]/);
    if (parts.length >= 3) {
      let day, month, year;
      if (parts[0].length === 4) {
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        day = parseInt(parts[2], 10);
      } else {
        day = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        year = parseInt(parts[2], 10);
        if (year < 100) year += 2000;
      }
      d = new Date(year, month, day);
      if (!isNaN(d.getTime())) return d;
    }
  }
  return null;
};

export const formatDate = (date) => {
  if (!date) return '-';
  const parsed = parseDate(date);
  return parsed ? parsed.toLocaleDateString() : date;
};
