const numeric = value => value === '' || value === null || value === undefined ? NaN : Number(value);
export function checkStorage(data) {
  if (!data.location?.trim() || !data.date || !['SHIFT_MORNING', 'SHIFT_AFTERNOON'].includes(data.shift)) throw new Error('Nhập tên kho/tủ, ngày và ca kiểm tra.');
  const temperature = numeric(data.temperature);
  if (!Number.isFinite(temperature)) throw new Error('Nhập nhiệt độ kho/tủ.');
  const issues = [];
  if (data.kind === 'DRY_STORAGE') {
    const floor = numeric(data.floor), wall = numeric(data.wall);
    if (!Number.isFinite(floor) || !Number.isFinite(wall) || floor < 0 || wall < 0) throw new Error('Nhập khoảng cách sàn và tường hợp lệ.');
    if (floor < 15 || wall < 20 || temperature >= 25) issues.push('Kho khô: cách sàn ≥15cm, tường ≥20cm, nhiệt độ <25°C.');
  } else if (data.kind === 'CHILLER') {
    if (!['STANDARD_0_5', 'SAMPLE_2_8'].includes(data.range)) throw new Error('Chọn dải nhiệt độ tủ mát.');
    if (data.shelf !== 'COOKED_VEGETABLE_RAW') throw new Error('C.5.04-BM: Ngăn trên chín, giữa rau, dưới thực phẩm sống.');
    const lower = data.range === 'STANDARD_0_5' ? 0 : 2;
    const upper = data.range === 'STANDARD_0_5' ? 5 : 8;
    if (temperature < lower || temperature > upper) issues.push(`C.5.04-BM: Nhiệt độ phải ${lower}–${upper}°C.`);
  } else if (data.kind === 'FREEZER') {
    if (!data.itemName?.trim() || !data.frozenDate || !data.expiryDate) throw new Error('C.5.02-BM: Cần đủ tên, ngày cấp đông và hạn sử dụng.');
    if (data.expiryDate < data.frozenDate) throw new Error('C.5.02-BM: Hạn sử dụng không trước ngày cấp đông.');
    if (temperature > -18) issues.push('C.5.02-BM: Tủ đông phải ≤ -18°C.');
  } else throw new Error('Loại kho/tủ không hợp lệ.');
  return issues;
}
