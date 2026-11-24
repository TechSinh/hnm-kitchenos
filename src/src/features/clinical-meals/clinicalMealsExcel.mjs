import {
  resolveDepartmentName,
  parseHospitalDietCode,
  CLINICAL_MEAL_SESSIONS,
} from './hospitalDietCatalog.mjs';

export async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  const arrayBuffer = await file.arrayBuffer();
  const wb = XLSX.read(arrayBuffer, { type: 'array' });

  // Ưu tiên sheet ma trận chính (thường là sheet đầu tiên, bỏ qua Template_Key nếu sheet 0 là báo cáo)
  const wsname = wb.SheetNames[0];
  const ws = wb.Sheets[wsname];
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
}

const extractDateFromRows = (rows, fallbackDate) => {
  const defaultIso = fallbackDate || new Date().toISOString().split('T')[0];

  // Quét từ dòng 1 trở đi (bỏ qua dòng 0 nếu chứa câu SQL dài)
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const rowCells = rows[i] || [];
    const nonEmpty = rowCells.filter((c) => String(c ?? '').trim() !== '');
    const rowText = nonEmpty.join(' ');
    if (/^\s*SELECT\b/i.test(rowText) && nonEmpty.length > 5) continue;

    // Ưu tiên mẫu "Từ dd/mm/yyyy đến dd/mm/yyyy" hoặc "dd/mm/yyyy"
    const rangeMatch = /(?:từ\s*)?(\d{1,2})\/(\d{1,2})\/(\d{4})/i.exec(rowText);
    if (rangeMatch) {
      const dd = String(rangeMatch[1]).padStart(2, '0');
      const mm = String(rangeMatch[2]).padStart(2, '0');
      const yyyy = rangeMatch[3];
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  return defaultIso;
};

const isFooterOrSummaryRow = (rawDept) => {
  const s = String(rawDept ?? '').trim();
  if (!s) return true;
  if (/^tổng(\s+(cộng|số|hợp))?$/i.test(s)) return true;
  if (/^người\s+(tạo|lập|ký|duyệt)\s*:/i.test(s)) return true;
  if (/^\d{4}-\d{2}-\d{2}(\s+\d{2}:\d{2})?/.test(s)) return true;
  return false;
};

/**
 * Bóc tách file Excel Ma trận báo ăn HIS (VD: slieu 23.11.xlsx / báo ăn theo khoa & khung chế độ)
 * Trả về danh sách bản ghi sẵn sàng insert vào bảng hnm_therapeutic_orders
 */
export async function parseHisMatrixExcel(file, fallbackDate) {
  const rows = await parseExcelFile(file);
  if (!rows || rows.length === 0) throw new Error('File Excel trống!');

  const detectedDate = extractDateFromRows(rows, fallbackDate);

  // 1. Tìm dòng header chứa "Tên khoa" (linh hoạt theo vị trí hàng/cột)
  let headerRowIdx = -1;
  let deptColIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const rowCells = rows[i] || [];
    const idx = rowCells.findIndex(
      (cell) => String(cell ?? '').toLowerCase().replace(/\s+/g, ' ').trim() === 'tên khoa'
    );
    if (idx !== -1) {
      headerRowIdx = i;
      deptColIdx = idx;
      break;
    }
  }

  if (headerRowIdx === -1 || deptColIdx === -1) {
    throw new Error("Không nhận diện được cấu trúc file báo ăn HIS (thiếu cột 'Tên khoa').");
  }

  // 2. Đọc dòng mã chế độ ăn ngay dưới header (VD: "01 - BT01-", "01 - DD06A"...)
  const codeRow = rows[headerRowIdx + 1] || [];
  const matrixColumns = [];
  for (let col = deptColIdx + 1; col < codeRow.length; col++) {
    const rawHeader = String(codeRow[col] ?? '').trim();
    if (!rawHeader) continue;
    if (/^\d{1,2}\s*-\s*[A-Za-z0-9_-]+/.test(rawHeader)) {
      const meta = parseHospitalDietCode(rawHeader);
      matrixColumns.push({
        colIndex: col,
        rawCode: rawHeader,
        meta,
      });
    }
  }

  if (matrixColumns.length === 0) {
    throw new Error('Không tìm thấy danh sách mã chế độ ăn (dạng 01 - BT01-) trong file Excel.');
  }

  // 3. Quét từng dòng khoa lâm sàng và tách thành các y lệnh theo từng khung giờ + mã chế độ ăn
  const payloads = [];
  const unmatchedDepartments = new Set();
  const batchCode = `HIS-${detectedDate.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;

  for (let r = headerRowIdx + 2; r < rows.length; r++) {
    const row = rows[r] || [];
    const rawDept = String(row[deptColIdx] ?? '').trim();
    if (isFooterOrSummaryRow(rawDept)) continue;

    const standardDept = resolveDepartmentName(rawDept);
    if (!standardDept || standardDept === rawDept) {
      unmatchedDepartments.add(rawDept);
    }

    for (const colDef of matrixColumns) {
      const cellVal = row[colDef.colIndex];
      if (cellVal === '' || cellVal === null || cellVal === undefined) continue;

      const qty = Number(String(cellVal).replace(/,/g, '.').trim());
      if (!Number.isFinite(qty) || qty <= 0) continue;

      const sessionObj = CLINICAL_MEAL_SESSIONS.find(
        (s) => s.sessionCode === colDef.meta.sessionCode
      );
      const cleanDietCode = String(colDef.meta.fullCode || colDef.rawCode).trim();

      payloads.push({
        patient_pid: `TH-${cleanDietCode}`,
        patient_name: `[Tổng hợp HIS] ${standardDept}`,
        department: standardDept,
        room_bed: sessionObj ? sessionObj.label : colDef.meta.sessionCode,
        hospital_diet_code: cleanDietCode,
        diet_code: `${cleanDietCode} (${colDef.meta.groupName || 'Chế độ HIS'})`,
        quantity: qty,
        unit_price: Number(colDef.meta.unitPrice) || 0,
        meal_session: colDef.meta.sessionCode,
        order_date: detectedDate,
        notes: colDef.meta.nutrition || `Mã HIS: ${colDef.rawCode}`,
        status: 'Pending',
        ticket_number: batchCode,
      });
    }
  }

  if (payloads.length === 0) {
    throw new Error('File Excel HIS không có suất ăn nào lớn hơn 0.');
  }

  return {
    orderDate: detectedDate,
    totalMeals: payloads.reduce((sum, item) => sum + item.quantity, 0),
    unmatchedDepartments: Array.from(unmatchedDepartments),
    records: payloads,
  };
}

export async function exportMealsToCSV(meals, statusLabels) {
  const XLSX = await import('xlsx');
  const ws = XLSX.utils.json_to_sheet(
    meals.map((m) => ({
      'Ngày ăn': m.order_date || '',
      'Khung giờ': m.meal_session || '',
      'Mã điều trị': m.patient_pid,
      'Tên Khoa / Bệnh nhân': m.patient_name,
      'Khoa': m.dept || m.department,
      'Buồng/Giường': m.room_bed,
      'Mã suất ăn': m.hospital_diet_code || '',
      'Số lượng': m.quantity,
      'Đơn giá': m.unit_price,
      'Thành tiền': (Number(m.quantity) || 1) * (Number(m.unit_price) || 0),
      'Trạng thái': statusLabels[m.status]?.label || m.status,
    }))
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'DanhSachYLenh');
  XLSX.writeFile(wb, `Bao_cao_suat_an_${new Date().toISOString().split('T')[0]}.csv`, {
    bookType: 'csv',
  });
}