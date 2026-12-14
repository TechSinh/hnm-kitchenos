"""Tạo 7 biểu mẫu .xlsx trong docs/biểu-mẫu/ (T-0082). Chạy: python -I scripts/build-bieumau.py
Đây là mẫu thu thập số liệu, KHÔNG chạm database. Tiêu đề 2 file nhân sự phải khớp bộ đọc trong src/."""
import datetime
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.drawing.image import Image as XlImage
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Protection, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.properties import PageSetupProperties

COMPANY = 'CÔNG TY CP TM HOÀNG NHẬT MINH'
LOGO = Path(__file__).resolve().parent / 'assets' / 'logo-hnm.jpg'
SALARY_SCALE_HEADERS = ['Chức danh', 'Thu nhập thỏa thuận', 'Tổng các khoản PC, Hỗ trợ', 'Tỷ lệ bảo hiểm (%)']  # = salaryScaleImport.mjs:2
PAYROLL_HEADERS = ['', 'TT', 'Mã NV', 'Họ và tên', 'Chức danh', 'Tổng thu nhập', 'Công tính lương',
                   'Ngày thường', 'Tổng tiền thêm giờ', 'Tổng các khoản PC', 'TN thực lĩnh']  # = ImportStaffExcel.jsx:71-111
UNITS = '"kg,g,lít,ml,cái,gói,chai,hộp,thùng,lon,bó,quả,vỉ,túi,bao,can"'
SERIAL_2000 = '36526'  # 01/01/2000, ngày nhỏ nhất chấp nhận

THIN = Side(style='thin', color='999999')
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
HEAD_FILL = PatternFill('solid', start_color='1F3864')
CALC_FILL = PatternFill('solid', start_color='E8F0FE')
EX_FILL = PatternFill('solid', start_color='D9D9D9')
RED_FILL = PatternFill('solid', start_color='FFC7CE', end_color='FFC7CE')
UNLOCK = Protection(locked=False)
FMT = {'money': '#,##0', 'dec': '#,##0.##', 'int': '0', 'pct': '0.0', 'date': 'dd/mm/yyyy', 'phone': '@', 'pct%': '0.0%'}
ERR = {
    'money': ('Số tiền', 'Nhập số không âm (ví dụ 135000), không gõ chữ hay dấu chấm ngăn cách.'),
    'dec': ('Số lượng', 'Nhập số không âm. 0 là số liệu hợp lệ.'),
    'int': ('Số lượng', 'Nhập số không âm.'),
    'pct': ('Phần trăm', 'Nhập số từ 0 đến 100, không gõ ký hiệu %.'),
    'date': ('Ngày', 'Nhập ngày đúng dạng ngày/tháng/năm, từ năm 2000 trở đi.'),
    'list': ('Đơn vị', 'Chọn trong danh sách. Đơn vị khác danh sách: bấm Có để giữ, nhưng ghi rõ ở ô Tên nguyên liệu.'),
}


def col(h, kind='text', w=16, key=None, ex=None, desc='', how='', err='', f=None, total=False, dup=False, default=None, valid=None):
    return dict(h=h, kind=kind, w=w, key=key, ex=ex, desc=desc, how=how, err=err, f=f, total=total, dup=dup, default=default, valid=valid)


def style_head(c):
    c.font = Font(bold=True, color='FFFFFF')
    c.fill = HEAD_FILL
    c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
    c.border = BORDER


def add_validation(ws, kind, rng, custom=None):
    if custom:
        dv = DataValidation(type='custom', formula1=custom[0], allow_blank=True, showErrorMessage=True,
                            errorTitle='Giá trị không hợp lệ', error=custom[1])
    elif kind == 'list':
        dv = DataValidation(type='list', formula1=UNITS, allow_blank=True, showErrorMessage=True, errorStyle='warning',  # cảnh báo, không chặn: SKU thật có đơn vị ngoài danh sách
                            errorTitle=ERR['list'][0], error=ERR['list'][1])
    elif kind == 'date':
        dv = DataValidation(type='date', operator='greaterThanOrEqual', formula1=SERIAL_2000, allow_blank=True,
                            showErrorMessage=True, errorTitle=ERR['date'][0], error=ERR['date'][1])
    elif kind == 'pct':
        dv = DataValidation(type='decimal', operator='between', formula1='0', formula2='100', allow_blank=True,
                            showErrorMessage=True, errorTitle=ERR['pct'][0], error=ERR['pct'][1])
    elif kind in ('money', 'dec', 'int'):
        dv = DataValidation(type='decimal', operator='greaterThanOrEqual', formula1='0', allow_blank=True,
                            showErrorMessage=True, errorTitle=ERR[kind][0], error=ERR[kind][1])
    else:
        return
    dv.add(rng)
    ws.add_data_validation(dv)


def dup_rule(ws, letter, first, last):
    ws.conditional_formatting.add(f'{letter}{first}:{letter}{last}', FormulaRule(
        formula=[f'AND({letter}{first}<>"",COUNTIF(${letter}${first}:${letter}${last},{letter}{first})>1)'], fill=RED_FILL))


