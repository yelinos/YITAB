// API 缺失值不能被 Number(null) 转成真实的零读数。
export const toWeatherNumber = (value) => {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

export const formatWeatherNumber = (value, digits = 0) => {
  const number = toWeatherNumber(value);
  if (number === null) return '--';
  return digits > 0 ? number.toFixed(digits) : String(Math.round(number));
};
