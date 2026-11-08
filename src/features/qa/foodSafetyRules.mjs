const number = value => value === '' || value === null || value === undefined ? NaN : Number(value);
const duration = (start, end) => (Date.parse(end) - Date.parse(start)) / 60000;
const checked = (data, ...names) => names.every(name => data[name] === true);

export function formatThawNote(method, start, end) {
  const labels = { REFRIGERATOR_0_5C: 'Tủ mát', RUNNING_WATER_UNDER_21C: 'Nước chảy', MICROWAVE_IMMEDIATE_COOK: 'Vi sóng' };
  if (!labels[method] || !Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end))) {
    throw new Error('SOP C.2.04: Không thể tạo ghi chú rã đông.');
  }
  const formatter = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return `Rã đông ${labels[method]}: ${formatter.format(new Date(start))} - ${formatter.format(new Date(end))}`;
}

export function validateThaw(data) {
  if (!data.ingredient?.trim()) return 'SOP C.2.04: Nhập tên nguyên liệu.';
  const minutes = duration(data.start, data.end);
  if (!Number.isFinite(minutes) || minutes <= 0) return 'SOP C.2.04: Giờ kết thúc phải sau giờ bắt đầu.';
  if (data.bansConfirmed !== true || ['roomTemp', 'unsealedWater', 'mixedCooked', 'refrozen', 'indefiniteWait'].some(key => data[key] !== false)) {
    return 'SOP C.2.04: Vi phạm hoặc chưa xác nhận 5 lệnh cấm tuyệt đối.';
  }
  const temperature = number(data.temperature);
  if (data.method === 'REFRIGERATOR_0_5C') {
    if (!Number.isFinite(temperature) || temperature < 0 || temperature > 5 || minutes < 720 || minutes > 1440 ||
        !checked(data, 'bottomShelf', 'sealedContainer')) return 'SOP C.2.04: Tủ mát 0–5°C, 12–24 giờ, ngăn dưới và thùng kín.';
  } else if (data.method === 'RUNNING_WATER_UNDER_21C') {
    if (!Number.isFinite(temperature) || temperature >= 21 || minutes > 120 || !checked(data, 'sealedBag', 'cookImmediately')) {
      return 'SOP C.2.04: Nước chảy dưới 21°C, tối đa 120 phút, bọc kín và nấu ngay.';
    }
  } else if (data.method === 'MICROWAVE_IMMEDIATE_COOK') {
    if (!checked(data, 'cookImmediately') || data.bulkBatch !== false) return 'SOP C.2.04: Vi sóng phải nấu ngay và không dùng cho lô lớn.';
  } else return 'SOP C.2.04: Phương pháp rã đông không hợp lệ.';
  return null;
}

export function validatePrep(data) {
  if (!data.ingredient?.trim()) return 'SOP C.2.05: Nhập tên thực phẩm.';
  if (!checked(data, 'handwashed', 'glovesChanged')) return 'SOP C.2.05: Bắt buộc rửa tay 6 bước và thay găng khi đổi nhóm.';
  if (!['ZONE_SO_CHE', 'ZONE_NAU', 'ZONE_CHIA_SUAT'].includes(data.zone)) return 'SOP C.2.05: Khu vực không hợp lệ.';
  if (data.color === 'XANH_LA' && !checked(data, 'wash1', 'wash2', 'wash3')) return 'SOP C.2.05: Rau củ phải rửa đủ 3 bước.';
  if (data.color === 'VANG' && (!checked(data, 'runningWater') || data.stagnantWater !== false)) return 'SOP C.2.05: Thịt sống rửa nước chảy, không ngâm nước đọng.';
  if (data.color === 'XANH_BIEN' && !checked(data, 'seafoodZone', 'drained')) return 'SOP C.2.05: Hải sản phải sơ chế khu riêng và để ráo.';
  if (data.color === 'DO' && data.zone !== 'ZONE_CHIA_SUAT') return 'SOP C.2.05: Hoa quả cắt chỉ tại khu chia suất.';
  if (['TRANG', 'GHI'].includes(data.color) && !['ZONE_NAU', 'ZONE_CHIA_SUAT'].includes(data.zone)) return 'SOP C.2.05: Dụng cụ trắng/ghi không dùng tại khu sơ chế.';
  if (!['XANH_LA', 'VANG', 'XANH_BIEN', 'DO', 'TRANG', 'GHI'].includes(data.color)) return 'SOP C.2.05: Mã màu không hợp lệ.';
  const minutes = number(data.waitMinutes);
  if (!Number.isFinite(minutes) || minutes < 0) return 'SOP C.2.05: Nhập thời gian chờ không âm.';
  if (data.color === 'DO' && data.fruitStorage === 'ROOM' && minutes > 30) return 'SOP C.2.05: Hoa quả cắt ở nhiệt độ phòng không quá 30 phút.';
  if (data.color === 'DO' && data.fruitStorage === 'CHILLED') {
    const temp = number(data.fruitTemp);
    if (!Number.isFinite(temp) || temp < 0 || temp > 5) return 'SOP C.2.05: Hoa quả bảo quản mát phải ở 0–5°C.';
  } else if (data.color === 'DO' && data.fruitStorage !== 'ROOM') return 'SOP C.2.05: Chọn điều kiện bảo quản hoa quả.';
  return null;
}

export function validateInspection(data) {
  if (![1, 2, 3].includes(data.step)) return 'C.5.05-BM: Bước kiểm thực không hợp lệ.';
  if (data.step === 1 && !checked(data, 'sensory', 'coldTemperature', 'documents', 'expiry')) return 'C.5.05-BM: Kiểm tra đủ cảm quan, nhiệt độ hàng lạnh, hồ sơ và hạn sử dụng.';
  if (data.step === 2) {
    const temp = number(data.coreTemp);
    if (!Number.isFinite(temp)) return 'C.5.05-BM: Nhập nhiệt độ tâm.';
    if (data.foodType === 'MEAT_FISH' && temp < 75) return 'C.5.05-BM: Nhiệt độ tâm thịt/cá phải ≥ 75°C.';
    if (data.foodType === 'SOUP' && temp !== 100) return 'C.5.05-BM: Canh/súp phải đạt 100°C.';
    if (!['MEAT_FISH', 'SOUP'].includes(data.foodType)) return 'C.5.05-BM: Chọn nhóm món ăn.';
  }
  if (data.step === 3 && (!Number.isFinite(number(data.holdingTemp)) || number(data.holdingTemp) < 60)) return 'C.5.05-BM: Giữ nóng phải ≥ 60°C.';
  const amount = number(data.sampleAmount);
  if (!['SOLID', 'LIQUID'].includes(data.sampleType) || !Number.isFinite(amount) ||
      amount < (data.sampleType === 'SOLID' ? 100 : 150)) return 'C.5.05-BM: Mẫu đặc ≥ 100g, mẫu lỏng ≥ 150ml.';
  const storage = number(data.storageTemp);
  if (!Number.isFinite(storage) || storage < 2 || storage > 8 || data.sealed !== true) return 'C.5.05-BM: Mẫu phải niêm phong và bảo quản 2–8°C.';
  return null;
}
