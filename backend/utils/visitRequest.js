const parseFutureVisitDate = (value, now = Date.now()) => {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.getTime() <= now) return null;
  return date;
};

module.exports = { parseFutureVisitDate };
