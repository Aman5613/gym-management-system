const IST_TIMEZONE = 'Asia/Kolkata';

const getISTDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date instanceof Date ? date : new Date(date));

const getISTMonthKey = (date = new Date()) => getISTDateKey(date).slice(0, 7);

const getISTStartOfToday = (date = new Date()) =>
  new Date(`${getISTDateKey(date)}T00:00:00+05:30`);

const formatISTDate = (date = new Date()) =>
  (date instanceof Date ? date : new Date(date)).toLocaleDateString('en-IN', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const formatISTDateTime = (date = new Date()) =>
  (date instanceof Date ? date : new Date(date)).toLocaleString('en-IN', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

module.exports = {
  IST_TIMEZONE,
  getISTDateKey,
  getISTMonthKey,
  getISTStartOfToday,
  formatISTDate,
  formatISTDateTime,
};
