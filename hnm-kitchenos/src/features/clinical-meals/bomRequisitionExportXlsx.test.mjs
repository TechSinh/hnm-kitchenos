import { describe, it, expect, vi, beforeEach } from 'vitest';
import XLSX from 'xlsx-js-style';
import { exportBomRequisitionXLSX } from './bomRequisitionExportXlsx.mjs';

describe('exportBomRequisitionXLSX', () => {
  beforeEach(() => {
    vi.spyOn(XLSX, 'writeFile').mockImplementation(() => {});
  });

  it('khử trùng dòng trùng, tạo công thức tính và sinh sheet cảnh báo khi có mã thiếu định mức', () => {
    let capturedWb = null;
    vi.spyOn(XLSX, 'writeFile').mockImplementation((wb) => {
      capturedWb = wb;
    });

    exportBomRequisitionXLSX({
      filterDate: '2026-11-23',
      filterSession: 'ALL',
      bomRequisition: {
        total_portions: 25,
        material_summary: [
          { material_code: 'BB006', material_name: 'Bún tươi', output_unit: 'kg', total_required_qty: 3.6, diet_code_count: 1 },
          { material_code: 'BB006', material_name: 'Bún tươi', output_unit: 'kg', total_required_qty: 3.6, diet_code_count: 1 },
        ],
        dish_breakdown: [
          {
            diet_code: 'BT01-06',
            dish_name: 'Bún thịt gà xé',
            material_code: 'BB006',
            material_name: 'Bún tươi',
            qty_per_portion: 180,
            portion_unit: 'g',
            portions: 20,
            required_qty: 3.6,
            output_unit: 'kg',
          },
          // Dòng trùng cố tình đưa vào để kiểm tra khử trùng
          {
            diet_code: 'BT01-06',
            dish_name: 'Bún thịt gà xé',
            material_code: 'BB006',
            material_name: 'Bún tươi',
            qty_per_portion: 180,
            portion_unit: 'g',
            portions: 20,
            required_qty: 3.6,
            output_unit: 'kg',
          },
        ],
        missing_diet_codes: [
          { diet_code: 'DD06A-06', portions: 5 },
        ],
      },
    });

    expect(capturedWb).not.toBeNull();
    expect(capturedWb.SheetNames).toEqual([
      'Dinh_Muc_Chi_Tiet',
      'Tong_Hop_Xuat_Kho',
      'Canh_Bao_Thieu_DM',
    ]);

    const wsDetail = capturedWb.Sheets['Dinh_Muc_Chi_Tiet'];
    // Hàng 5 là dòng dữ liệu đầu tiên; cột G (G5) phải là công thức chia 1000
    expect(wsDetail['G5']?.f).toBe('ROUND((E5*F5)/1000,3)');
    // Chỉ có 1 dòng dữ liệu thực sự (hàng 5), hàng 6 là dòng TỔNG CỘNG
    expect(wsDetail['A6']?.v).toBe('TỔNG CỘNG KHỐI LƯỢNG NGUYÊN LIỆU');
  });
});