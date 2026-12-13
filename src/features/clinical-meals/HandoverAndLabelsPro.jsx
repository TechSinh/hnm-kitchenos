import React, { useMemo, useState } from 'react';
import {
  Printer,
  ClipboardCheck,
  Clock,
  Thermometer,
  Building2,
  CheckCircle2,
  Layers,
  FileCheck2,
  Tags,
  BarChart3,
  Route,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from './hospitalDietCatalog.mjs';
import {
  formatViDateShort,
  buildBartenderSingleCardHtml,
  buildBartenderLabelsDocumentHtml,
} from './bartenderLabelTemplate.mjs';

const SLOT_FULL_LABELS = {
  SESSION_01: 'Sáng chính (06h)',
  SESSION_02: 'Phụ sáng (09h)',
  SESSION_03: 'Trưa chính (11h)',
  SESSION_04: 'Phụ chiều (15h)',
  SESSION_05: 'Chiều chính (17h)',
  SESSION_06: 'Tối / Sonde (21h)',
};

const SLOT_SHORT_LABELS = {
  SESSION_01: '06h Sáng',
  SESSION_02: '09h Phụ sáng',
  SESSION_03: '11h Trưa',
  SESSION_04: '15h Phụ chiều',
  SESSION_05: '17h Chiều',
  SESSION_06: '21h Tối',
};

const DEFAULT_TIME_WINDOWS = {
  SESSION_01: '5H45-6H00',
  SESSION_03: '10H45-11H',
  SESSION_05: '17H00-17H15',
};

const formatDateParts = (isoDate) => {
  if (!isoDate) return { day: '...', month: '...', year: '2026', full: '' };
  const parts = String(isoDate).split('-');
  if (parts.length === 3) {
    return {
      day: parts[2],
      month: parts[1],
      year: parts[0],
      full: `${parts[2]}/${parts[1]}/${parts[0]}`,
    };
  }
  return { day: '...', month: '...', year: '2026', full: String(isoDate) };
};

const resolveSlotLabel = (sessCode) => {
  if (SLOT_FULL_LABELS[sessCode]) return SLOT_FULL_LABELS[sessCode];
  const found = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
  return found?.label || sessCode || 'Sáng chính (06h)';
};

const resolveSlotShort = (sessCode) => {
  if (SLOT_SHORT_LABELS[sessCode]) return SLOT_SHORT_LABELS[sessCode];
  const found = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
  return found?.label || sessCode || 'Sáng';
};

export const extractFloorAndRoomCue = (roomBedStr) => {
  const raw = String(roomBedStr || '').trim();
  if (!raw) return { floorCue: '4E+4F', roomNum: 999999, bedNum: 999999 };

  const bbFloorMatch = raw.match(/\b(BB\s*[1-9][A-Z0-9]{0,2})\b/i);
  const floorCodeMatch = raw.match(/\b([1-9][A-Z0-9]{0,2})\b/i);
  const roomMatch = raw.match(/(?:buồng|phòng|p\.?|b\.?|\s-\s*)\s*([0-9]{1,4})/i);
  const bedMatch = raw.match(/(?:giường|cáng|g\.?|số)\s*([0-9]{1,4})/i);

  let floorCue = '4E+4F';
  if (bbFloorMatch) {
    floorCue = bbFloorMatch[1].toUpperCase().replace(/\s+/, ' ');
  } else if (floorCodeMatch) {
    floorCue = floorCodeMatch[1].toUpperCase();
  } else {
    const bracketMatch = raw.match(/\[([^\]]+)\]/);
    floorCue = bracketMatch ? bracketMatch[1].trim() : raw.slice(0, 20);
  }

  return {
    floorCue,
    roomNum: roomMatch ? parseInt(roomMatch[1], 10) : 999999,
    bedNum: bedMatch ? parseInt(bedMatch[1], 10) : 999999,
  };
};

const sortOrdersByRoute = (list = []) => {
  return [...list].sort((a, b) => {
    const ra = extractFloorAndRoomCue(a.room_bed || a.bed || '');
    const rb = extractFloorAndRoomCue(b.room_bed || b.bed || '');
    if (ra.floorCue !== rb.floorCue) return ra.floorCue.localeCompare(rb.floorCue, 'vi');
    if (ra.roomNum !== rb.roomNum) return ra.roomNum - rb.roomNum;
    if (ra.bedNum !== rb.bedNum) return ra.bedNum - rb.bedNum;
    return String(a.patient_name || '').localeCompare(String(b.patient_name || ''), 'vi');
  });
};

