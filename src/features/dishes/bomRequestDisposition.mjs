export function isDefiniteDatabaseRejection(error) {
  if (!error || typeof error !== 'object' || typeof error.code !== 'string') return false;
  return error.code === 'P0001' || error.code === '42501' || /^(22|23)[0-9A-Z]{3}$/.test(error.code);
}

export function canDiscardFailedBomRequest(error, isRetry) {
  return !isRetry && isDefiniteDatabaseRejection(error);
}
