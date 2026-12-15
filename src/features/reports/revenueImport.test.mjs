import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRevenueRows, toBatches, MAX_REVENUE_ROWS } from './revenueImport.mjs';

const H = ['STT', 'File nguồn', 'Ngày (theo tên file)', 'Tính vào tổng hợp?', 'Dòng trong file gốc', 'Mã hàng hóa', 'Tên hàng hóa',
  'Nhóm hàng hóa (gốc)', 'Khối kinh doanh (quy ước)', 'ĐVT', 'SL bán', 'Đơn giá sau thuế', 'Thành tiền sau thuế'];
const R = (o = {}) => Object.assign([1, 'a.xlsx', '01-12', 'Có', 4, 'CST02', 'CƠM SUẤT', 'g', 'Căng tin tầng 2', 'Suất', 2, 40000, 80000], o);
const T = 'BÁO CÁO TỔNG HỢP DOANH THU THEO MẶT HÀNG - THÁNG 12/2026';

test('đọc đúng file hợp lệ, giữ tiếng Việt có dấu và cờ tệp trùng', () => {
  const rows = parseRevenueRows(T, [H, R(), R({ 1: 'a (1).xlsx', 3: 'Không' })]);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { source_file: 'a.xlsx', source_row: 4, sale_date: '2026-12-01', counted: true, item_code: 'CST02',
    item_name: 'CƠM SUẤT', raw_group: 'g', business_block: 'Căng tin tầng 2', unit: 'Suất', qty: 2, unit_price: 40000, amount: 80000 });
  assert.equal(rows[1].counted, false);
});

test('tên cột dạng NFD và khoảng trắng thừa vẫn nhận', () => {
  const h = H.map(x => ` ${x.normalize('NFD')} `);
  assert.equal(parseRevenueRows(T, [h, R()]).length, 1);
});

test('từ chối: rỗng, thiếu tiêu đề, thiếu cột, thiếu tháng/năm', () => {
  assert.throws(() => parseRevenueRows(T, []), /trống/);
  assert.throws(() => parseRevenueRows(T, [H]), /không có dòng dữ liệu/);
  assert.throws(() => parseRevenueRows(T, [['x', 'y'], R()]), /tiêu đề/);
  assert.throws(() => parseRevenueRows(T, [H.filter(h => h !== 'ĐVT'), R()]), /Thiếu cột: đvt/);
  assert.throws(() => parseRevenueRows('Tổng quan', [H, R()]), /tháng\/năm/);
});

test('từ chối: số sai, thành tiền lệch, ngày sai, cờ sai', () => {
  assert.throws(() => parseRevenueRows(T, [H, R({ 10: 'abc' })]), /SL bán không phải số/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 12: 5 })]), /lệch/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 2: '31-02' })]), /không hợp lệ/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 2: '05-11' })]), /không thuộc tháng 12/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 2: '2026-12-01' })]), /dd-mm/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 3: 'X' })]), /Có hoặc Không/);
  assert.throws(() => parseRevenueRows(T, [H, R({ 4: 0 })]), /số nguyên dương/);
});

test('từ chối file quá lớn và chia lô đúng', () => {
  assert.throws(() => parseRevenueRows(T, [H, ...Array.from({ length: MAX_REVENUE_ROWS + 1 }, () => R())]), /quá lớn/);
  const b = toBatches(Array.from({ length: 1201 }, (_, i) => i));
  assert.deepEqual(b.map(x => x.length), [500, 500, 201]);
});
