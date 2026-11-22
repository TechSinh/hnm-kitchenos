const CLEAN_VEHICLES = new Set(['XE_03', 'XE_04', 'XE_05', 'XE_06']);

export function validateSablAction(action, payload, order) {
  if (action === 'DISPATCH') {
    if (!Number.isFinite(Number(payload.dispatchTemp)) || Number(payload.dispatchTemp) < 60) {
      return 'SOP C.2.BV11: Chặn xuất bếp khi nhiệt độ dưới 60°C.';
    }
    if (!payload.cookingEndTime || Number.isNaN(new Date(payload.cookingEndTime).getTime())) {
      return 'Vui lòng nhập thời điểm kết thúc nấu hợp lệ.';
    }
    if (!CLEAN_VEHICLES.has(payload.vehicleCode) || payload.vehicleType !== 'CLEAN_SABL') {
      return 'SOP C.2.BV11: Chỉ xe luồng sạch XE_03 đến XE_06 được giao suất SABL.';
    }
    if (String(payload.dietCode || '').trim() !== String(order.diet_code || '').trim()) {
      return 'Mã chế độ ăn không khớp y lệnh.';
    }
  }

  if (action === 'IN_TRANSIT' && !String(payload.route || '').trim()) {
    return 'Vui lòng nhập tuyến giao đến khoa.';
  }

  if (action === 'HANDOFF' && !String(payload.nurseSignature || '').trim()) {
    return 'C_5.BV08-BM: Bắt buộc có xác nhận Điều dưỡng trực ca.';
  }

  if (action === 'BEDSIDE' && payload.isPatientPresent) {
    if (
      String(payload.patientName || '').trim() !== String(order.patient_name || '').trim()
      || String(payload.roomBedNumber || '').trim() !== String(order.room_bed || '').trim()
      || String(payload.dietCode || '').trim() !== String(order.diet_code || '').trim()
    ) {
      return 'SOP C.2.BV11: Tên người bệnh, buồng/giường và mã chế độ phải khớp 100%.';
    }
  }

  if (action === 'COLLECT') {
    if (payload.vehicleType !== 'DIRTY_TRAY') {
      return 'C_5.BV09-BM: Thu khay bẩn chỉ được dùng xe luồng bẩn.';
    }
    if (!String(payload.vehicleCode || '').trim() || CLEAN_VEHICLES.has(payload.vehicleCode)) {
      return 'C_5.BV09-BM: Không được dùng xe SABL luồng sạch để thu khay bẩn.';
    }
  }

  return null;
}

export function getHandoffBreach(handoffTemp, cookingEndTime, handoffTime = Date.now()) {
  const temperature = Number(handoffTemp);
  const elapsedMinutes = (new Date(handoffTime).getTime() - new Date(cookingEndTime).getTime()) / 60000;

  if (!Number.isFinite(temperature) || temperature <= 50) {
    return { recalled: true, reason: 'Nhiệt độ bàn giao phải trên 50°C.' };
  }
  if (!Number.isFinite(elapsedMinutes) || elapsedMinutes > 120) {
    return { recalled: true, reason: 'Đã quá SLA 120 phút từ khi kết thúc nấu.' };
  }
  return { recalled: false, reason: '' };
}
