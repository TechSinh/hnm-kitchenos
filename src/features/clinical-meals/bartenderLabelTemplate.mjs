<<<<<<< HEAD
=======
/**
 * @file bartenderLabelTemplate.mjs
 * @description Mẫu tem suất ăn chuẩn BarTender (75mm x 50mm) - bố cục gọn sát, không bị giãn khoảng trống lớn giữa thân và chân tem
 */

>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
export function formatViDateShort(dateVal) {
  if (!dateVal) return '---';
  const s = String(dateVal).trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function buildBartenderSingleCardHtml({
  dietCode = 'BT01-11',
  mealShort = 'Trưa',
  orderDateStr = '',
  patientName = '',
  dobStr = '---',
  department = '',
  roomBed = '',
  nutrition = '',
  isLast = false,
}) {
  const esc = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const pageBreakRule = isLast
    ? 'page-break-after: auto; break-after: auto;'
    : 'page-break-after: always; break-after: page;';

  return `
    <div class="bt-label" style="${pageBreakRule}">
      <div class="bt-top">
        <span class="bt-code">${esc(dietCode)}</span>
        <span class="bt-top-right">
          ${orderDateStr ? `<span class="bt-date">Ngày: ${esc(orderDateStr)}</span>` : ''}
          <span class="bt-session">${esc(mealShort)}</span>
        </span>
      </div>

      <div class="bt-patient-row">
        <div class="bt-patient-left">
          <span class="bt-lbl">Họ Tên:</span>
          <strong class="bt-name">${esc(String(patientName || '').toUpperCase())}</strong>
        </div>
        <div class="bt-dob-box">
          <div class="bt-dob-title">Ngày sinh:</div>
          <div class="bt-dob-val">${esc(dobStr || '---')}</div>
        </div>
      </div>

      <div class="bt-dept">${esc(department)}</div>
      ${roomBed ? `<div class="bt-bed">${esc(roomBed)}</div>` : ''}
      ${nutrition ? `<div class="bt-nutri">${esc(nutrition)}</div>` : ''}

      <div class="bt-footer">
        <div class="bt-hsd">HSD: KHÔNG QUÁ 2H TỪ LÚC NHẬN SUẤT ĂN</div>
        <div class="bt-mfg">Sản xuất bởi: Công ty CPTM Hoàng Nhật Minh</div>
        <div class="bt-hotline">HOTLINE: 0395.395.186</div>
      </div>
    </div>
  `;
}

export function buildBartenderLabelsDocumentHtml({
  title = 'In Tem Suất Ăn Chuẩn BarTender (75x50mm)',
  cardsHtml = '',
  paperWidthMm = 75,
  paperHeightMm = 50,
}) {
  const w = Number(paperWidthMm) || 75;
  const h = Number(paperHeightMm) || 50;

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${String(title).replace(/</g, '&lt;')}</title>
  <style>
    @page {
      size: ${w}mm ${h}mm;
      margin: 0mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    html, body {
      margin: 0;
      padding: 0;
      width: ${w}mm;
      background: #fff;
      color: #000;
      font-family: 'Times New Roman', Times, serif;
    }
    .bt-label {
      width: ${w}mm;
      height: ${h}mm;
      padding: 1.5mm 2.5mm 1.5mm 2.5mm;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .bt-top {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      border-bottom: 0.45mm solid #000;
      padding-bottom: 0.5mm;
      margin-bottom: 1mm;
    }
    .bt-code {
      font-size: 13pt;
      font-weight: 900;
      line-height: 1.0;
      letter-spacing: 0.2px;
    }
    .bt-top-right {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.05;
    }
    .bt-date {
      font-size: 6pt;
      font-weight: 600;
      margin-bottom: 0.2mm;
    }
    .bt-session {
      font-size: 10.5pt;
      font-weight: 800;
    }
    .bt-patient-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 1.5mm;
      margin-bottom: 0.8mm;
    }
    .bt-patient-left {
      flex: 1;
      min-width: 0;
      line-height: 1.05;
    }
    .bt-lbl {
      font-size: 6.5pt;
      font-weight: 600;
      margin-right: 0.5mm;
      vertical-align: top;
    }
    .bt-name {
      font-size: 12.2pt;
      font-weight: 900;
      line-height: 1.02;
      letter-spacing: 0.1px;
      word-break: break-word;
    }
    .bt-dob-box {
      text-align: right;
      flex-shrink: 0;
      line-height: 1.08;
    }
    .bt-dob-title {
      font-size: 6.5pt;
      font-weight: 700;
    }
    .bt-dob-val {
      font-size: 7.2pt;
      font-weight: 800;
    }
    .bt-dept {
      font-size: 8.5pt;
      font-weight: 800;
      line-height: 1.12;
      margin-bottom: 0.6mm;
    }
    .bt-bed {
      font-size: 7.8pt;
      font-weight: 800;
      line-height: 1.12;
      margin-bottom: 0.6mm;
      word-break: break-word;
    }
    .bt-nutri {
      font-size: 6.8pt;
      font-weight: 500;
      line-height: 1.12;
      margin-bottom: 1.2mm;
      word-break: break-word;
    }
    .bt-footer {
      line-height: 1.1;
    }
    .bt-hsd {
      font-size: 6.8pt;
      font-weight: 800;
      margin-bottom: 0.3mm;
    }
    .bt-mfg {
      font-size: 6.4pt;
      font-weight: 500;
      margin-bottom: 0.6mm;
    }
    .bt-hotline {
      font-size: 9.2pt;
      font-weight: 900;
      text-align: center;
      letter-spacing: 0.2px;
    }
  </style>
</head>
<body>${cardsHtml}</body>
</html>`;
<<<<<<< HEAD
}
=======
}
>>>>>>> 75fc12ffa2fdde03410fa88d189f1d8610b578e6