const renderSingleSlipPageHtml = (slip, dateParts, effectiveFloor, options = {}) => {
  const {
    actualTimeText = '........',
    tempText = '',
    deliveredName = '',
    receivedName = '',
    pageBreakStyle = '',
  } = options;

  const rowsHtml = slip.rows
    .map(
      (r) => `
        <tr>
          <td class="c">${r.stt}</td>
          <td class="c bold">${r.baseCode}</td>
          <td class="c">${r.mealCode}</td>
          <td class="c">${r.mealLabel}</td>
          <td class="c">${r.reportedQty}</td>
          <td class="c bold">${r.deliveredQty}</td>
          <td>${r.noteText || ''}</td>
        </tr>
      `
    )
    .join('');

  const cleanDept = String(slip.deptName || '').replace(/\s*\(CSNB\)/i, '');

  return `
    <div class="slip-page" style="${pageBreakStyle}">
      <div class="company-header">
        <div class="logo-box">HNM</div>
        <div class="company-info">
          <div class="company-name">CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH</div>
          <div class="company-addr">279 Lương Thế Vinh, Phường Đại Mỗ, Thành Phố Hà Nội.</div>
          <div class="company-hotline">Hotline: 0395.395.186</div>
        </div>
      </div>

      <div class="doc-title">GIẤY GIAO NHẬN SUẤT ĂN</div>
      <div class="doc-date">Ngày &nbsp;${dateParts.day}&nbsp; tháng &nbsp;${dateParts.month}&nbsp; năm &nbsp;${dateParts.year}</div>

      <div class="meta-line-1">
        <div><span class="lbl">Khoa phòng:</span> &nbsp;&nbsp; <span class="val">${cleanDept}</span></div>
        <div><span class="lbl">SĐT:</span> <span class="val">0869.573.088</span></div>
      </div>
      <div class="meta-line-2">
        <span class="lbl">SĐT KHOA DINH DƯỠNG:</span> <span class="val">0869.730.188</span>
      </div>

      <div class="service-lines">
        <div><span class="lbl">Nội dung:</span> Phục vụ suất ăn cho Bệnh lý</div>
        <div><span class="lbl">Địa điểm phục vụ :</span> Bệnh viện Bạch Mai cơ sở Ninh Bình</div>
        <div><span class="lbl">Tầng:</span> ${effectiveFloor}</div>
      </div>

      <table class="slip-table">
        <thead>
          <tr>
            <th style="width:7%;">STT</th>
            <th style="width:13%;">Mã ký hiệu</th>
            <th style="width:18%;">Mã theo bữa<br/>(BS chỉ định)</th>
            <th style="width:12%;">Bữa</th>
            <th style="width:15%;">Số lượng Báo<br/>suất ăn</th>
            <th style="width:15%;">Số lượng Giao<br/>suất ăn</th>
            <th style="width:17%;">Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <table class="total-row-table">
        <tbody>
          <tr>
            <td style="width:7%;"></td>
            <td style="width:13%;"></td>
            <td style="width:18%;"></td>
            <td style="width:12%; text-align:right; padding-right:10px; font-weight:700;">Tổng suất:</td>
            <td style="width:15%; text-align:center; font-weight:700;">${slip.totalReported}</td>
            <td style="width:15%; text-align:center; font-weight:700;">${slip.totalDelivered}</td>
            <td style="width:17%;"></td>
          </tr>
        </tbody>
      </table>

      <div class="time-notes">
        <div>Thời gian giao nhận suất ăn SÁNG: ${DEFAULT_TIME_WINDOWS.SESSION_01}</div>
        <div>Thời gian giao nhận suất ăn TRƯA: ${DEFAULT_TIME_WINDOWS.SESSION_03}</div>
        <div>Thời gian giao nhận suất ăn CHIỀU: ${DEFAULT_TIME_WINDOWS.SESSION_05}</div>
        <div>Thời gian thực tế giao nhận suất ăn: ${actualTimeText}</div>
        <div>Nhiệt độ : ${tempText}</div>
      </div>

      <div class="sign-grid">
        <div class="sign-col">
          <div class="sign-title">Người giao suất ăn</div>
          <div class="sign-sub">(nhân viên CT cung cấp suất ăn)</div>
          <div class="sign-sub">(Ký ghi rõ họ tên)</div>
          <div class="sign-name">${deliveredName}</div>
        </div>
        <div class="sign-col">
          <div class="sign-title">Người nhận suất ăn</div>
          <div class="sign-sub">(Viên/TT/khoa/Phòng)</div>
          <div class="sign-sub">(Ký ghi rõ họ tên)</div>
          <div class="sign-name">${receivedName}</div>
        </div>
      </div>

      <div class="confirm-footer">Xác nhận của Khoa Dinh dưỡng LS</div>
    </div>
  `;
};

