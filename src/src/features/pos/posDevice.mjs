export const POS_DEVICE_STORAGE_KEY = 'hnm.pos.device.v1';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readPosDevice(storage) {
  const raw = storage.getItem(POS_DEVICE_STORAGE_KEY);
  if (raw === null) return null;
  const device = JSON.parse(raw);
  if (!device || !uuid.test(device.id) || !/^[0-9a-f]{64}$/.test(device.secret)
    || ![2, 4].includes(device.floor) || typeof device.name !== 'string'
    || !device.name.trim() || device.name.length > 100 || typeof device.confirmed !== 'boolean'
    || (device.recovery != null && typeof device.recovery !== 'boolean')) {
    throw new Error('Dữ liệu thiết bị POS không hợp lệ; liên hệ quản trị viên để đối soát.');
  }
  return device;
}

export function requirePosDevice(storage, expectedFloor) {
  const device = readPosDevice(storage);
  if (!device?.confirmed) throw new Error('Thiết bị chưa được ADMIN liên kết; không thể bán hàng.');
  if (expectedFloor != null && device.floor !== expectedFloor) {
    throw new Error('Tầng của thiết bị không khớp màn hình POS.');
  }
  return device;
}

export function createPosDevice(cryptoApi, name, floor) {
  const bytes = cryptoApi.getRandomValues(new Uint8Array(32));
  return {
    id: cryptoApi.randomUUID(),
    secret: Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(''),
    name: name.trim(), floor, confirmed: false,
  };
}

export function savePosDevice(storage, device) {
  storage.setItem(POS_DEVICE_STORAGE_KEY, JSON.stringify(device));
  return readPosDevice(storage);
}
