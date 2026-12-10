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
      'Tong_Hop_Dat_Hang',
      'Chi_Tiet_6_Bua',
      'Canh_Bao_Thieu_DM',
    ]);

    const wsByMeal = capturedWb.Sheets['Chi_Tiet_6_Bua'];
    // Hàng dữ liệu đầu tiên của bảng 6 bữa: cột F = số suất, cột G = khối lượng (kg)
    const dataRows = wsByMeal['!ref']
      ? XLSX.utils.sheet_to_json(wsByMeal, { header: 1, defval: '' }).filter(
          (r) => String(r[0] || '').trim() === 'BT01-06'
        )
      : [];
    // Dòng trùng (BT01-06 / BB006 / 20 suất) phải bị gộp còn đúng 1 dòng
    expect(dataRows.length).toBe(1);
    expect(Number(dataRows[0][6])).toBeCloseTo(3.6, 3);
  });
});