const parseValidDate = (val) => {
  if (!val) return null;
  const date = new Date(val);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const formatISTDate = (val) => {
  const date = parseValidDate(val);
  if (!date) return '—';
  return date.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatISTDateTime = (val) => {
  const date = parseValidDate(val);
  if (!date) return '—';
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

export const formatISTDateForInput = (val) => {
  const date = parseValidDate(val);
  if (!date) return '';
  return date.toLocaleDateString('en-CA', {
    timeZone: 'Asia/Kolkata',
  });
};
