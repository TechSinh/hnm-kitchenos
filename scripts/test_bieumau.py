"""Test biểu mẫu T-0082. Chạy: python -I -m unittest discover -s scripts -p "test_bieumau.py" """
import importlib.util
import re
import tempfile
import unittest
from pathlib import Path

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('bm', ROOT / 'scripts' / 'build-bieumau.py')
bm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bm)

STD = ['01_KHO_NHAP_TON_15SKU', '02_BEP_DINH_MUC_5MON', '03_BEP_DOI_CHIEU_14NGAY', '06_KETOAN_HOA_DON_BENH_VIEN', '07_KETOAN_CONG_NO_NHA_CUNG_CAP']
HR = ['04_NHANSU_BAC_LUONG', '05_NHANSU_BANG_LUONG_THANG']


class BieuMau(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        bm.build_all(cls.tmp.name)
        cls.wb = {n: load_workbook(Path(cls.tmp.name) / f'{n}.xlsx') for n in STD + HR}

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def entry(self, name):  # sheet nhập: sheet 2 với 5 form thường, sheet 1 với 2 form nhân sự
        wb = self.wb[name]
        return wb.worksheets[1] if name in STD else wb.worksheets[0]

    def dvs(self, ws):
        return ws.data_validations.dataValidation

    def test_01_headers_match_reader(self):  # #1, #4
        mjs = (ROOT / 'src/features/payroll/salaryScaleImport.mjs').read_text(encoding='utf-8')
        want = re.search(r"salaryScaleHeaders = \[(.*?)\];", mjs).group(1)
        want = [x.strip().strip("'") for x in want.split("', '")]
        ws = self.wb['04_NHANSU_BAC_LUONG'].worksheets[0]
        self.assertEqual([c.value for c in ws[1]][:4], want)
        ws = self.wb['05_NHANSU_BANG_LUONG_THANG'].worksheets[0]
        self.assertEqual([c.value for c in ws[1]][1:], bm.PAYROLL_HEADERS[1:])
        self.assertIsNone(ws['A1'].value)

    def test_02_import_sheet_is_first(self):  # #5
        for n in HR:
            self.assertEqual(self.wb[n].sheetnames[0], 'Nhập phần mềm')
        for n in STD:
            self.assertEqual(self.wb[n].sheetnames[0], 'Hướng dẫn')

    def test_03_import_sheets_have_no_example_rows(self):  # #16
        ws = self.wb['04_NHANSU_BAC_LUONG'].worksheets[0]
        self.assertTrue(all(c.value is None for row in ws.iter_rows(min_row=2) for c in row))
        ws = self.wb['05_NHANSU_BANG_LUONG_THANG'].worksheets[0]
        self.assertTrue(all(c.value is None for row in ws.iter_rows(min_row=3, min_col=3) for c in row))
        self.assertEqual(ws['B3'].value, 1)  # TT có sẵn là số

    def test_04_money_cells_are_numbers_with_format(self):  # #6
        for n in STD:
            ws = self.entry(n)
            for c in ws[6]:
                if c.number_format == '#,##0':
                    self.assertIn(c.data_type, ('n', 'f'), f'{n} {c.coordinate}')
            self.assertTrue(any(c.number_format == '#,##0' for c in ws[7]), n)
        ws = self.wb['04_NHANSU_BAC_LUONG'].worksheets[0]
        self.assertEqual(ws['B2'].number_format, '#,##0')
        self.assertEqual(ws['C2'].number_format, '#,##0')

    def test_05_validations(self):  # #7 #8 #9
        for n in STD + HR:
            ws = self.entry(n)
            kinds = {(d.type, d.operator, d.formula1) for d in self.dvs(ws)}
            self.assertIn(('decimal', 'greaterThanOrEqual', '0'), kinds, n)
        for n in ('01_KHO_NHAP_TON_15SKU', '03_BEP_DOI_CHIEU_14NGAY', '06_KETOAN_HOA_DON_BENH_VIEN', '07_KETOAN_CONG_NO_NHA_CUNG_CAP'):
            self.assertTrue(any(d.type == 'date' for d in self.dvs(self.entry(n))), n)
        self.assertTrue(any(d.type == 'list' and 'kg' in d.formula1 for d in self.dvs(self.entry('01_KHO_NHAP_TON_15SKU'))))
        self.assertTrue(any(d.type == 'decimal' and d.operator == 'between' and d.formula2 == '100' for d in self.dvs(self.entry('04_NHANSU_BAC_LUONG'))))
        self.assertTrue(any(d.type == 'custom' for d in self.dvs(self.entry('06_KETOAN_HOA_DON_BENH_VIEN'))))

    def test_06_duplicate_highlight(self):  # #10
        for n in ('01_KHO_NHAP_TON_15SKU', '06_KETOAN_HOA_DON_BENH_VIEN', '07_KETOAN_CONG_NO_NHA_CUNG_CAP') + tuple(HR):
            rules = [r.formula[0] for cf in self.entry(n).conditional_formatting for r in cf.rules]
            self.assertTrue(any('COUNTIF' in x for x in rules), n)

    def test_07_vietnamese_text(self):  # #11
        ws = self.entry('01_KHO_NHAP_TON_15SKU')
        self.assertEqual(ws['C5'].value, 'Tên nguyên liệu')
        self.assertEqual(ws['C1'].value, 'CÔNG TY CP TM HOÀNG NHẬT MINH')
        self.assertEqual(self.wb['04_NHANSU_BAC_LUONG'].worksheets[0]['A1'].value, 'Chức danh')

    def test_08_formulas(self):  # #12 (chưa tính lại bằng LibreOffice)
        ws = self.entry('01_KHO_NHAP_TON_15SKU')
        self.assertEqual(ws['H7'].value, '=IF(OR(E7="",G7=""),"",E7*G7)')
        self.assertIn('TODAY()', ws['I7'].value)
        self.assertEqual(ws['H22'].value, '=SUM(H7:H21)')
        ws = self.entry('02_BEP_DINH_MUC_5MON')
        self.assertIn('/1000*(1+', ws['G7'].value)
        ws = self.entry('03_BEP_DOI_CHIEU_14NGAY')
        self.assertIn('>=0.95', ws['K7'].value)

    def test_09_example_row_is_grey(self):  # #13
        for n in STD:
            ws = self.entry(n)
            self.assertTrue(ws['A6'].fill.start_color.rgb.endswith('D9D9D9'), n)

    def test_10_locking(self):  # #14
        for n in STD:
            ws = self.entry(n)
            self.assertTrue(ws.protection.sheet, n)
        ws = self.entry('01_KHO_NHAP_TON_15SKU')
        self.assertTrue(ws['H7'].protection.locked)       # công thức khóa
        self.assertFalse(ws['E7'].protection.locked)      # ô nhập mở

    def test_11_print_and_signature(self):  # #15
        for n in STD:
            ws = self.entry(n)
            self.assertEqual(ws.page_setup.paperSize, 9, n)
            self.assertTrue(ws.print_area, n)
            self.assertTrue(any(c.value == '(Ký, ghi rõ họ tên)' for row in ws.iter_rows() for c in row), n)
            self.assertEqual(len(ws._images), 1, n)  # logo
        for n in HR:
            ws = self.wb[n]['Bản in']
            self.assertEqual(ws.page_setup.paperSize, 9, n)
            self.assertEqual(len(ws._images), 1, n)


if __name__ == '__main__':
    unittest.main()