def print_setup(ws, area, title_rows=None, landscape=True):
    ws.page_setup.orientation = 'landscape' if landscape else 'portrait'
    ws.page_setup.paperSize = 9  # A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
    ws.print_area = area
    if title_rows:
        ws.print_title_rows = title_rows
    ws.page_margins.left = ws.page_margins.right = 0.4


def signatures(ws, row, ncols, labels):
    for i, lab in enumerate(labels):
        c = ws.cell(row=row, column=1 + round(i * ncols / len(labels)), value=lab)
        c.font = Font(bold=True)
        n = ws.cell(row=row + 1, column=c.column, value='(Ký, ghi rõ họ tên)')
        n.font = Font(italic=True, color='595959', size=9)


def banner(ws, title, ncols, meta, with_meta_inputs=True):
    last = L(ncols)
    ws['C1'] = COMPANY  # A1:B1 dành cho logo
    ws['C1'].font = Font(bold=True, size=12)
    ws['C1'].alignment = Alignment(vertical='center')
    ws['A2'] = title
    ws['A2'].font = Font(bold=True, size=14, color='1F3864')
    ws.merge_cells(f'C1:{last}1')
    ws.merge_cells(f'A2:{last}2')
    ws['A2'].alignment = Alignment(horizontal='center')
    ws.row_dimensions[1].height = 42
    img = XlImage(str(LOGO))
    img.height, img.width = 40, round(40 * img.width / img.height)
    ws.add_image(img, 'A1')
    for i, lab in enumerate(meta):
        c = ws.cell(row=3, column=1 + 2 * i, value=lab + ':')
        c.font = Font(bold=True)
        inp = ws.cell(row=3, column=2 + 2 * i)
        inp.border = Border(bottom=THIN)
        inp.protection = UNLOCK
        if lab.startswith('Ngày'):
            inp.number_format = FMT['date']


def guide_sheet(ws, f):
    ws.column_dimensions['A'].width = 26
    ws.column_dimensions['B'].width = 38
    ws.column_dimensions['C'].width = 46
    ws.column_dimensions['D'].width = 42
    rows = [(f['title'], None), ('Mục đích', f['purpose']), ('Ai điền', f['who']), ('Khi nào điền', f['when']),
            ('Lưu ý chung', 'Dòng màu xám là ví dụ, không xóa, không nhập vào phần mềm. Ô màu xanh nhạt là công thức, '
                            'không sửa. Chỉ gõ vào ô trắng. Ô tiền gõ số thuần (135000), không gõ chữ, dấu chấm hay phẩy ngăn cách.')]
    r = 1
    for k, v in rows:
        ws.cell(row=r, column=1, value=k).font = Font(bold=True, size=14 if v is None else 11, color='1F3864')
        if v:
            ws.cell(row=r, column=2, value=v).alignment = Alignment(wrap_text=True, vertical='top')
            ws.merge_cells(start_row=r, start_column=2, end_row=r, end_column=4)
            ws.row_dimensions[r].height = 48 if len(v) > 90 else 20
        r += 1
    r += 1
    for j, h in enumerate(['Cột', 'Ý nghĩa', 'Cách điền', 'Lỗi hay gặp']):
        style_head(ws.cell(row=r, column=1 + j, value=h))
    for c in f['cols_guide']:
        r += 1
        for j, v in enumerate(c):
            cell = ws.cell(row=r, column=1 + j, value=v)
            cell.alignment = Alignment(wrap_text=True, vertical='top')
            cell.border = BORDER
    r += 2
    ws.cell(row=r, column=1, value='Lỗi hay gặp chung').font = Font(bold=True)
    for e in f['common_errors']:
        r += 1
        ws.cell(row=r, column=1, value='• ' + e).alignment = Alignment(wrap_text=True, vertical='top')
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=4)
        ws.row_dimensions[r].height = 30
    print_setup(ws, f'A1:D{r}', landscape=False)


