import { getHandoffBreach, validateSablAction } from './sablDeliveryRules.mjs';

const initialOrders = [
  {
    id: 'mock-sabl-dispatch',
    patient_pid: 'MOCK-001',
    patient_name: 'Nguyen Thi An',
    department: 'ICU',
    room_bed: 'G.12',
    diet_code: 'Đái tháo đường',
    meal_session: 'SESSION_03',
    order_date: new Date().toISOString().slice(0, 10),
    status: 'PACKAGED',
    production_batch_id: 'mock-batch-dispatch'
  },
  {
    id: 'mock-sabl-handoff',
    patient_pid: 'MOCK-002',
    patient_name: 'Tran Van Binh',
    department: 'Tim Mạch',
    room_bed: 'G.08',
    diet_code: 'Muối nhạt < 1.5g',
    meal_session: 'SESSION_03',
    order_date: new Date().toISOString().slice(0, 10),
    status: 'PACKAGED',
    production_batch_id: 'mock-batch-handoff'
  }
];

const orders = structuredClone(initialOrders);
const deliveryRecords = new Map();
const incidents = [];

export function listMockTherapeuticOrders() {
  return structuredClone(orders).sort((a, b) => b.order_date.localeCompare(a.order_date));
}

export function saveMockTherapeuticOrder(id, values) {
  if (id) {
    const existing = orders.find(order => order.id === id);
    if (!existing) throw new Error('Không tìm thấy y lệnh mẫu cần cập nhật.');
    Object.assign(existing, values);
    return structuredClone(existing);
  }

  const created = {
    ...values,
    id: `mock-order-${crypto.randomUUID()}`,
    status: 'Pending',
    production_batch_id: `mock-batch-${crypto.randomUUID()}`
  };
  orders.push(created);
  return structuredClone(created);
}

export function deleteMockTherapeuticOrder(id) {
  const index = orders.findIndex(order => order.id === id);
  if (index < 0) throw new Error('Không tìm thấy y lệnh mẫu cần xóa.');
  orders.splice(index, 1);
}

export function getMockSablDelivery(orderId) {
  return structuredClone(deliveryRecords.get(orderId) || null);
}

export function recordMockSablAction(orderId, action, payload) {
  const order = orders.find(item => item.id === orderId);
  if (!order) throw new Error('Không tìm thấy y lệnh mẫu.');

  const record = deliveryRecords.get(orderId);
  const validationError = validateSablAction(action, payload, order);
  if (validationError) throw new Error(validationError);

  if (action === 'DISPATCH') {
    if (record || order.status.toUpperCase() !== 'PACKAGED') {
      throw new Error('Chỉ y lệnh đã đóng gói mới được xác nhận xuất bếp.');
    }
    deliveryRecords.set(orderId, {
      order_id: orderId,
      batch_id: order.production_batch_id,
      status: 'DISPATCHED',
      vehicle_code: payload.vehicleCode,
      vehicle_type: 'CLEAN_SABL',
      dispatch_temp: Number(payload.dispatchTemp),
      cooking_end_at: payload.cookingEndTime,
      dispatched_at: new Date().toISOString()
    });
  } else if (action === 'IN_TRANSIT') {
    requireStatus(record, ['DISPATCHED']);
    deliveryRecords.set(orderId, { ...record, status: 'IN_TRANSIT', route: payload.route });
  } else if (action === 'HANDOFF') {
    requireStatus(record, ['IN_TRANSIT']);
    const breach = getHandoffBreach(payload.handoffTemp, record.cooking_end_at);
    if (breach.recalled) {
      orders.filter(item => item.production_batch_id === record.batch_id).forEach(item => {
        const batchRecord = deliveryRecords.get(item.id);
        if (batchRecord) deliveryRecords.set(item.id, { ...batchRecord, status: 'RECALLED' });
      });
      incidents.push({
        batch_id: record.batch_id,
        order_id: orderId,
        form_code: 'C.5.01-BM',
        reason: breach.reason,
        notify_role: 'BEP_TRUONG',
        created_at: new Date().toISOString()
      });
      return {
        ok: false,
        status: 'RECALLED',
        message: `${breach.reason} Đã thu hồi toàn bộ lô, ghi NCR C.5.01-BM và cảnh báo BEP_TRUONG.`
      };
    }
    deliveryRecords.set(orderId, {
      ...record,
      status: 'HANDED_OFF',
      handoff_temp: Number(payload.handoffTemp),
      handoff_at: new Date().toISOString(),
      nurse_signature: payload.nurseSignature
    });
  } else if (action === 'BEDSIDE') {
    requireStatus(record, ['HANDED_OFF', 'WAITING_PATIENT']);
    const patientStatus = !payload.isPatientPresent && payload.waitingMinutes > 15
      ? 'HANDOVER_TO_NURSE'
      : payload.isPatientPresent ? 'DELIVERED' : 'WAITING_PATIENT';
    if (patientStatus === 'HANDOVER_TO_NURSE' && !payload.nurseNote.trim()) {
      throw new Error('C_5.BV08-BM: Quá 15 phút phải ghi chú bàn giao Điều dưỡng.');
    }
    deliveryRecords.set(orderId, {
      ...record,
      status: patientStatus,
      bedside_at: new Date().toISOString(),
      waiting_minutes: Number(payload.waitingMinutes),
      nurse_note: payload.nurseNote || null
    });
  } else if (action === 'COLLECT') {
    requireStatus(record, ['DELIVERED', 'HANDOVER_TO_NURSE']);
    const late = Date.now() - new Date(record.handoff_at).getTime() > 120 * 60_000;
    deliveryRecords.set(orderId, {
      ...record,
      status: 'COLLECTED',
      collection_vehicle_code: payload.vehicleCode,
      collection_vehicle_type: 'DIRTY_TRAY',
      tray_collection_at: new Date().toISOString(),
      tray_collection_late: late
    });
    return {
      ok: true,
      status: 'COLLECTED',
      warning: late ? 'Vi phạm SLA thu hồi >120 phút; đã ghi nhận cảnh báo C_5.BV09-BM.' : null
    };
  }

  return { ok: true, status: deliveryRecords.get(orderId)?.status };
}

export function getMockSablIncidents() {
  return structuredClone(incidents);
}

function requireStatus(record, expected) {
  if (!record || !expected.includes(record.status)) {
    throw new Error(`Không thể thực hiện bước này khi trạng thái hiện tại là ${record?.status || 'chưa xuất bếp'}.`);
  }
}
