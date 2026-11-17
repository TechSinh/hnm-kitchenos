// src/features/finance/salaryScaleImport.mjs
export const salaryScaleHeaders = ['Chức danh', 'Thu nhập thỏa thuận', 'Tổng các khoản PC, Hỗ trợ', 'Tỷ lệ bảo hiểm (%)'];

export function parseSalaryScaleRows(rows) {
  const normalize = value => String(value ?? '').trim().toLocaleLowerCase('vi-VN');
  const header = rows[0] || [];
  const indexes = salaryScaleHeaders.map(name => header.findIndex(value => normalize(value) === normalize(name)));
  if (indexes.some(index => index < 0)) throw new Error('Thiếu cột bắt buộc. Hãy dùng mẫu bậc lương của hệ thống.');
  const result = [];
  const names = new Set();
  rows.slice(1).forEach((row, index) => {
    if (!row.some(value => String(value ?? '').trim())) return;
    const name = String(row[indexes[0]] ?? '').trim();
    const values = indexes.slice(1).map(column => {
      const value = row[column];
      if (value === '' || value == null || !/^\d+(?:\.\d+)?$/.test(String(value).trim())) return NaN;
      return Number(value);
    });
    if (!name || values.some(value => !Number.isFinite(value) || value < 0) || values[2] > 100) {
      throw new Error(`Dòng ${index + 2} không hợp lệ: nhập đủ chức danh và số không âm; bảo hiểm từ 0 đến 100%.`);
    }
    const key = normalize(name);
    if (names.has(key)) throw new Error(`Dòng ${index + 2}: chức danh bị trùng trong tệp.`);
    names.add(key);
    result.push({ job_title: name, base_salary: values[0], allowance: values[1], insurance_rate: values[2] });
  });
  if (!result.length) throw new Error('Tệp không có bậc lương hợp lệ.');
  return result;
}