import React, { useMemo, useState } from 'react';
import {
  Printer, ClipboardCheck, Clock, Thermometer, Building2,
  CheckCircle2, Layers, Save, FileCheck2
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { CLINICAL_MEAL_SESSIONS, parseHospitalDietCode } from './hospitalDietCatalog.mjs';

const DEFAULT_TIME_WINDOWS = {
  SESSION_01: '5H45-6H00',
  SESSION_03: '10H45-11H00',
  SESSION_05: '17H00-17H15',
};

const formatDateParts = (isoDate) => {
  if (!isoDate) return { day: '...', month: '...', year: '2026', full: '' };
  const parts = String(isoDate).split('-');
  if (parts.length === 3) {
    return { day: parts[2], month: parts[1], year: parts[0], full: `${parts[2]}/${parts[1]}/${parts[0]}` };
  }
  return { day: '...', month: '...', year: '2026', full: String(isoDate) };
};

const resolveMealShort = (sessCode) => {
  const sessObj = CLINICAL_MEAL_SESSIONS.find((s) => s.sessionCode === sessCode);
  const lbl = (sessObj?.label || '').toLowerCase();
  if (lbl.includes('sáng') || sessCode === 'SESSION_01' || sessCode === 'SESSION_02') return 'Sáng';
  if (lbl.includes('trưa') || sessCode === 'SESSION_03' || sessCode === 'SESSION_04') return 'Trưa';
  if (lbl.includes('chiều') || lbl.includes('tối') || sessCode === 'SESSION_05' || sessCode === 'SESSION_06') return 'Chiều';
  return sessObj?.label || 'Sáng';
};

export default function KitchenHandoverSlip({
  orders = [],
  adjustments = [],
  orderDate = '',
  selectedDept = 'ALL',
  selectedSession = 'ALL',
  onHandoverSaved,
}) {
  const [floorLabel, setFloorLabel] = useState('4E+4F');
  const [actualHandoverTime, setActualHandoverTime] = useState('');
  const [deliveryTemp, setDeliveryTemp] = useState('');
  const [deliveredBy, setDeliveredBy] = useState('');
  const [receivedBy, setReceivedBy] = useState('');
  const [savingSlip, setSavingSlip] = useState(false);

  // Gom nhóm phiếu giao nhận theo từng Khoa lâm sàng
  const slipsByDept = useMemo(() => {
    const validOrders = (Array.isArray(orders) ? orders : []).filter((o) => {
      if (['Cancelled', 'CANCELLED'].includes(o.status)) return false;
      if (Number(o.quantity || 0) <= 0) return false;
      if (orderDate && o.order_date && o.order_date !== orderDate) return false;
      if (selectedDept && selectedDept !== 'ALL' && (o.department || o.dept) !== selectedDept) return false;
      if (selectedSession && selectedSession !== 'ALL' && o.meal_session !== selectedSession) return false;
      return true;
    });

    const deptMap = {};

    validOrders.forEach((o) => {
      const dept = o.department || o.dept || 'Khoa lâm sàng';
      if (!deptMap[dept]) {
        deptMap[dept] = {
          deptName: dept,
          rowsMap: {},
          totalReported: 0,
          totalDelivered: 0,
          orderIds: [],
        };
      }

      const sessCode = o.meal_session || 'SESSION_01';
      const mealShort = resolveMealShort(sessCode);
      const rawCode = String(o.hospital_diet_code || o.diet_code || 'BT01').trim().toUpperCase();
      const parsed = parseHospitalDietCode(rawCode);
      const baseCode = parsed.baseCode || rawCode.slice(0, 4) || 'BT01';
      const mealCode = rawCode.includes('-') ? rawCode : `${baseCode}-06`;
      const qty = Number(o.quantity) || 1;
      const key = `${baseCode}__${mealCode}__${mealShort}`;

      if (!deptMap[dept].rowsMap[key]) {
        deptMap[dept].rowsMap[key] = {
          baseCode,
          mealCode,
          mealLabel: mealShort,
          reportedQty: 0,
          deliveredQty: 0,
          notes: [],
        };
      }

      deptMap[dept].rowsMap[key].reportedQty += qty;
      deptMap[dept].rowsMap[key].deliveredQty += qty;
      deptMap[dept].totalReported += qty;
      deptMap[dept].totalDelivered += qty;
      if (o.id) deptMap[dept].orderIds.push(o.id);
    });

    // Đối soát biến động Zalo/QC vào cột Ghi chú & SL Báo
    const dayAdjustments = (Array.isArray(adjustments) ? adjustments : []).filter((a) => {
      if (orderDate && a.adjustment_date && a.adjustment_date !== orderDate) return false;
      if (selectedDept && selectedDept !== 'ALL' && a.department_name && a.department_name !== selectedDept) return false;
      return true;
    });

    dayAdjustments.forEach((adj) => {
      const dept = adj.department_name || 'Khoa lâm sàng';
      if (!deptMap[dept]) return;
      const q = Number(adj.quantity) || 0;
      const alreadyApplied =
        String(adj.reason || '').includes('[ĐÃ TRỪ Y LỆNH]') ||
        String(adj.reason || '').includes('[ĐÃ ĐỒNG BỘ Y LỆNH]') ||
        q < 0;

      const matchCode = /\[([A-Z0-9-]+)\]/.exec(adj.meal_type || '');
      const adjCode = matchCode ? matchCode[1] : '';
      const targetRow = Object.values(deptMap[dept].rowsMap).find(
        (r) => r.mealCode === adjCode || r.baseCode === adjCode.replace(/-.*/, '')
      );

      if (q < 0 && targetRow) {
        // Giữ nguyên SL Báo ban đầu = SL Giao + số đã hủy để đối soát minh bạch
        targetRow.reportedQty += Math.abs(q);
        deptMap[dept].totalReported += Math.abs(q);
        targetRow.notes.push(`Hủy ${Math.abs(q)} suất`);
      } else if (!alreadyApplied && q > 0 && targetRow) {
        targetRow.deliveredQty += q;
        deptMap[dept].totalDelivered += q;
        targetRow.notes.push(`Bổ sung +${q}`);
      }
    });

    return Object.values(deptMap).map((d) => ({
      deptName: d.deptName,
      rows: Object.values(d.rowsMap).map((r, i) => ({
        stt: i + 1,
        ...r,
        noteText: Array.from(new Set(r.notes)).join('; '),
      })),
      totalReported: d.totalReported,
      totalDelivered: d.totalDelivered,
      orderIds: d.orderIds,
    }));
  }, [orders, adjustments, orderDate, selectedDept, selectedSession]);

  const activeSlip = slipsByDept[0] || {
    deptName: selectedDept !== 'ALL' ? selectedDept : 'Chưa có dữ liệu khoa',
    rows: [],
    totalReported: 0,
    totalDelivered: 0,
    orderIds: [],
  };

  const buildPrintableHtmlForSlips = (slipsToPrint) => {
    const dateParts = formatDateParts(orderDate);
    const pagesHtml = slipsToPrint
      .map((slip, pageIdx) => {
        const rowsHtml = slip.rows
          .map(
            (r) => `
            <tr>
              <td style="text-align:center;">${r.stt}</td>
              <td style="text-align:center;font-weight:bold;">${r.baseCode}</td>
              <td style="text-align:center;">${r.mealCode}</td>
              <td style="text-align:center;">${r.mealLabel}</td>
              <td style="text-align:center;">${r.reportedQty}</td>
              <td style="text-align:center;font-weight:bold;">${r.deliveredQty}</td>
              <td>${r.noteText}</td>
            </tr>
          `
          )
          .join('');

        const pageBreak = pageIdx < slipsToPrint.length - 1 ? 'page-break-after: always;' : '';
        const cleanDept = slip.deptName.replace(/\s*\(CSNB\)/i, '');

        return `
          <div style="${pageBreak} padding-bottom: 12px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px;">
              <div style="display:flex;align-items:flex-start;gap:10px;">
                <div style="border:2px solid #000;padding:3px 6px;font-weight:900;font-size:15px;letter-spacing:-0.5px;">HNM</div>
                <div style="font-size:11.5px;line-height:1.35;">
                  <strong>CÔNG TY CỔ PHẦN THƯƠNG MẠI HOÀNG NHẬT MINH</strong><br/>
                  <em>279 Lương Thế Vinh, Phường Đại Mỗ, Thành Phố Hà Nội.</em><br/>
                  <strong>Hotline: 0395.395.186</strong>
                </div>
              </div>
              <div style="text-align:right;font-size:11px;">
                <strong>Mã phiếu:</strong> GN-${dateParts.day}${dateParts.month}-${pageIdx + 1}
              </div>
            </div>

            <div style="text-align:center;font-size:19px;font-weight:bold;margin:8px 0 3px;">
              GIẤY GIAO NHẬN SUẤT ĂN
            </div>
            <div style="text-align:center;font-weight:bold;font-size:13px;margin-bottom:12px;">
              Ngày &nbsp;${dateParts.day}&nbsp; tháng &nbsp;${dateParts.month}&nbsp; năm &nbsp;${dateParts.year}
            </div>

            <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:13px;">
              <div><strong>Khoa phòng:</strong> &nbsp;&nbsp; ${cleanDept}</div>
              <div><strong>SĐT:</strong> 0869.573.088</div>
            </div>
            <div style="text-align:right;margin-bottom:6px;font-size:12.5px;">
              <strong>SĐT KHOA DINH DƯỠNG:</strong> 0869.730.188
            </div>

            <div style="font-size:13px;line-height:1.5;margin-bottom:8px;">
              <div><strong>Nội dung:</strong> Phục vụ suất ăn cho Bệnh lý</div>
              <div><strong>Địa điểm phục vụ :</strong> Bệnh viện Bạch Mai cơ sở Ninh Bình</div>
              <div><strong>Tầng:</strong> ${floorLabel || '4E+4F'}</div>
            </div>

            <table style="width:100%;border-collapse:collapse;font-size:13px;">
              <thead>
                <tr style="background:#d9d9d9;">
                  <th style="border:1px solid #000;padding:6px;width:7%;">STT</th>
                  <th style="border:1px solid #000;padding:6px;width:13%;">Mã ký hiệu</th>
                  <th style="border:1px solid #000;padding:6px;width:17%;">Mã theo bữa<br/>(BS chỉ định)</th>
                  <th style="border:1px solid #000;padding:6px;width:10%;">Bữa</th>
                  <th style="border:1px solid #000;padding:6px;width:16%;">Số lượng Báo<br/>suất ăn</th>
                  <th style="border:1px solid #000;padding:6px;width:16%;">Số lượng Giao<br/>suất ăn</th>
                  <th style="border:1px solid #000;padding:6px;width:21%;">Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                ${rowsHtml}
              </tbody>
            </table>

            <div style="display:flex;font-weight:bold;font-size:13.5px;margin-top:8px;margin-bottom:14px;">
              <div style="width:47%;text-align:right;padding-right:12px;">Tổng suất:</div>
              <div style="width:16%;text-align:center;">${slip.totalReported}</div>
              <div style="width:16%;text-align:center;">${slip.totalDelivered}</div>
            </div>

            <div style="font-size:12.5px;line-height:1.55;">
              <div>Thời gian giao nhận suất ăn SÁNG: ${DEFAULT_TIME_WINDOWS.SESSION_01}</div>
              <div>Thời gian giao nhận suất ăn TRƯA: 10H45-11H</div>
              <div>Thời gian giao nhận suất ăn CHIỀU: ${DEFAULT_TIME_WINDOWS.SESSION_05}</div>
              <div>Thời gian thực tế giao nhận suất ăn: ${actualHandoverTime || '........'}</div>
              <div>Nhiệt độ : ${deliveryTemp || ''}</div>
            </div>

            <div style="display:flex;justify-content:space-between;margin-top:20px;text-align:center;font-size:13px;">
              <div style="width:45%;">
                <strong>Người giao suất ăn</strong><br/>
                <em>(nhân viên CT cung cấp suất ăn)</em><br/>
                <em>(Ký ghi rõ họ tên)</em>
                <div style="margin-top:46px;font-weight:bold;">${deliveredBy}</div>
              </div>
              <div style="width:45%;">
                <strong>Người nhận suất ăn</strong><br/>
                <em>(Viên/TT/khoa/Phòng)</em><br/>
                <em>(Ký ghi rõ họ tên)</em>
                <div style="margin-top:46px;font-weight:bold;">${receivedBy}</div>
              </div>
            </div>

            <div style="text-align:center;margin-top:42px;font-weight:bold;font-size:13.5px;">
              Xác nhận của Khoa Dinh dưỡng LS
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <html>
        <head>
          <title>Giấy Giao Nhận Suất Ăn - ${dateParts.full}</title>
          <style>
            @page { size: A4 portrait; margin: 14mm 16mm; }
            body { font-family: 'Times New Roman', Times, serif; color: #000; margin: 0; }
          </style>
        </head>
        <body>${pagesHtml}</body>
      </html>
    `;
  };

  const handlePrint = (allDepartments = false) => {
    const targetSlips = allDepartments ? slipsByDept : [activeSlip];
    if (!targetSlips.length || !targetSlips[0].rows.length) {
      toast.warning('Chưa có dữ liệu suất ăn để in Giấy Giao nhận.');
      return;
    }
    const win = window.open('', '_blank');
    if (!win) {
      toast.error('Trình duyệt đang chặn cửa sổ mở mới (Pop-up). Hãy cho phép mở cửa sổ in.');
      return;
    }
    win.document.write(buildPrintableHtmlForSlips(targetSlips));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const handleConfirmAndSaveHandover = async () => {
    if (!activeSlip.rows.length) return;
    setSavingSlip(true);
    try {
      const nowTime =
        actualHandoverTime ||
        new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

      const { error: slipErr } = await supabase.from('hnm_handover_slips').upsert(
        [
          {
            handover_date: orderDate || new Date().toISOString().split('T')[0],
            department_name: activeSlip.deptName,
            meal_session: selectedSession || 'ALL',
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
        await supabase
          .from('hnm_therapeutic_orders')
          .update({ status: 'Delivered' })
          .in('id', activeSlip.orderIds);
      }

      toast.success(
        `Đã chốt biên bản giao nhận ${activeSlip.deptName} (${activeSlip.totalDelivered} suất lúc ${nowTime})!`
      );
      if (typeof onHandoverSaved === 'function') onHandoverSaved();
    } catch (err) {
      toast.error('Lỗi lưu biên bản bàn giao: ' + err.message);
    } finally {
      setSavingSlip(false);
    }
  };

  return (
    <section className="rounded-2xl border-2 border-slate-300 bg-white p-4 sm:p-5 shadow-sm space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-slate-100 pb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-bold text-sky-800">
            <ClipboardCheck className="w-3.5 h-3.5 text-sky-600" /> Chứng từ bàn giao chuẩn A4 · HNM - BVBM CS2
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
            Giấy Giao nhận Suất ăn — {activeSlip.deptName}
          </h3>
          <p className="text-xs text-slate-500">
            Ngày {formatDateParts(orderDate).full} · Tổng số khoa có suất: <strong>{slipsByDept.length}</strong> khoa ·
            Báo: <strong>{activeSlip.totalReported}</strong> suất · Giao: <strong className="text-emerald-700">{activeSlip.totalDelivered}</strong> suất
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handlePrint(false)}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
          >
            <Printer className="w-4 h-4" /> In khoa này
          </button>

          {slipsByDept.length > 1 && (
            <button
              type="button"
              onClick={() => handlePrint(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
            >
              <Layers className="w-4 h-4" /> In tất cả {slipsByDept.length} khoa
            </button>
          )}

          <button
            type="button"
            onClick={handleConfirmAndSaveHandover}
            disabled={savingSlip || !activeSlip.rows.length}
            className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition"
          >
            <FileCheck2 className="w-4 h-4" /> {savingSlip ? 'Đang chốt...' : 'Chốt & Lưu bàn giao'}
          </button>
        </div>
      </div>

      {/* Các trường điền nhanh phục vụ in phiếu & bàn giao trên điện thoại */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
        <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1">
          <span className="font-bold text-slate-600 flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-sky-600" /> Tầng phục vụ
          </span>
          <input
            type="text"
            value={floorLabel}
            onChange={(e) => setFloorLabel(e.target.value)}
            placeholder="VD: 4E+4F"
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

      {/* Bảng xem trước dữ liệu giao nhận */}
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="bg-slate-100 text-[11px] font-extrabold uppercase text-slate-600">
            <tr>
              <th className="p-2.5 text-center w-12">STT</th>
              <th className="p-2.5">Mã ký hiệu</th>
              <th className="p-2.5">Mã theo bữa (BS chỉ định)</th>
              <th className="p-2.5 text-center">Bữa</th>
              <th className="p-2.5 text-center">SL Báo</th>
              <th className="p-2.5 text-center">SL Giao</th>
              <th className="p-2.5">Ghi chú</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {activeSlip.rows.map((row) => (
              <tr key={`${row.baseCode}-${row.mealCode}-${row.mealLabel}`} className="hover:bg-slate-50">
                <td className="p-2.5 text-center font-bold text-slate-400">{row.stt}</td>
                <td className="p-2.5 font-mono font-black text-slate-900">{row.baseCode}</td>
                <td className="p-2.5 font-mono font-semibold text-sky-800">{row.mealCode}</td>
                <td className="p-2.5 text-center font-bold text-slate-700">{row.mealLabel}</td>
                <td className="p-2.5 text-center font-bold text-slate-600">{row.reportedQty}</td>
                <td className="p-2.5 text-center font-black text-emerald-700">{row.deliveredQty}</td>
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
                <td className="p-2.5 text-center text-emerald-700">{activeSlip.totalDelivered}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span>Khung chuẩn: Sáng 5H45-6H00 · Trưa 10H45-11H · Chiều 17H00-17H15</span>
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5" /> Hỗ trợ in 1 khoa hoặc in hàng loạt toàn bộ các khoa
        </span>
      </div>
    </section>
  );
}