import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePatientImport } from './patientImport.mjs';

const row = {
  'Mã bệnh nhân': '123',
  'Tên bệnh nhân': 'Người bệnh',
  'Khoa lâm sàng': 'Nội',
  'Phòng / Giường': 'P1/G1',
  'Chế độ ăn': 'DD01-06',
  'Buổi ăn': 'Sáng',
  'Ngày đặt': '08/11/2026',
};

test('chuẩn hóa y lệnh hợp lệ và không tự mặc định thông tin lâm sàng', () => {
  const [result] = normalizePatientImport([row]);
  assert.equal(result.patient_pid, '000000000123');
  assert.equal(result.order_date, '2026-11-08');
  assert.equal(result.meal_session, 'SESSION_01');
  for (const key of Object.keys(row)) {
    assert.throws(() => normalizePatientImport([{ ...row, [key]: '' }]), /Dòng 2/);
  }
  for (const value of ['8h', 'Đêm', 'SESSION_99']) {
    assert.throws(() => normalizePatientImport([{ ...row, 'Buổi ăn': value }]), /chưa được hỗ trợ/);
  }
  for (const value of ['2026-02-29', '31/04/2026', 'abc', '999999999999999999']) {
    assert.throws(() => normalizePatientImport([{ ...row, 'Ngày đặt': value }]), /ngày đặt không hợp lệ/);
  }
});

test('từ chối toàn bộ danh sách nếu có dòng sai hoặc y lệnh trùng', () => {
  assert.throws(() => normalizePatientImport([row, { ...row, 'Chế độ ăn': '' }]), /Dòng 3/);
  assert.throws(() => normalizePatientImport([row, row]), /Dòng 3.*trùng/);
  assert.throws(() => normalizePatientImport([]), /Không có y lệnh/);
});