def build_standard(path, f):
    wb = Workbook()
    guide_sheet(wb.active, {**f, 'cols_guide': [(c['h'], c['desc'], c['how'], c['err']) for c in f['cols']]})
    wb.active.title = 'Hướng dẫn'
    ws = wb.create_sheet(f['sheet'])
    cols = f['cols']
    n = len(cols)
    letters = {c['key']: L(i + 1) for i, c in enumerate(cols) if c['key']}
    first, last = 7, 6 + f['rows']
    tot = last + 1
    banner(ws, f['title'], n, f['meta'])
    for i, c in enumerate(cols):
        ws.column_dimensions[L(i + 1)].width = max(c['w'], 12 if i == 0 else 0)
        style_head(ws.cell(row=5, column=i + 1, value=c['h']))
    ws.row_dimensions[5].height = 42
    for i, c in enumerate(cols):
        ex = ws.cell(row=6, column=i + 1, value=c['ex'])
        ex.fill, ex.font, ex.border = EX_FILL, Font(italic=True, color='595959'), BORDER
        if c['kind'] in FMT:
            ex.number_format = FMT[c['kind']]
        for r in range(first, last + 1):
            cell = ws.cell(row=r, column=i + 1)
            cell.border = BORDER
            if c['kind'] == 'seq':
                cell.value = r - first + 1
            elif c['f']:
                cell.value = c['f'].format(r=r, **letters)
                cell.fill = CALC_FILL
                cell.number_format = FMT.get(c['kind'], 'General')
            else:
                cell.protection = UNLOCK
                cell.number_format = FMT.get(c['kind'], 'General')
                if c['default'] is not None:
                    cell.value = c['default']
        if c['kind'] not in ('text', 'seq', 'phone') and not c['f']:
            add_validation(ws, c['kind'], f'{L(i + 1)}{first}:{L(i + 1)}{last}')
        if c['valid']:
            add_validation(ws, c['kind'], f'{L(i + 1)}{first}:{L(i + 1)}{last}',
                           custom=(c['valid'][0].format(r=first, **letters), c['valid'][1]))
        if c['dup']:
            dup_rule(ws, L(i + 1), first, last)
    sums = [i for i, c in enumerate(cols) if c['total']]
    if sums:
        ws.cell(row=tot, column=1, value='Cộng').font = Font(bold=True)
        for i in sums:
            c = ws.cell(row=tot, column=i + 1, value=f'=SUM({L(i + 1)}{first}:{L(i + 1)}{last})')
            c.number_format = FMT[cols[i]['kind']]
            c.font, c.fill, c.border = Font(bold=True), CALC_FILL, BORDER
    nxt = (tot if sums else last) + 1
    if f.get('extra'):
        nxt = f['extra'](ws, dict(letters=letters, first=first, last=last, nxt=nxt, n=n)) or nxt
    sig = nxt + 2
    signatures(ws, sig, n, f['sign'])
    ws.protection.sheet = True  # shortcut: không đặt mật khẩu, người dùng tự bật/tắt khi cần sửa mẫu
    ws.freeze_panes = 'A6'
    print_setup(ws, f'A1:{L(n)}{sig + 1}', '5:5')
    wb.save(path)


def put(ws, r, c, v, fmt=None, bold=False, calc=False, unlocked=False):
    cell = ws.cell(row=r, column=c, value=v)
    if fmt:
        cell.number_format = fmt
    if bold:
        cell.font = Font(bold=True)
    if calc:
        cell.fill, cell.border = CALC_FILL, BORDER
    if unlocked:
        cell.protection, cell.border = UNLOCK, BORDER
    return cell


def stock_extra(ws, x):
    c, r = x['letters']['canh'], x['nxt']
    put(ws, r, 1, 'Số dòng sắp hết hạn (<30 ngày) hoặc quá hạn:', bold=True)
    put(ws, r, 5, f'=COUNTIF({c}{x["first"]}:{c}{x["last"]},"QUÁ HẠN")+COUNTIF({c}{x["first"]}:{c}{x["last"]},"Sắp*")', calc=True)
    return r + 1


def bom_extra(ws, x):
    lt, r0 = x['letters'], x['nxt'] + 1
    put(ws, r0 - 0, 1, 'TỔNG GIÁ VỐN MỖI MÓN (gõ tên món đúng như cột "Món"):', bold=True)
    for i in range(5):
        r = r0 + 1 + i
        put(ws, r, 1, None, unlocked=True)
        put(ws, r, 7, f'=IF(A{r}="","",SUMIF($A${x["first"]}:$A${x["last"]},A{r},${lt["tt"]}${x["first"]}:${lt["tt"]}${x["last"]}))', FMT['money'], calc=True)
    return r0 + 6


def recon_extra(ws, x):
    lt, r = x['letters'], x['nxt']
    k, d = lt['khop'], lt['dat']
    rg = lambda c: f'{c}{x["first"]}:{c}{x["last"]}'
    put(ws, r, 1, 'Số ngày đã nhập:', bold=True)
    put(ws, r, 5, f'=COUNTIF({rg(d)},"?*")', calc=True)  # đếm cả ngày THIẾU BOM (khớp rỗng)
    put(ws, r + 1, 1, 'Số ngày đạt (khớp từ 95%):', bold=True)
    put(ws, r + 1, 5, f'=COUNTIF({rg(d)},"Đạt")', calc=True)
    put(ws, r + 2, 1, 'Tỷ lệ ngày đạt:', bold=True)
    put(ws, r + 2, 5, f'=IF(E{r}=0,"",E{r + 1}/E{r})', FMT['pct%'], calc=True)
    return r + 3


def build_import_first(path, f):
    """Sheet 1 = sheet nhập vào phần mềm (bộ đọc chỉ lấy sheet đầu); sheet 2 Hướng dẫn; sheet 3 Bản in."""
    wb = Workbook()
    ws = wb.active
    ws.title = 'Nhập phần mềm'
    f['fill_entry'](ws)
    ws.protection.sheet = False
    guide_sheet(wb.create_sheet('Hướng dẫn'), f)
    f['print_sheet'](wb.create_sheet('Bản in'))
    wb.save(path)


