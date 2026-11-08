const incidents = [];
const assignments = [];

export function listStorageIncidents() {
  return structuredClone(incidents);
}
export function listStorageAssignments() { return structuredClone(assignments); }
export function assignStorageIncident(key, incidentId, staffCode) {
  if (!key || !incidents.some(item => item.id === incidentId) || staffCode !== 'MOCK-01') throw new Error('Chọn sự cố và nhân sự mẫu hợp lệ.');
  const existing = assignments.find(item => item.id === key);
  if (existing) {
    if (existing.incident_id !== incidentId || existing.staff_code !== staffCode) throw new Error('Khóa chống trùng đã được dùng cho phân công khác.');
    return structuredClone(existing);
  }
  const item = { id: key, incident_id: incidentId, staff_code: staffCode, assigned_at: new Date().toISOString() };
  assignments.unshift(item);
  return structuredClone(item);
}

export function recordStorageIncident(key, data, now = new Date()) {
  const detected = Date.parse(data.detectedAt);
  if (!key || !data.location?.trim() || !data.description?.trim() || !Number.isFinite(detected) || !Number.isFinite(now.getTime())) {
    throw new Error('C.5.01-BM: Cần địa điểm, nội dung và thời điểm phát hiện.');
  }
  const payload = { location: data.location.trim(), description: data.description.trim(), detected_at: new Date(detected).toISOString() };
  const existing = incidents.find(item => item.id === key);
  if (existing) {
    if (JSON.stringify(existing.payload) !== JSON.stringify(payload)) throw new Error('Khóa chống trùng đã được dùng cho sự cố khác.');
    return structuredClone(existing);
  }
  if (detected > now.getTime()) throw new Error('Thời điểm phát hiện không được ở tương lai.');
  const incident = { id: key, ...payload, report_code: 'C.5.01-BM', reported_at: now.toISOString(), late: now.getTime() - detected > 30 * 60000, payload };
  incidents.unshift(incident);
  return structuredClone(incident);
}
