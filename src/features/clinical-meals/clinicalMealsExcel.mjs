export async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  const arrayBuffer = await file.arrayBuffer();
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const wsname = wb.SheetNames[0];
  const ws = wb.Sheets[wsname];
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
}

export async function exportMealsToCSV(meals, statusLabels) {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(meals.map(m => ({
    'Mã điều trị': m.patient_pid,
    'Tên Khoa / Bệnh nhân': m.patient_name,
    'Khoa': m.dept,
    'Buồng/Giường': m.room_bed,
    'Mã suất ăn': m.hospital_diet_code || '',
    'Số lượng': m.quantity,
    'Đơn giá': m.unit_price,
    'Trạng thái': statusLabels[m.status]?.label || m.status,
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'DanhSachYLe');
  XLSX.writeFile(wb, `Bao_cao_suat_an_${new Date().toISOString().split('T')[0]}.csv`, { bookType: 'csv' });
}