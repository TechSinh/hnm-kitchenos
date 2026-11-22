export function decimalFraction(value, message) {
  const text = typeof value === 'number' && Math.abs(value) < 0.000001 && value !== 0 ? value.toFixed(8) : String(value);
  if (!/^\d+(?:\.\d{1,8})?$/.test(text) || text.length > 24) throw new Error(message);
  const [whole, decimal = ''] = text.split('.');
  if (whole.length > 12 || BigInt(whole) >= 1000000000000n) throw new Error(message);
  return [BigInt(whole + decimal), 10n ** BigInt(decimal.length)];
}
