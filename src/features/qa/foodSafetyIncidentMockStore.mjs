const incidents = [];
const updates = [];
const vietnamMonth = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit' }).format(new Date(value));
export function listSafetyIncidents() { return structuredClone(incidents); }
export function listSafetyUpdates() { return structuredClone(updates); }
export function recordSafetyIncident(key, form, now = new Date()) {
  const detected = Date.parse(form.detectedAt);
  if (!key || !['SPOILED_FOOD','DAMAGED_PACKAGING','OTHER'].includes(form.type) || !form.location?.trim() || !form.description?.trim() || !Number.isFinite(detected) || !Number.isFinite(now.getTime()) || detected > now.getTime()) throw new Error('Thông tin sự cố ATTP hoặc thời điểm phát hiện không hợp lệ.');
  const payload = { type: form.type, location: form.location.trim(), description: form.description.trim(), detected: new Date(detected).toISOString() };
  const existing = incidents.find(item => item.id === key);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho sự cố khác.');
    return structuredClone(existing);
  }
  const prior = incidents.filter(item => item.incident_type === form.type && vietnamMonth(item.detected_at) === vietnamMonth(detected)).length;
  const item = { id: key, incident_type: form.type, location: payload.location, description: payload.description, detected_at: payload.detected, reported_at: now.toISOString(), status: 'EMERGENCY_ACTIVE', initial_late: now.getTime() - detected > 15 * 60000, rca_required: prior >= 1, rca_text: null, rca_submitted_at: null, payload };
  incidents.unshift(item);
  return structuredClone(item);
}
export function addSafetyUpdate(key, incidentId, note, now = new Date()) {
  if (!key || !note?.trim()) throw new Error('Nhập diễn biến sự cố.');
  const existing = updates.find(item => item.id === key);
  if (existing) {
    if (existing.incident_id !== incidentId || existing.note !== note.trim()) throw new Error('Khóa chống trùng đã được dùng cho diễn biến khác.');
    return structuredClone(existing);
  }
  if (!incidents.some(item => item.id === incidentId && item.status === 'EMERGENCY_ACTIVE')) throw new Error('Sự cố không tồn tại hoặc không còn khẩn cấp.');
  const update = { id: key, incident_id: incidentId, note: note.trim(), created_at: now.toISOString() };
  updates.unshift(update);
  return structuredClone(update);
}
export function submitSafetyRca(incidentId, text, now = new Date()) {
  const item = incidents.find(incident => incident.id === incidentId);
  if (!item || !item.rca_required || !text?.trim()) throw new Error('Sự cố không có yêu cầu RCA hoặc thiếu nội dung.');
  if (item.rca_submitted_at && item.rca_text !== text.trim()) throw new Error('RCA đã được trình.');
  item.rca_text = text.trim(); item.rca_submitted_at ||= now.toISOString();
}
export function closeSafetyIncident(incidentId) {
  const item = incidents.find(incident => incident.id === incidentId);
  if (!item) throw new Error('Không tìm thấy sự cố.');
  if (item.rca_required && !item.rca_submitted_at) throw new Error('Phải trình RCA trước khi kết thúc sự cố tái diễn.');
  if (!updates.some(update => update.incident_id === incidentId)) throw new Error('Cần ít nhất một nhật ký diễn biến trước khi kết thúc.');
  item.status = 'CLOSED';
}
