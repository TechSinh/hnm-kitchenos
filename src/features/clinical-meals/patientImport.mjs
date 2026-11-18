import {
  CLINICAL_MEAL_SESSIONS,
  resolveDepartmentName,
  parseHospitalDietCode,
} from './hospitalDietCatalog.mjs';

function required(value, label, rowNumber) {
  const text = String(value ?? '').trim();
  if (!text) throw new Error(`Dòng ${rowNumber}: thiếu ${label}.`);
  return text;
}

function parseDate(value, rowNumber) {
  const text = required(value, 'ngày đặt', rowNumber);
  let date = text;
  if (/^\d+$/.test(text)) {
    const serial = Number(text);
    if (!Number.isSafeInteger(serial) || serial < 1 || serial > 2958465) {
      throw new Error(`Dòng ${rowNumber}: ngày đặt không hợp lệ.`);
    }
    date = new Date(Math.round((serial - 25569) * 86400000)).toISOString().slice(0, 10);
  } else {
    const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
    if (match) date = `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number(date.slice(0, 4)) < 1) {
    throw new Error(`Dòng ${rowNumber}: ngày đặt không hợp lệ.`);
  }
  const parsed = new Date(`${date}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error(`Dòng ${rowNumber}: ngày đặt không hợp lệ.`);
  }
  return date;
}

function parseSessionStrict(rawSession, rowNumber) {
  const clean = required(rawSession, 'buổi ăn', rowNumber).toLocaleLowerCase('vi-VN');
  const matched = CLINICAL_MEAL_SESSIONS.find(
    (s) =>
      s.sessionCode.toLowerCase() === clean ||
      s.hisPrefix === clean ||
      s.aliases.some((alias) => alias === clean)
  );
  if (!matched) {
    throw new Error(
      `Dòng ${rowNumber}: buổi ăn "${rawSession}" chưa được hỗ trợ; chỉ chấp nhận Sáng (06h), Phụ sáng (09h), Trưa (11h), Phụ chiều (15h), Chiều (18h) hoặc Phụ tối (21h).`
    );
  }
  return matched.sessionCode;
}

export function normalizePatientImport(rows) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('Không có y lệnh để nhập.');
  const keys = new Set();
  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const get = (...names) =>
      names.map((name) => row[name]).find((value) => String(value ?? '').trim() !== '') ?? '';

    const pid = required(get('Mã bệnh nhân', 'PID', 'Mã điều trị', 'Mã BN', 'Ma benh nhan'), 'mã bệnh nhân', rowNumber);
    const mealSession = parseSessionStrict(get('Buổi ăn', 'Khung giờ', 'Buổi'), rowNumber);
    const rawDiet = required(get('Chế độ ăn', 'Mã suất ăn', 'Diet Code', 'Chế độ'), 'chế độ ăn', rowNumber);
    const dietMeta = parseHospitalDietCode(rawDiet);
    const rawDept = required(get('Khoa lâm sàng', 'Khoa', 'Khoa phong'), 'khoa', rowNumber);

    const result = {
      patient_pid: pid.padStart(12, '0'),
      patient_name: required(get('Tên bệnh nhân', 'Họ tên', 'Họ tên bệnh nhân', 'Tên BN', 'Ho ten'), 'tên bệnh nhân', rowNumber),
      department: resolveDepartmentName(rawDept),
      room_bed: required(get('Phòng / Giường', 'Buồng/Giường', 'Giường', 'Phòng', 'Phong/Giuong'), 'phòng/giường', rowNumber),
      hospital_diet_code: dietMeta.fullCode,
      diet_code: rawDiet,
      unit_price: Number(get('Đơn giá', 'Giá') || dietMeta.unitPrice || 0),
      quantity: Math.max(1, Number(get('Số lượng', 'SL') || 1)),
      meal_session: mealSession,
      order_date: parseDate(get('Ngày đặt', 'Ngày ăn', 'Ngày', 'Ngay dat'), rowNumber),
      notes: String(get('Ghi chú', 'Dinh dưỡng') || dietMeta.nutrition || '').trim() || null,
      status: 'Pending',
    };

    const key = JSON.stringify([result.patient_pid, result.order_date, result.meal_session, result.diet_code]);
    if (keys.has(key)) throw new Error(`Dòng ${rowNumber}: y lệnh bị trùng trong tệp.`);
    keys.add(key);
    return result;
  });
}