def entry_salary_scale(ws):
    for j, h in enumerate(SALARY_SCALE_HEADERS):
        style_head(ws.cell(row=1, column=1 + j, value=h))
        ws.column_dimensions[L(1 + j)].width = [30, 22, 26, 20][j]
    for r in range(2, 202):
        for j, kind in enumerate(['text', 'money', 'money', 'pct']):
            c = ws.cell(row=r, column=1 + j)
            c.number_format = FMT[kind] if kind != 'text' else 'General'
            c.border = BORDER
    add_validation(ws, 'money', 'B2:C201')
    add_validation(ws, 'pct', 'D2:D201')
    dup_rule(ws, 'A', 2, 201)
    ws.freeze_panes = 'A2'


def print_salary_scale(ws):
    banner(ws, 'BẢNG BẬC LƯƠNG THEO CHỨC DANH', 5, ['Ngày lập', 'Người lập'])
    for j, h in enumerate(['STT'] + SALARY_SCALE_HEADERS):
        style_head(ws.cell(row=5, column=1 + j, value=h))
        ws.column_dimensions[L(1 + j)].width = [12, 30, 22, 26, 20][j]
    for i in range(60):
        r = 6 + i
        put(ws, r, 1, i + 1).border = BORDER
        for j in range(4):
            src = f"'Nhập phần mềm'!{L(1 + j)}{2 + i}"
            put(ws, r, 2 + j, f'=IF({src}="","",{src})', FMT['money'] if j in (1, 2) else None, calc=True)
    signatures(ws, 68, 5, ['Người lập', 'Kế toán duyệt'])
    print_setup(ws, 'A1:E69', '5:5', landscape=False)


def entry_payroll(ws):
    for j, h in enumerate(PAYROLL_HEADERS):
        c = ws.cell(row=1, column=1 + j, value=h or None)
        if h:
            style_head(c)
        ws.column_dimensions[L(1 + j)].width = [4, 7, 14, 28, 24, 18, 16, 14, 18, 18, 18][j]
    note = ws.cell(row=2, column=8, value='(số giờ tăng ca)')
    note.font = Font(italic=True, size=9, color='595959')
    for r in range(3, 203):
        ws.cell(row=r, column=2, value=r - 2).border = BORDER
        for j in range(3, 11):
            c = ws.cell(row=r, column=1 + j)
            c.border = BORDER
            c.number_format = 'General' if j < 5 else (FMT['dec'] if j in (7, 8) else FMT['money'])
    for rng, kind in (('F3:F202', 'money'), ('G3:H202', 'dec'), ('I3:K202', 'money')):
        add_validation(ws, kind, rng)
    dup_rule(ws, 'C', 3, 202)
    ws.freeze_panes = 'A3'


def print_payroll(ws):
    banner(ws, 'BẢNG LƯƠNG THÁNG', 10, ['Tháng/năm', 'Người lập'])
    for j in range(1, 11):
        style_head(ws.cell(row=5, column=j, value=PAYROLL_HEADERS[j]))
        ws.column_dimensions[L(j)].width = [7, 14, 26, 22, 16, 14, 12, 16, 16, 16][j - 1]
    for i in range(60):
        r = 6 + i
        for j in range(1, 11):
            src = f"'Nhập phần mềm'!{L(1 + j)}{3 + i}"
            put(ws, r, j, f'=IF({src}="","",{src})', FMT['money'] if j >= 6 else None, calc=True)
    signatures(ws, 68, 10, ['Người lập', 'Kế toán duyệt'])
    print_setup(ws, 'A1:J69', '5:5')


def g(*rows):
    return list(rows)


COMMON = ['Gõ chữ vào ô tiền (ví dụ "135.000đ"): chỉ gõ số 135000.',
          'Xóa dòng xám ví dụ hoặc ghi đè lên nó.',
          'Để trống ô bắt buộc rồi nộp: kế toán sẽ trả lại.']

