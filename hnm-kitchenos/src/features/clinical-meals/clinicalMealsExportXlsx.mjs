import * as XLSX from 'xlsx';
import { CLINICAL_MEAL_SESSIONS } from './hospitalDietCatalog.mjs';

export const exportClinicalMealsXLSX = ({
  filteredMeals,
  statusMap,
  filterDate,
  filterDept,
  filterSession,
  filterStatus,
  formatDate,
  todayIso,
}) => {
  const now = new Date();
  const exportedAtStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} ngày ${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
  const dateLabel = filterDate ? formatDate(filterDate) : 'Tất cả ngày';
  const deptLabel = filterDept === 'ALL' ? 'Tất cả 21 Khoa lâm sàng' : filterDept;
  const sessionObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === filterSession);
  const sessionLabel = filterSession === 'ALL' ? 'Tất cả 6 khung giờ' : (sessionObj?.label || filterSession);
  const statusLabel =
    filterStatus === 'DELIVERED'
      ? 'Đã giao'
      : filterStatus === 'UNDELIVERED'
        ? 'Chưa giao'
        : 'Tất cả trạng thái';

  const aoa = [
    ['CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH'],
    ['Dự án Bếp ăn & Căng tin – Bệnh viện Bạch Mai Cơ sở 2 (Ninh Bình)'],
    [''],
    ['BẢNG KÊ CHI TIẾT SUẤT ĂN BỆNH LÝ'],
    [`Ngày ăn: ${dateLabel}   |   Khoa: ${deptLabel}   |   Khung giờ: ${sessionLabel}   |   Trạng thái: ${statusLabel}`],
    [`Thời gian xuất báo cáo: ${exportedAtStr}`],
    [''],
    [
      'STT',
      'Ngày ăn',
      'Khung giờ',
      'Mã điều trị',
      'Tên bệnh nhân',
      'Khoa',
      'Buồng/Giường',
      'Mã suất ăn',
      'Số lượng',
      'Đơn giá',
      'Thành tiền',
      'Trạng thái',
    ],
  ];

  const headerRowIndex = 8;
  const firstDataRow = headerRowIndex + 1;

  filteredMeals.forEach((m, idx) => {
    const sObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === m.meal_session);
    const hourLabel = sObj ? `${sObj.hourCode}h (${sObj.label})` : (m.meal_session || '');
    const qty = Number(m.quantity) || 0;
    const unitPrice = Number(m.unit_price) || 0;
    const lineTotal = qty * unitPrice;
    const stLabel =
      qty === 0 || m.status === 'CANCELLED'
        ? 'Đã hủy'
        : (statusMap?.[m.status]?.label || m.status || 'Chờ xử lý');

    aoa.push([
      idx + 1,
      formatDate(m.order_date),
      hourLabel,
      m.patient_pid || '',
      m.patient_name || '',
      m.dept || '',
      m.room_bed || '',
      m.hospital_diet_code || '',
      qty,
      unitPrice,
      lineTotal,
      stLabel,
    ]);
  });

  const lastDataRow = firstDataRow + filteredMeals.length - 1;
  const totalRowExcel = lastDataRow + 1;

  aoa.push([
    '',
    '',
    '',
    '',
    'TỔNG CỘNG',
    '',
    '',
    `${filteredMeals.length} dòng`,
    { f: `SUM(I${firstDataRow}:I${lastDataRow})` },
    { f: `IF(I${totalRowExcel}>0,ROUND(K${totalRowExcel}/I${totalRowExcel},0),0)` },
    { f: `SUM(K${firstDataRow}:K${lastDataRow})` },
    '',
  ]);

  aoa.push(['']);
  aoa.push([
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    '',
    `Ninh Bình, ngày ${String(now.getDate()).padStart(2, '0')} tháng ${String(now.getMonth() + 1).padStart(2, '0')} năm ${now.getFullYear()}`,
  ]);
  aoa.push([
    '',
    'NGƯỜI LẬP BIỂU',
    '',
    '',
    'KIỂM SOÁT CHẤT LƯỢNG (QC)',
    '',
    '',
    '',
    '',
    'ĐẠI DIỆN CÔNG TY HOÀNG NHẬT MINH',
  ]);
  aoa.push(['', '(Ký, ghi rõ họ tên)', '', '', '(Ký, ghi rõ họ tên)', '', '', '', '', '(Ký, đóng dấu)']);

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 11 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 11 } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: 11 } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: 11 } },
    { s: { r: 5, c: 0 }, e: { r: 5, c: 11 } },
    { s: { r: totalRowExcel - 1, c: 4 }, e: { r: totalRowExcel - 1, c: 6 } },
  ];

  for (let r = firstDataRow; r <= totalRowExcel; r++) {
    const cellQty = ws[`I${r}`];
    const cellPrice = ws[`J${r}`];
    const cellTotal = ws[`K${r}`];
    if (cellQty) cellQty.z = '#,##0';
    if (cellPrice) cellPrice.z = '#,##0';
    if (cellTotal) cellTotal.z = '#,##0';
  }

  ws['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 22 },
    { wch: 16 },
    { wch: 26 },
    { wch: 34 },
    { wch: 28 },
    { wch: 14 },
    { wch: 13 },
    { wch: 15 },
    { wch: 18 },
    { wch: 15 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bao_cao_suat_an');

  const fileSuffix = filterDate || todayIso();
  const fileName = `HNM_Bao_cao_suat_an_${fileSuffix}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
};