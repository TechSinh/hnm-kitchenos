import {
  resolveDepartmentName,
  parseHospitalDietCode,
  CLINICAL_MEAL_SESSIONS,
} from './hospitalDietCatalog.mjs';

export async function parseExcelFile(file) {
  const XLSX = await import('xlsx');
  const arrayBuffer = await file.arrayBuffer();
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const wsname = wb.SheetNames[0];
  const ws = wb.Sheets[wsname];
  return XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
}

/**
 * Bóc tách file Excel Ma trận báo ăn HIS (VD: báo ăn 18.11.2026.xlsx - 144 cột mã chế độ ăn)
 * Trả về danh sách bản ghi sẵn sàng insert vào bảng hnm_therapeutic_orders
 */
export async function parseHisMatrixExcel(file, fallbackDate) {
  const rows = await parseExcelFile(file);
  if (!rows || rows.length === 0) throw new Error('File Excel trống!');

  // 1. Tìm ngày báo ăn trên dòng tiêu đề (VD: "Từ 18/11/2026 đến 18/11/2026")
  let detectedDate = fallbackDate || new Date().toISOString().split('T')[0];
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const rowText = rows[i].join(' ');
    const dateMatch = /(\d{2})\/(\d{2})\/(\d{4})/.exec(rowText);
    if (dateMatch) {
      detectedDate = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`;
      break;
    }
  }

  // 2. Tìm dòng header chứa "Tên khoa" và dòng ngay dưới chứa mã chế độ ăn (VD: "01 - BT01-")
  let headerRowIdx = -1;
  let deptColIdx = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const idx = rows[i].findIndex((cell) => String(cell).toLowerCase().trim() === 'tên khoa');
    if (idx !== -1) {
      headerRowIdx = i;
      deptColIdx = idx;
      break;
    }
  }

  if (headerRowIdx === -1 || deptColIdx === -1) {
    throw new Error("Không nhận diện được cấu trúc file báo ăn HIS (thiếu cột 'Tên khoa').");
  }

  const codeRow = rows[headerRowIdx + 1] || [];
  const matrixColumns = [];
  for (let col = deptColIdx + 1; col < codeRow.length; col++) {
    const rawHeader = String(codeRow[col] ?? '').trim();
    if (/^\d{2}\s*-\s*[A-Z0-9-]+/.test(rawHeader)) {
      matrixColumns.push({
        colIndex: col,
        rawCode: rawHeader,
        meta: parseHospitalDietCode(rawHeader),
      });
    }
  }

  if (matrixColumns.length === 0) {
    throw new Error('Không tìm thấy danh sách mã chế độ ăn (dạng 01 - BT01-) trong file Excel.');
  }

  // 3. Quét từng dòng khoa phòng và tách thành các y lệnh theo từng khung giờ + mã chế độ ăn
  const payloads = [];
  const batchCode = `HIS-${detectedDate.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`;

  for (let r = headerRowIdx + 2; r < rows.length; r++) {
    const row = rows[r];
    const rawDept = String(row[deptColIdx] ?? '').trim();
    if (!rawDept || /^tổng(\s+cộng|\s+số)?$/i.test(rawDept)) continue;

    const standardDept = resolveDepartmentName(rawDept);

    for (const colDef of matrixColumns) {
      const qty = Number(row[colDef.colIndex]);
      if (!Number.isFinite(qty) || qty <= 0) continue;

      const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === colDef.meta.sessionCode);
      payloads.push({
        patient_pid: `TH-${colDef.meta.fullCode}`,
        patient_name: `[Tổng hợp HIS] ${standardDept}`,
        department: standardDept,
        room_bed: sessionObj ? sessionObj.label : colDef.meta.sessionCode,
        hospital_diet_code: colDef.meta.fullCode,
        diet_code: `${colDef.meta.fullCode} (${colDef.meta.groupName})`,
        quantity: qty,
        unit_price: colDef.meta.unitPrice,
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
  XLSX.writeFile(wb, `Bao_cao_suat_an_${new Date().toISOString().split('T')[0]}.csv`, { bookType: 'csv' });
}