FORMS = {
    '01_KHO_NHAP_TON_15SKU.xlsx': dict(
        kind='std', sheet='Nhập tồn', title='BẢNG NHẬP TỒN 15 SKU', rows=15, meta=['Ngày lập', 'Người lập', 'Kho'],
        sign=['Thủ kho', 'Kế toán duyệt', 'Người lập'], extra=stock_extra,
        purpose='Ghi số tồn đếm thật của 15 nguyên liệu nhóm A, làm số gốc đầu tiên để đối chiếu.',
        who='Thủ kho đếm và ghi; người hỗ trợ đếm ký tên ở cột Người đếm.',
        when='Cuối ca, 30–60 phút, các ngày 1–3 của đợt pilot.', common_errors=COMMON,
        cols=[
            col('STT', 'seq', 6, ex='VD', desc='Số thứ tự dòng.', how='Có sẵn, không sửa.', err='Không có.'),
            col('Mã NL', 'text', 12, 'ma', 'NL001', 'Mã nguyên liệu trong phần mềm.', 'Gõ đúng mã dạng NL001.', 'Gõ sai mã hoặc 2 dòng cùng mã: ô tô đỏ.', dup=True),
            col('Tên nguyên liệu', 'text', 28, None, 'Thịt heo ba chỉ', 'Tên gọi ở kho.', 'Gõ tên đủ dấu.', 'Viết tắt khó hiểu.'),
            col('Đơn vị', 'list', 10, None, 'kg', 'Đơn vị đếm.', 'Chọn trong danh sách.', 'Đếm bằng kg nhưng giá tính theo g.'),
            col('Tồn đếm thật', 'dec', 12, 'ton', 12.5, 'Số lượng đếm thực tế.', 'Nhập số, 0 nếu hết hàng.', 'Bỏ trống thay vì ghi 0.'),
            col('Hạn dùng gần nhất', 'date', 14, 'han', datetime.date(2026, 12, 31), 'Hạn của lô gần hết hạn nhất.', 'Ngày/tháng/năm.', 'Gõ sai thứ tự ngày/tháng.'),
            col('Đơn giá gần nhất (đ/đơn vị)', 'money', 16, 'gia', 135000, 'Giá nhập gần nhất theo đúng đơn vị đã chọn.', 'Gõ số thuần.', 'Giá theo kg nhưng đơn vị là g.'),
            col('Giá trị tồn (đ)', 'money', 16, 'gt', 1687500, 'Tồn × đơn giá, tự tính.', 'Không sửa.', 'Không có.', f='=IF(OR({ton}{r}="",{gia}{r}=""),"",{ton}{r}*{gia}{r})', total=True),
            col('Cảnh báo hạn', 'text', 22, 'canh', '', 'Báo quá hạn hoặc sắp hết hạn dưới 30 ngày.', 'Tự tính, không sửa.', 'Không có.',
                f='=IF({han}{r}="","",IF({han}{r}<TODAY(),"QUÁ HẠN",IF({han}{r}-TODAY()<30,"Sắp hết hạn (<30 ngày)","")))'),
            col('Người đếm', 'text', 16, None, 'Nguyễn Văn A', 'Người trực tiếp đếm.', 'Gõ họ tên.', 'Để trống.'),
            col('Ngày đếm', 'date', 12, None, datetime.date(2026, 12, 15), 'Ngày đếm thực tế.', 'Ngày/tháng/năm.', 'Ghi ngày lập thay vì ngày đếm.'),
            col('Kho', 'text', 12, None, 'KHO_CHINH', 'Mã kho.', 'Có sẵn KHO_CHINH, chỉ đổi khi đếm kho khác.', 'Gõ tên kho thay vì mã.', default='KHO_CHINH'),
        ]),
    '02_BEP_DINH_MUC_5MON.xlsx': dict(
        kind='std', sheet='Định mức', title='BIÊN BẢN ĐỊNH MỨC NGUYÊN LIỆU 5 MÓN', rows=50, meta=['Ngày cân thử', 'Người lập'],
        sign=['Bếp trưởng', 'Kế toán duyệt', 'Người lập'], extra=bom_extra,
        purpose='Ghi định lượng nguyên liệu và hao hụt của từng món sau khi cân thử, để tính giá vốn mỗi món.',
        who='Bếp trưởng cân thử và ghi; kế toán duyệt giá.',
        when='Sau mỗi lần cân nấu thử 1 mẻ, 2–3 buổi ngắn.',
        common_errors=COMMON + ['Chưa có biên bản cân thử và chữ ký thì chưa tính là định mức đã chốt.',
                                'Quy ước hao hụt của mẫu: thành tiền = định lượng/1000 × (1 + hao hụt%/100) × đơn giá đ/kg. Kế toán xác nhận quy ước này.'],
        cols=[
            col('Món', 'text', 22, None, 'Cơm sườn', 'Tên món.', 'Lặp lại tên món ở mỗi dòng nguyên liệu, gõ giống nhau.', 'Gõ khác chữ hoa, dấu giữa các dòng của cùng món.'),
            col('Mã NL', 'text', 12, None, 'NL001', 'Mã nguyên liệu trong phần mềm.', 'Dạng NL001.', 'Gõ sai mã.'),
            col('Tên nguyên liệu', 'text', 26, None, 'Sườn heo', 'Tên nguyên liệu.', 'Gõ tên đủ dấu.', 'Viết tắt.'),
            col('Định lượng/món (g)', 'dec', 14, 'dl', 150, 'Gram nguyên liệu cho 1 món.', 'Số gram, không gõ kg.', 'Gõ kg thay vì gram.'),
            col('Hao hụt (%)', 'pct', 12, 'hh', 5, 'Phần trăm hao hụt khi sơ chế, nấu.', 'Số 0–100, không gõ %.', 'Gõ 0.05 thay vì 5.'),
            col('Đơn giá (đ/kg)', 'money', 14, 'gia', 135000, 'Giá nguyên liệu mỗi kg.', 'Số thuần, kế toán duyệt.', 'Gõ giá theo gram.'),
            col('Thành tiền/món (đ)', 'money', 16, 'tt', 141750, 'Giá vốn nguyên liệu này trong 1 món.', 'Tự tính.', 'Không có.',
                f='=IF(OR({dl}{r}="",{gia}{r}=""),"",{dl}{r}/1000*(1+IF({hh}{r}="",0,{hh}{r})/100)*{gia}{r})'),
        ]),
    '03_BEP_DOI_CHIEU_14NGAY.xlsx': dict(
        kind='std', sheet='Đối chiếu', title='BẢNG ĐỐI CHIẾU 14 NGÀY', rows=14, meta=['Từ ngày', 'Người lập'],
        sign=['Thủ kho', 'Bếp trưởng', 'Kế toán duyệt', 'Người lập'], extra=recon_extra,
        purpose='So lượng nguyên liệu phải dùng theo định mức với lượng xuất kho thực tế mỗi ngày.',
        who='Thủ kho ghi xuất thực tế; bếp trưởng ghi món đã làm; kế toán duyệt.', when='Hằng ngày từ ngày 4 đến ngày 14 của pilot.',
        common_errors=COMMON + ['Tỷ lệ khớp = 100% trừ phần trăm lệch (theo tiền). Mỗi ngày đạt khi khớp từ 95%.'],
        cols=[
            col('Ngày', 'date', 12, None, datetime.date(2026, 12, 18), 'Ngày làm việc.', 'Ngày/tháng/năm.', 'Bỏ sót ngày.'),
            col('Món/suất đã làm', 'text', 24, None, 'Cơm sườn', 'Món hoặc suất đã làm trong ngày.', 'Theo phiếu bếp.', 'Gộp nhiều món một dòng.'),
            col('Số lượng', 'int', 10, None, 120, 'Số suất đã làm.', 'Số nguyên.', 'Gõ số dư.'),
            col('NL phải dùng theo BOM (kg)', 'dec', 14, None, 18, 'Tổng nguyên liệu theo định mức.', 'Số kg.', 'Gõ gram.'),
            col('Xuất kho thực tế (kg)', 'dec', 14, None, 19, 'Tổng nguyên liệu thực xuất.', 'Số kg.', 'Gõ gram.'),
            col('Giá trị theo BOM (đ)', 'money', 15, 'gb', 2430000, 'Tiền của lượng theo định mức.', 'Số thuần.', 'Bỏ trống.'),
            col('Giá trị xuất thực tế (đ)', 'money', 15, 'gx', 2565000, 'Tiền của lượng thực xuất.', 'Số thuần.', 'Bỏ trống.'),
            col('Lệch (đ)', 'money', 13, 'lech', 135000, 'Thực tế trừ định mức.', 'Tự tính.', 'Không có.', f='=IF(OR({gb}{r}="",{gx}{r}=""),"",{gx}{r}-{gb}{r})'),
            col('Lệch (%) theo tiền', 'pct%', 12, 'lp', 0.0556, 'Lệch chia giá trị định mức.', 'Tự tính.', 'Không có.', f='=IF(OR({gb}{r}="",{gx}{r}="",{gb}{r}=0),"",({gx}{r}-{gb}{r})/{gb}{r})'),
            col('Tỷ lệ khớp', 'pct%', 12, 'khop', 0.9444, '100% trừ phần trăm lệch.', 'Tự tính.', 'Không có.', f='=IF({lp}{r}="","",1-ABS({lp}{r}))'),
            col('Đạt (≥95%)', 'text', 12, 'dat', 'Không đạt', 'Đạt nếu khớp từ 95%.', 'Tự tính.', 'Không có.', f='=IF(AND({gb}{r}<>"",{gx}{r}<>"",{gb}{r}=0,{gx}{r}>0),"THIẾU BOM",IF({khop}{r}="","",IF({khop}{r}>=0.95,"Đạt","Không đạt")))'),
            col('Nguyên nhân lệch', 'text', 26, None, 'Hao hụt cao', 'Lý do lệch.', 'Ghi ngắn gọn.', 'Để trống khi lệch.'),
            col('Ghi chú', 'text', 20, None, '', 'Ghi chú thêm.', 'Tùy ý.', 'Không có.'),
        ]),
    '06_KETOAN_HOA_DON_BENH_VIEN.xlsx': dict(
        kind='std', sheet='Hóa đơn', title='BẢNG THEO DÕI HÓA ĐƠN BỆNH VIỆN', rows=30, meta=['Ngày lập', 'Người lập'],
        sign=['Người lập', 'Kế toán duyệt'],
        purpose='Thu thập số liệu hóa đơn bệnh viện và tiền đã thu, để kế toán nhập vào phần mềm.',
        who='Kế toán lập.', when='Mỗi kỳ thanh toán, khi có hóa đơn hoặc có tiền về.',
        common_errors=COMMON + ['Phần mềm chỉ có form nhập 3 trường (số hóa đơn, kỳ, tổng tiền): các cột còn lại chỉ để theo dõi.',
                                'Đã thu lớn hơn tổng tiền bị chặn.'],
        cols=[
            col('Số hóa đơn', 'text', 16, None, 'HD-0001', 'Số hóa đơn.', 'Theo hóa đơn.', 'Hai dòng cùng số: ô tô đỏ.', dup=True),
            col('Kỳ thanh toán', 'text', 16, None, 'T11/2026', 'Kỳ thanh toán.', 'Dạng T11/2026.', 'Bỏ trống.'),
            col('Ngày xuất', 'date', 12, None, datetime.date(2026, 12, 1), 'Ngày xuất hóa đơn.', 'Ngày/tháng/năm.', 'Gõ sai thứ tự.'),
            col('Tổng tiền (VNĐ)', 'money', 16, 'tong', 50000000, 'Tổng tiền hóa đơn.', 'Số thuần.', 'Gõ chữ.', total=True),
            col('Đã thu (VNĐ)', 'money', 16, 'thu', 20000000, 'Tiền đã thu.', 'Số thuần, không vượt tổng tiền.', 'Vượt tổng tiền.', total=True,
                valid=('OR({thu}{r}="",{thu}{r}<={tong}{r})', 'Đã thu không được lớn hơn tổng tiền hóa đơn.')),
            col('Ngày thu', 'date', 12, None, datetime.date(2026, 12, 10), 'Ngày tiền về.', 'Ngày/tháng/năm.', 'Bỏ trống khi đã có tiền.'),
            col('Mã giao dịch ngân hàng (UNC)', 'text', 20, None, 'UNC123', 'Mã giao dịch ngân hàng.', 'Theo sao kê.', 'Gõ thiếu số.'),
            col('Còn phải thu (VNĐ)', 'money', 16, 'con', 30000000, 'Tổng tiền trừ đã thu.', 'Tự tính.', 'Không có.', f='=IF({tong}{r}="","",{tong}{r}-N({thu}{r}))', total=True),
            col('Người lập', 'text', 14, None, 'Kế toán A', 'Người ghi dòng.', 'Gõ họ tên.', 'Để trống.'),
            col('Ghi chú', 'text', 22, None, '', 'Ghi chú.', 'Tùy ý.', 'Không có.'),
        ]),
    '07_KETOAN_CONG_NO_NHA_CUNG_CAP.xlsx': dict(
        kind='std', sheet='Công nợ', title='BẢNG THU THẬP CÔNG NỢ NHÀ CUNG CẤP', rows=40, meta=['Ngày lập', 'Người lập'],
        sign=['Người lập', 'Kế toán duyệt'],
        purpose='Thu thập số mua và số đã trả theo nhà cung cấp để đối chiếu công nợ.',
        who='Kế toán lập.', when='Khi tổng hợp công nợ đầu kỳ hoặc cuối tháng.',
        common_errors=COMMON + ['Phần mềm không có màn nhập file công nợ: công nợ tính từ PO và thanh toán. Mẫu này chỉ để thu thập và đối chiếu.',
                                'Số dư đầu kỳ có nhận được hay không chưa kiểm.'],
        cols=[
            col('Nhà cung cấp', 'text', 26, None, 'Công ty ABC', 'Tên nhà cung cấp.', 'Gõ tên đủ dấu.', 'Mỗi dòng một cách gõ.'),
            col('Điện thoại', 'phone', 14, None, '0912345678', 'Số điện thoại.', 'Gõ số bình thường, giữ số 0 đầu.', 'Mất số 0 đầu.'),
            col('Mã PO / số chứng từ', 'text', 18, None, 'PO-0001', 'Mã đơn mua hoặc chứng từ.', 'Theo chứng từ.', 'Hai dòng cùng mã: ô tô đỏ.', dup=True),
            col('Ngày mua', 'date', 12, 'mua', datetime.date(2026, 12, 1), 'Ngày mua.', 'Ngày/tháng/năm.', 'Gõ sai thứ tự.'),
            col('Giá trị mua (đ)', 'money', 16, 'gt', 10000000, 'Tổng giá trị mua.', 'Số thuần.', 'Gõ chữ.', total=True),
            col('Đã thanh toán (đ)', 'money', 16, 'tt', 4000000, 'Số đã trả.', 'Số thuần.', 'Bỏ trống khi đã trả.', total=True),
            col('Hạn thanh toán', 'date', 12, 'han', datetime.date(2026, 12, 31), 'Hạn phải trả.', 'Không trước ngày mua.', 'Hạn trước ngày mua.',
                valid=('OR({han}{r}="",{mua}{r}="",{han}{r}>={mua}{r})', 'Hạn thanh toán không được trước ngày mua.')),
            col('Mã giao dịch ngân hàng (UNC)', 'text', 20, None, 'UNC123', 'Mã giao dịch lần trả gần nhất.', 'Theo sao kê.', 'Gõ thiếu số.'),
            col('Còn nợ (đ)', 'money', 16, 'con', 6000000, 'Giá trị mua trừ đã trả.', 'Tự tính.', 'Không có.', f='=IF({gt}{r}="","",{gt}{r}-N({tt}{r}))', total=True),
            col('Quá hạn (ngày)', 'int', 12, None, 0, 'Số ngày quá hạn còn nợ.', 'Tự tính.', 'Không có.', f='=IF(OR({han}{r}="",{con}{r}="",{con}{r}<=0),"",MAX(0,TODAY()-{han}{r}))'),
            col('Người lập', 'text', 14, None, 'Kế toán A', 'Người ghi dòng.', 'Gõ họ tên.', 'Để trống.'),
            col('Ghi chú', 'text', 22, None, '', 'Ghi chú.', 'Tùy ý.', 'Không có.'),
        ]),
    '04_NHANSU_BAC_LUONG.xlsx': dict(
        kind='imp', title='Bậc lương theo chức danh', fill_entry=entry_salary_scale, print_sheet=print_salary_scale,
        purpose='Nhập bậc lương theo chức danh vào phần mềm (màn Lương, nút nhập bậc lương).',
        who='Nhân sự hoặc kế toán.', when='Khi chốt hoặc đổi bậc lương.',
        common_errors=['Tiêu đề hàng 1 của sheet "Nhập phần mềm" phải giữ nguyên, không đổi chữ, không chèn dòng phía trên.',
                       'Hai dòng cùng chức danh (không phân biệt hoa thường) bị từ chối.', 'Bảo hiểm gõ 10.5 chứ không gõ 10,5% hay 105.'] + COMMON,
        cols_guide=[('Chức danh', 'Tên chức danh.', 'Gõ tên, không trùng.', 'Trùng tên chức danh.'),
                    ('Thu nhập thỏa thuận', 'Lương thỏa thuận (đ).', 'Số thuần, không âm.', 'Gõ chữ hoặc dấu chấm.'),
                    ('Tổng các khoản PC, Hỗ trợ', 'Phụ cấp, hỗ trợ (đ).', 'Số thuần, 0 nếu không có.', 'Để trống thay vì 0.'),
                    ('Tỷ lệ bảo hiểm (%)', 'Tỷ lệ bảo hiểm.', 'Số 0–100, ví dụ 10.5.', 'Gõ 10,5% hoặc số trên 100.'),
                    ('Ví dụ', 'Bếp chính | 10000000 | 500000 | 10.5', 'Chỉ để minh họa, không nằm trong sheet nhập.', 'Không có.')]),
    '05_NHANSU_BANG_LUONG_THANG.xlsx': dict(
        kind='imp', title='Bảng lương tháng', fill_entry=entry_payroll, print_sheet=print_payroll,
        purpose='Nhập bảng lương tháng vào phần mềm (màn nhân sự, nút nhập Excel).',
        who='Nhân sự hoặc kế toán.', when='Sau khi chốt công tháng.',
        common_errors=['Giữ nguyên 2 dòng tiêu đề và cột A để trống; dữ liệu bắt đầu từ dòng 3.',
                       'Dòng không có Mã NV hoặc Họ và tên sẽ bị bỏ qua khi nhập.', 'Ô tiền gõ số thuần.'] + COMMON,
        cols_guide=[('TT', 'Số thứ tự.', 'Có sẵn, phải là số.', 'Xóa số thứ tự thì dòng bị bỏ qua.'),
                    ('Mã NV', 'Mã nhân viên.', 'Gõ đúng mã, hệ thống đổi sang chữ hoa.', 'Gõ sai mã.'),
                    ('Họ và tên', 'Họ tên.', 'Gõ đủ dấu.', 'Để trống.'),
                    ('Chức danh', 'Chức danh.', 'Gõ tên.', 'Gõ khác bậc lương.'),
                    ('Tổng thu nhập', 'Thu nhập thỏa thuận (đ).', 'Số thuần.', 'Gõ chữ.'),
                    ('Công tính lương', 'Số công tính lương.', 'Số, có thể có số thập phân.', 'Gõ chữ.'),
                    ('Ngày thường', 'Số giờ tăng ca ngày thường.', 'Số giờ.', 'Gõ số ngày công.'),
                    ('Tổng tiền thêm giờ', 'Tiền tăng ca (đ).', 'Số thuần.', 'Gõ chữ.'),
                    ('Tổng các khoản PC', 'Phụ cấp (đ).', 'Số thuần.', 'Gõ chữ.'),
                    ('TN thực lĩnh', 'Thu nhập thực lĩnh (đ).', 'Số thuần.', 'Gõ chữ.')]),
}


def build_all(outdir):
    outdir = Path(outdir)
    outdir.mkdir(parents=True, exist_ok=True)
    for name, f in FORMS.items():
        (build_standard if f['kind'] == 'std' else build_import_first)(outdir / name, f)
    return sorted(p.name for p in outdir.glob('*.xlsx'))


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / 'docs' / 'biểu-mẫu'
    print(len(build_all(target)), 'file ->', target.name.encode('ascii', 'replace').decode())
