export function weeklyPeriod(start) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) throw new Error('Chọn ngày đầu tuần hợp lệ.');
  const date = new Date(`${start}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== start) throw new Error('Chọn ngày đầu tuần hợp lệ.');
  date.setUTCDate(date.getUTCDate() + 6);
  return { start, end: date.toISOString().slice(0, 10) };
}

export function validateWeeklySources(sources, waste) {
  if (!sources || !Array.isArray(sources.ncr) || !Array.isArray(sources.incidents)
    || !waste || !Number.isSafeInteger(waste.total_records) || waste.total_records < 0
    || !Number.isSafeInteger(waste.converted_records) || waste.converted_records < 0
    || !Number.isSafeInteger(waste.excluded_records) || waste.excluded_records < 0
    || waste.converted_records + waste.excluded_records !== waste.total_records
    || waste.converted_kg === null || waste.converted_kg === ''
    || !Number.isFinite(Number(waste.converted_kg)) || Number(waste.converted_kg) < 0) {
    throw new Error('Dữ liệu nguồn báo cáo tuần không hợp lệ.');
  }
  return { ncr: sources.ncr.length, incidents: sources.incidents.length, ...waste };
}