const wrapSlipDocumentHtml = (titleText, bodyContentHtml) => `
  <html>
    <head>
      <title>${titleText}</title>
      <style>
        @page { size: A4 portrait; margin: 14mm 18mm; }
        * { box-sizing: border-box; }
        body {
          font-family: 'Times New Roman', Times, serif;
          color: #000;
          margin: 0;
          font-size: 13px;
          line-height: 1.35;
        }
        .slip-page {
          width: 100%;
        }
        .company-header {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-bottom: 6px;
        }
        .logo-box {
          border: 2px solid #000;
          padding: 2px 6px;
          font-weight: 900;
          font-size: 15px;
          letter-spacing: -0.5px;
          margin-top: 2px;
        }
        .company-info {
          font-size: 11px;
          line-height: 1.3;
        }
        .company-name {
          font-weight: 700;
          text-transform: uppercase;
        }
        .company-addr {
          font-style: italic;
        }
        .company-hotline {
          font-weight: 700;
        }
        .doc-title {
          text-align: center;
          font-size: 18px;
          font-weight: 700;
          letter-spacing: 0.3px;
          margin: 6px 0 3px;
        }
        .doc-date {
          text-align: center;
          font-weight: 700;
          font-size: 12.5px;
          margin-bottom: 10px;
        }
        .meta-line-1 {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          font-size: 12.5px;
          margin-bottom: 4px;
        }
        .meta-line-2 {
          text-align: right;
          font-size: 12px;
          margin-bottom: 6px;
        }
        .lbl {
          font-weight: 700;
        }
        .val {
          font-weight: 600;
        }
        .service-lines {
          font-size: 12.5px;
          line-height: 1.45;
          margin-bottom: 8px;
        }
        .slip-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12.5px;
        }
        .slip-table th {
          background-color: #d9d9d9;
          border: 1px solid #111;
          padding: 5px 6px;
          text-align: center;
          font-weight: 700;
        }
        .slip-table td {
          border: 1px solid #111;
          padding: 5px 6px;
          vertical-align: middle;
        }
        .slip-table td.c {
          text-align: center;
        }
        .slip-table td.bold {
          font-weight: 700;
        }
        .total-row-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          margin-top: 6px;
          margin-bottom: 12px;
        }
        .total-row-table td {
          padding: 4px 6px;
          vertical-align: middle;
        }
        .time-notes {
          font-size: 12px;
          line-height: 1.48;
          margin-bottom: 14px;
        }
        .sign-grid {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          font-size: 12.5px;
          margin-top: 10px;
        }
        .sign-col {
          width: 42%;
          text-align: center;
        }
        .sign-title {
          font-weight: 700;
        }
        .sign-sub {
          font-style: italic;
          font-size: 11.5px;
        }
        .sign-name {
          margin-top: 38px;
          font-weight: 700;
        }
        .confirm-footer {
          text-align: center;
          margin-top: 34px;
          font-weight: 700;
          font-size: 13px;
        }
      </style>
    </head>
    <body>${bodyContentHtml}</body>
  </html>
`;

