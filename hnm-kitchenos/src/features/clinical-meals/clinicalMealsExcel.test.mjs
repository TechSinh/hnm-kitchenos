import { describe, it, expect } from 'vitest';
import * as XLSX from 'xlsx';
import { parseHisMatrixExcel } from './clinicalMealsExcel.mjs';

function makeMatrixFile(aoa, fileName = 'slieu 23.11.xlsx') {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  return new File([buf], fileName, {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

describe('parseHisMatrixExcel', () => {
  it('bóc tách đúng ngày, tên khoa và tổng suất từ cấu trúc ma trận kiểu slieu 23.11.xlsx', async () => {
    const aoa = [
      ['SELECT sese.service_id FROM his_sere_serv sese', 'SELECT department_name FROM his_department'],
      ['BỘ Y TẾ'],
      ['BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH'],
      [],
      [],
      ['SỐ LIỆU CHẾ ĐỘ ĂN - BỮA'],
      ['Từ 23/11/2026 đến 23/11/2026'],
      [],
      [],
      ['STT', 'Tên khoa', ' Mã ký hiệu chế độ ăn', ' Mã ký hiệu chế độ ăn', ' Mã ký hiệu chế độ ăn'],
      ['', '', '01 - BT01-', '01 - BT05-', '01 - DD06A'],
      ['1', 'Khoa Hồi sức – Cấp cứu – Chống độc (CSNB)', 11, 3, 2],
      ['2', 'Khoa Tim mạch (CSNB)', 0, 1, 0],
      ['', 'Tổng cộng', 11, 4, 2],
      ['Người tạo: PHAN THỊ SINH'],
    ];

    const file = makeMatrixFile(aoa);
    const res = await parseHisMatrixExcel(file, '2026-11-22');

    expect(res.orderDate).toBe('2026-11-23');
    // 11 + 3 + 2 + 1 = 17 suất
    expect(res.totalMeals).toBe(17);
    expect(res.records.length).toBe(4);
    expect(res.records[0]).toMatchObject({
      department: 'Khoa Hồi sức – Cấp cứu – Chống độc (CSNB)',
      order_date: '2026-11-23',
      quantity: 11,
      status: 'Pending',
    });
  });

  it('báo lỗi rõ ràng khi file trống hoặc thiếu cột Tên khoa', async () => {
    const file = makeMatrixFile([['Tiêu đề không có bảng']]);
    await expect(parseHisMatrixExcel(file, '2026-11-23')).rejects.toThrow(/Tên khoa/i);
  });
});