export default function HandoverAndLabelsPro({
  orders = [],
  adjustments = [],
  orderDate = '',
  selectedDept = 'ALL',
  selectedSession = 'ALL',
  onHandoverSaved,
}) {
  const validOrders = useMemo(() => {
    const filtered = (Array.isArray(orders) ? orders : []).filter((o) => {
      if (['Cancelled', 'CANCELLED'].includes(o.status)) return false;
      if (Number(o.quantity || 0) <= 0) return false;
      if (orderDate && o.order_date && o.order_date !== orderDate) return false;
      if (selectedDept && selectedDept !== 'ALL' && (o.department || o.dept) !== selectedDept) {
        return false;
      }
      if (selectedSession && selectedSession !== 'ALL' && o.meal_session !== selectedSession) {
        return false;
      }
      return true;
    });
    return sortOrdersByRoute(filtered);
  }, [orders, orderDate, selectedDept, selectedSession]);

  const suggestedFloor = useMemo(() => {
    const firstRoom = validOrders[0]?.room_bed || validOrders[0]?.bed || '';
    if (!firstRoom) return '4E+4F';
    return extractFloorAndRoomCue(firstRoom).floorCue || '4E+4F';
  }, [validOrders]);

  const [floorOverride, setFloorOverride] = useState(null);
  const floorLabel = floorOverride !== null ? floorOverride : suggestedFloor;

  const [actualHandoverTime, setActualHandoverTime] = useState('');
  const [deliveryTemp, setDeliveryTemp] = useState('');
  const [deliveredBy, setDeliveredBy] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [savingSlip, setSavingSlip] = useState(false);

  // 1. Phiếu giao nhận tách theo từng Khoa & Khung giờ
  const slipsByDept = useMemo(() => {
    const slipMap = {};

    validOrders.forEach((o) => {
      const dept = o.department || o.dept || 'Khoa lâm sàng';
      const sessCode = o.meal_session || 'SESSION_01';
      const slotLabel = resolveSlotLabel(sessCode);
      const slotShort = resolveSlotShort(sessCode);
      const slipKey = `${dept}__${sessCode}`;

      if (!slipMap[slipKey]) {
        slipMap[slipKey] = {
          deptName: `${dept} — ${slotShort}`,
          rawDeptName: dept,
          sessionCode: sessCode,
          rowsMap: {},
          totalReported: 0,
          totalDelivered: 0,
          orderIds: [],
          firstRoomBed: o.room_bed || o.bed || '',
        };
      }

      const rawCode = String(o.hospital_diet_code || o.diet_code || 'BT01').trim().toUpperCase();
      const parsed = parseHospitalDietCode(rawCode);
      const baseCode = parsed.baseCode || rawCode.slice(0, 4) || 'BT01';
      const mealCode = rawCode.includes('-') ? rawCode : `${baseCode}-06`;
      const qty = Number(o.quantity) || 1;
      const key = `${baseCode}__${mealCode}__${sessCode}`;

      if (!slipMap[slipKey].rowsMap[key]) {
        slipMap[slipKey].rowsMap[key] = {
          baseCode,
          mealCode,
          mealLabel: slotShort,
          slotFullLabel: slotLabel,
          reportedQty: 0,
          deliveredQty: 0,
          notes: [],
        };
      }

      slipMap[slipKey].rowsMap[key].reportedQty += qty;
      slipMap[slipKey].rowsMap[key].deliveredQty += qty;
      slipMap[slipKey].totalReported += qty;
      slipMap[slipKey].totalDelivered += qty;
      if (o.id) slipMap[slipKey].orderIds.push(o.id);
    });

    const dayAdjustments = (Array.isArray(adjustments) ? adjustments : []).filter((a) => {
      if (orderDate && a.adjustment_date && a.adjustment_date !== orderDate) return false;
      if (
        selectedDept &&
        selectedDept !== 'ALL' &&
        a.department_name &&
        a.department_name !== selectedDept
      ) {
        return false;
      }
      return true;
    });

    dayAdjustments.forEach((adj) => {
      const dept = adj.department_name || 'Khoa lâm sàng';
      const matchedSlip = Object.values(slipMap).find((s) => s.rawDeptName === dept);
      if (!matchedSlip) return;
      const q = Number(adj.quantity) || 0;
      const alreadyApplied =
        String(adj.reason || '').includes('[ĐÃ TRỪ Y LỆNH]') ||
        String(adj.reason || '').includes('[ĐÃ ĐỒNG BỘ Y LỆNH]') ||
        q < 0;

      const matchCode = /\[([A-Z0-9-]+)\]/.exec(adj.meal_type || '');
      const adjCode = matchCode ? matchCode[1] : '';
      const targetRow = Object.values(matchedSlip.rowsMap).find(
        (r) => r.mealCode === adjCode || r.baseCode === adjCode.replace(/-.*/, '')
      );

      if (q < 0 && targetRow) {
        targetRow.reportedQty += Math.abs(q);
        matchedSlip.totalReported += Math.abs(q);
        targetRow.notes.push(`Hủy ${Math.abs(q)} suất`);
      } else if (!alreadyApplied && q > 0 && targetRow) {
        targetRow.deliveredQty += q;
        matchedSlip.totalDelivered += q;
        targetRow.notes.push(`Bổ sung +${q}`);
      }
    });

    return Object.values(slipMap).map((d) => ({
      deptName: d.deptName,
      rawDeptName: d.rawDeptName,
      sessionCode: d.sessionCode,
      floorSuggestion: extractFloorAndRoomCue(d.firstRoomBed).floorCue || '4E+4F',
      rows: Object.values(d.rowsMap).map((r, i) => ({
        stt: i + 1,
        ...r,
        noteText: Array.from(new Set(r.notes)).join('; '),
      })),
      totalReported: d.totalReported,
      totalDelivered: d.totalDelivered,
      orderIds: d.orderIds,
    }));
  }, [validOrders, adjustments, orderDate, selectedDept]);

  const activeSlip = slipsByDept[0] || {
    deptName: selectedDept !== 'ALL' ? selectedDept : 'Chưa có dữ liệu khoa',
    rawDeptName: selectedDept !== 'ALL' ? selectedDept : 'Khoa lâm sàng',
    sessionCode: selectedSession || 'ALL',
    floorSuggestion: '4E+4F',
    rows: [],
    totalReported: 0,
    totalDelivered: 0,
    orderIds: [],
  };

  // 2. Bảng đối soát tổng hợp theo Khoa & Khung giờ
  const reconciliationRows = useMemo(() => {
    const groupMap = {};

    validOrders.forEach((o) => {
      const dept = o.department || o.dept || 'Khoa lâm sàng';
      const sess = o.meal_session || 'SESSION_01';
      const key = `${dept}__${sess}`;
      if (!groupMap[key]) {
        groupMap[key] = {
          deptName: dept,
          sessionCode: sess,
          slotLabel: resolveSlotLabel(sess),
          actualKitchenQty: 0,
          netAdjustmentQty: 0,
          reportedQty: 0,
        };
      }
      const q = Number(o.quantity) || 0;
      groupMap[key].actualKitchenQty += q;
      groupMap[key].reportedQty += q;
    });

    (adjustments || []).forEach((a) => {
      if (orderDate && a.adjustment_date && a.adjustment_date !== orderDate) return;
      if (
        selectedDept &&
        selectedDept !== 'ALL' &&
        a.department_name &&
        a.department_name !== selectedDept
      ) {
        return;
      }
      const dept = a.department_name || 'Khoa lâm sàng';
      const matchedKey = Object.keys(groupMap).find((k) => k.startsWith(`${dept}__`));
      if (!matchedKey) return;
      const q = Number(a.quantity) || 0;
      groupMap[matchedKey].netAdjustmentQty += q;
      if (q < 0) {
        groupMap[matchedKey].reportedQty += Math.abs(q);
      }
    });

    return Object.values(groupMap);
  }, [validOrders, adjustments, orderDate, selectedDept]);

  // 3. In Giấy Giao nhận A4 (1 khoa hoặc tất cả khoa)
  const handlePrintSlips = (printAll = false) => {
    const targetSlips = printAll ? slipsByDept : [activeSlip];
    if (!targetSlips.length || !targetSlips[0]?.rows?.length) {
      toast.warning('Chưa có dữ liệu suất ăn để in Giấy Giao nhận.');
      return;
    }

    const dateParts = formatDateParts(orderDate);
    const pagesHtml = targetSlips
      .map((slip, pageIdx) => {
        const pageBreakStyle =
          pageIdx < targetSlips.length - 1 ? 'page-break-after: always;' : '';
        const effectiveFloor =
          floorOverride !== null ? floorOverride : slip.floorSuggestion || '4E+4F';
        return renderSingleSlipPageHtml(slip, dateParts, effectiveFloor, {
          actualTimeText: actualHandoverTime || '........',
          tempText: deliveryTemp || '',
          deliveredName: deliveredBy,
          receivedName: receivedBy,
          pageBreakStyle,
        });
      })
      .join('');

    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Trình duyệt đang chặn cửa sổ Pop-up. Hãy cho phép mở cửa sổ in.');
      return;
    }
    win.document.write(wrapSlipDocumentHtml(`Giấy Giao Nhận Suất Ăn - ${dateParts.full}`, pagesHtml));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  // 4. In hàng loạt tem dán khay 75x50mm theo lộ trình (Tầng -> Buồng -> Giường)
  const handleBatchPrintLabels = () => {
    const individualOrders = validOrders.filter((o) => {
      const name = String(o.patient_name || '').trim();
      const pid = String(o.patient_pid || '').trim();
      return name && !name.includes('[Tổng hợp HIS]') && !pid.startsWith('TH-');
    });

    if (!individualOrders.length) {
      toast.warning(
        'Không có dòng bệnh nhân chi tiết trong bộ lọc hiện tại để in tem hàng loạt.'
      );
      return;
    }

    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Trình duyệt đang chặn cửa sổ in tem hàng loạt.');
      return;
    }

    const dateStr = orderDate ? formatViDateShort(orderDate) : formatDateParts(orderDate).full;
    const labelsHtml = individualOrders
      .map((meal, idx) => {
        const mealShort = resolveSlotShort(meal.meal_session);
        const dietMeta = parseHospitalDietCode(meal.hospital_diet_code || meal.diet_code || 'BT01');
        const nutritionInfo = meal.notes || dietMeta.nutrition || '';
        const dobDisplay = meal.date_of_birth ? formatViDateShort(meal.date_of_birth) : '---';
        return buildBartenderSingleCardHtml({
          dietCode: meal.hospital_diet_code || dietMeta.fullCode,
          mealShort,
          orderDateStr: dateStr,
          patientName: meal.patient_name,
          dobStr: dobDisplay,
          department: meal.department || meal.dept || '',
          roomBed: meal.room_bed || meal.bed || '',
          nutrition: nutritionInfo,
          isLast: idx === individualOrders.length - 1,
        });
      })
      .join('');

    win.document.write(
      buildBartenderLabelsDocumentHtml({
        title: `In Hàng Loạt Tem Suất Ăn (${individualOrders.length} tem)`,
        cardsHtml: labelsHtml,
      })
    );
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  // 5. Chốt & lưu biên bản bàn giao (dùng rawDeptName chuẩn để khớp DeliveryHandoverInfoModal)
  const handleConfirmAndSaveHandover = async () => {
    if (!activeSlip.rows.length) return;
    setSavingSlip(true);
    try {
      const nowTime =
        actualHandoverTime ||
        new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
      const canonicalDept = activeSlip.rawDeptName || activeSlip.deptName;
      const canonicalSession = activeSlip.sessionCode || selectedSession || 'ALL';

      const { error: slipErr } = await supabase.from('hnm_handover_slips').upsert(
        [
          {
            handover_date: orderDate || new Date().toISOString().split('T')[0],
            department_name: canonicalDept,
            meal_session: canonicalSession,
            floor_label: floorLabel || '4E+4F',
            total_reported: activeSlip.totalReported,
            total_delivered: activeSlip.totalDelivered,
            actual_time: nowTime,
            delivery_temp: deliveryTemp || '65°C',
            delivered_by: deliveredBy || null,
            received_by: receivedBy || null,
            status: 'COMPLETED',
          },
        ],
        { onConflict: 'handover_date,department_name,meal_session' }
      );
      if (slipErr) throw slipErr;

      if (activeSlip.orderIds.length > 0) {
        const { error: orderStatusErr } = await supabase
          .from('hnm_therapeutic_orders')
          .update({ status: 'Delivered' })
          .in('id', activeSlip.orderIds);
        if (orderStatusErr) {
          toast.warning(
            `Biên bản đã lưu nhưng chưa cập nhật được trạng thái "Đã giao" của y lệnh: ${orderStatusErr.message}`
          );
        }
      }

      toast.success(
        `Đã chốt biên bản giao nhận ${canonicalDept} (${activeSlip.totalDelivered} suất lúc ${nowTime})!`
      );
      if (typeof onHandoverSaved === 'function') onHandoverSaved();
    } catch (err) {
      toast.error('Lỗi lưu biên bản bàn giao: ' + err.message);
    } finally {
      setSavingSlip(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Khối 1: Giấy Giao nhận Suất ăn + In hàng loạt tem 75x50mm */}
      <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-3.5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-bold text-sky-800">
              <ClipboardCheck className="w-3.5 h-3.5 text-sky-600" /> Bàn giao A4 · In tem hàng loạt · Đối soát HNM
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              Giấy Giao nhận Suất ăn — {activeSlip.deptName}
            </h3>
            <p className="text-xs text-slate-500">
              Ngày {formatDateParts(orderDate).full} · Số khoa/khung:{' '}
              <strong>{slipsByDept.length}</strong> · Báo:{' '}
              <strong>{activeSlip.totalReported}</strong> suất · Giao:{' '}
              <strong className="text-emerald-700">{activeSlip.totalDelivered}</strong> suất
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleBatchPrintLabels}
              className="max-md:min-h-11 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <Tags className="w-4 h-4" /> In hàng loạt tem ({validOrders.length})
            </button>

            <button
              type="button"
              onClick={() => handlePrintSlips(false)}
              className="max-md:min-h-11 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <Printer className="w-4 h-4" /> In khoa này
            </button>

            {slipsByDept.length > 1 && (
              <button
                type="button"
                onClick={() => handlePrintSlips(true)}
                className="max-md:min-h-11 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
              >
                <Layers className="w-4 h-4" /> In tất cả {slipsByDept.length} phiếu
              </button>
            )}

            <button
              type="button"
              onClick={handleConfirmAndSaveHandover}
              disabled={savingSlip || !activeSlip.rows.length}
              className="max-md:min-h-11 min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <FileCheck2 className="w-4 h-4" />{' '}
              {savingSlip ? 'Đang chốt...' : 'Chốt & Lưu bàn giao'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <span className="font-bold text-slate-600 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-sky-600" /> Tầng / Buồng (Tự gợi ý)
            </span>
            <input
              type="text"
              value={floorLabel}
              onChange={(e) => setFloorOverride(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800"
            />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <span className="font-bold text-slate-600 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-amber-600" /> Giờ giao thực tế
            </span>
            <input
              type="text"
              value={actualHandoverTime}
              onChange={(e) => setActualHandoverTime(e.target.value)}
              placeholder="Để trống nếu ghi tay"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono font-bold text-slate-800"
            />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <span className="font-bold text-slate-600 flex items-center gap-1">
              <Thermometer className="w-3.5 h-3.5 text-rose-600" /> Nhiệt độ giao
            </span>
            <input
              type="text"
              value={deliveryTemp}
              onChange={(e) => setDeliveryTemp(e.target.value)}
              placeholder="VD: 65°C hoặc để trống"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800"
            />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <span className="font-bold text-slate-600">Người giao (CT HNM)</span>
            <input
              type="text"
              value={deliveredBy}
              onChange={(e) => setDeliveredBy(e.target.value)}
              placeholder="Họ tên nhân viên giao"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800"
            />
          </label>

          <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
            <span className="font-bold text-slate-600">Người nhận (Khoa LS)</span>
            <input
              type="text"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              placeholder="Họ tên điều dưỡng nhận"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold text-slate-800"
            />
          </label>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="p-2.5 text-center w-12">STT</th>
                <th className="p-2.5">Mã ký hiệu</th>
                <th className="p-2.5">Mã theo bữa (BS chỉ định)</th>
                <th className="p-2.5 text-center">Bữa / Khung</th>
                <th className="p-2.5 text-center">SL Báo</th>
                <th className="p-2.5 text-center">SL Giao</th>
                <th className="p-2.5">Ghi chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeSlip.rows.map((row) => (
                <tr
                  key={`${row.baseCode}-${row.mealCode}-${row.mealLabel}`}
                  className="hover:bg-slate-50"
                >
                  <td className="p-2.5 text-center font-bold text-slate-400">{row.stt}</td>
                  <td className="p-2.5 font-mono font-black text-slate-900">{row.baseCode}</td>
                  <td className="p-2.5 font-mono font-semibold text-sky-800">{row.mealCode}</td>
                  <td className="p-2.5 text-center font-bold text-slate-700">
                    {row.slotFullLabel}
                  </td>
                  <td className="p-2.5 text-center font-bold text-slate-600">
                    {row.reportedQty}
                  </td>
                  <td className="p-2.5 text-center font-black text-emerald-700">
                    {row.deliveredQty}
                  </td>
                  <td className="p-2.5 text-xs text-slate-600">{row.noteText}</td>
                </tr>
              ))}
              {activeSlip.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-400">
                    Chưa có dữ liệu suất ăn phù hợp bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
            {activeSlip.rows.length > 0 && (
              <tfoot className="bg-slate-50 font-black text-slate-900 border-t-2 border-slate-300">
                <tr>
                  <td colSpan={4} className="p-2.5 text-right uppercase">
                    Tổng suất:
                  </td>
                  <td className="p-2.5 text-center">{activeSlip.totalReported}</td>
                  <td className="p-2.5 text-center text-emerald-700">
                    {activeSlip.totalDelivered}
                  </td>
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Route className="w-3.5 h-3.5 text-sky-600" /> Tự sắp xếp theo Tầng → Buồng → Giường &amp; phân định rõ 6 khung giờ
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" /> Sẵn sàng bàn giao &amp; in tem hàng loạt
          </span>
        </div>
      </section>

      {/* Khối 2: Bảng đối soát tổng hợp theo Khoa / Khung giờ */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" /> Bảng đối soát tổng hợp theo Khoa &amp; Khung giờ
            </h3>
            <p className="text-xs text-slate-500">
              Đối chiếu Báo ban đầu · Biến động ròng · Thực nấu / Thực giao ngày{' '}
              {formatDateParts(orderDate).full}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-600">
              <tr>
                <th className="p-2.5">Khoa phòng</th>
                <th className="p-2.5">Khung giờ</th>
                <th className="p-2.5 text-center">SL Báo</th>
                <th className="p-2.5 text-center">Biến động</th>
                <th className="p-2.5 text-center">Thực nấu / Giao</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reconciliationRows.map((item) => (
                <tr key={`${item.deptName}-${item.sessionCode}`} className="hover:bg-slate-50">
                  <td className="p-2.5 font-bold text-slate-800">{item.deptName}</td>
                  <td className="p-2.5 font-semibold text-sky-800">{item.slotLabel}</td>
                  <td className="p-2.5 text-center font-bold text-slate-600">
                    {item.reportedQty}
                  </td>
                  <td className="p-2.5 text-center font-mono font-bold">
                    <span
                      className={
                        item.netAdjustmentQty < 0
                          ? 'text-rose-600'
                          : item.netAdjustmentQty > 0
                            ? 'text-emerald-700'
                            : 'text-slate-400'
                      }
                    >
                      {item.netAdjustmentQty > 0
                        ? `+${item.netAdjustmentQty}`
                        : item.netAdjustmentQty}
                    </span>
                  </td>
                  <td className="p-2.5 text-center font-black text-blue-700">
                    {item.actualKitchenQty}
                  </td>
                </tr>
              ))}
              {reconciliationRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-5 text-center text-slate-400">
                    Chưa có dữ liệu đối soát cho bộ lọc hiện tại.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export function printHandoverSlipWindow({
  orders = [],
  adjustments = [],
  orderDate = '',
  selectedDept = 'ALL',
  selectedSession = 'ALL',
  floorLabel = null,
  allDepartments = false,
}) {
  const filtered = (Array.isArray(orders) ? orders : []).filter((o) => {
    if (['Cancelled', 'CANCELLED'].includes(o.status)) return false;
    if (Number(o.quantity || 0) <= 0) return false;
    if (orderDate && o.order_date && o.order_date !== orderDate) return false;
    if (selectedDept && selectedDept !== 'ALL' && (o.department || o.dept) !== selectedDept) {
      return false;
    }
    if (selectedSession && selectedSession !== 'ALL' && o.meal_session !== selectedSession) {
      return false;
    }
    return true;
  });

  if (!filtered.length) {
    toast.warning('Chưa có dữ liệu suất ăn để in Giấy Giao nhận.');
    return;
  }

  const deptMap = {};
  filtered.forEach((o) => {
    const dept = o.department || o.dept || 'Khoa lâm sàng';
    if (!deptMap[dept]) {
      deptMap[dept] = {
        deptName: dept,
        rowsMap: {},
        totalReported: 0,
        totalDelivered: 0,
        firstRoomBed: o.room_bed || o.bed || '',
      };
    }
    const sessCode = o.meal_session || 'SESSION_01';
    const slotLabel = resolveSlotLabel(sessCode);
    const slotShort = resolveSlotShort(sessCode);
    const rawCode = String(o.hospital_diet_code || o.diet_code || 'BT01').trim().toUpperCase();
    const parsed = parseHospitalDietCode(rawCode);
    const baseCode = parsed.baseCode || rawCode.slice(0, 4) || 'BT01';
    const mealCode = rawCode.includes('-') ? rawCode : `${baseCode}-06`;
    const qty = Number(o.quantity) || 1;
    const key = `${baseCode}__${mealCode}__${sessCode}`;
    if (!deptMap[dept].rowsMap[key]) {
      deptMap[dept].rowsMap[key] = {
        baseCode,
        mealCode,
        mealLabel: slotShort,
        slotFullLabel: slotLabel,
        reportedQty: 0,
        deliveredQty: 0,
        notes: [],
      };
    }
    deptMap[dept].rowsMap[key].reportedQty += qty;
    deptMap[dept].rowsMap[key].deliveredQty += qty;
    deptMap[dept].totalReported += qty;
    deptMap[dept].totalDelivered += qty;
  });

  (Array.isArray(adjustments) ? adjustments : []).forEach((adj) => {
    if (orderDate && adj.adjustment_date && adj.adjustment_date !== orderDate) return;
    if (
      selectedDept &&
      selectedDept !== 'ALL' &&
      adj.department_name &&
      adj.department_name !== selectedDept
    ) {
      return;
    }
    const dept = adj.department_name || 'Khoa lâm sàng';
    if (!deptMap[dept]) return;
    const q = Number(adj.quantity) || 0;
    const matchCode = /\[([A-Z0-9-]+)\]/.exec(adj.meal_type || '');
    const adjCode = matchCode ? matchCode[1] : '';
    const targetRow = Object.values(deptMap[dept].rowsMap).find(
      (r) => r.mealCode === adjCode || r.baseCode === adjCode.replace(/-.*/, '')
    );
    if (q < 0 && targetRow) {
      targetRow.reportedQty += Math.abs(q);
      deptMap[dept].totalReported += Math.abs(q);
      targetRow.notes.push(`Hủy ${Math.abs(q)} suất`);
    } else if (q > 0 && targetRow) {
      targetRow.deliveredQty += q;
      deptMap[dept].totalDelivered += q;
      targetRow.notes.push(`Bổ sung +${q}`);
    }
  });

  const slips = Object.values(deptMap).map((d) => ({
    deptName: d.deptName,
    floorSuggestion: extractFloorAndRoomCue(d.firstRoomBed).floorCue || '4E+4F',
    rows: Object.values(d.rowsMap).map((r, i) => ({
      stt: i + 1,
      ...r,
      noteText: Array.from(new Set(r.notes)).join('; '),
    })),
    totalReported: d.totalReported,
    totalDelivered: d.totalDelivered,
  }));

  const targetSlips = allDepartments ? slips : [slips[0]];
  const dateParts = formatDateParts(orderDate);

  const pagesHtml = targetSlips
    .map((slip, pageIdx) => {
      const pageBreakStyle =
        pageIdx < targetSlips.length - 1 ? 'page-break-after: always;' : '';
      const effectiveFloor = floorLabel || slip.floorSuggestion || '4E+4F';
      return renderSingleSlipPageHtml(slip, dateParts, effectiveFloor, {
        pageBreakStyle,
      });
    })
    .join('');

  const win = window.open('', '_blank');
  if (!win) {
    toast.error('Trình duyệt đang chặn cửa sổ mở mới (Pop-up). Hãy cho phép mở cửa sổ in.');
    return;
  }
  win.document.write(wrapSlipDocumentHtml(`Giấy Giao Nhận Suất Ăn - ${dateParts.full}`, pagesHtml));
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 300);
}