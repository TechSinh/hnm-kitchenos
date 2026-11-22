export const canteenMilestones = [
  ['06:00','Tiếp nhận nguyên liệu theo PO',true],
  ['06:15','Điểm danh bảo hộ và họp giao ca',false],
  ['07:00','Sơ chế thịt, gia cầm và tôm',false],
  ['07:00','Sơ chế rau củ quả',false],
  ['07:40','Cắt thái và chia định lượng',false],
  ['08:00','Bắt đầu chế biến món nấu dài',true],
  ['10:00','Nấu cơm 1.400 suất',false],
  ['09:40','Chế biến các món còn lại',false],
  ['09:45','Hoàn thiện toàn bộ món chín',true],
  ['10:00','Lưu mẫu thực phẩm T2 và T4',false],
  ['10:20','Bàn giao món cho tổ vận chuyển',true],
  ['10:30','Xe vận chuyển rời bếp',true],
  ['10:50','Hoàn tất bày quầy T2 và T4',true],
  ['11:00','Bắt đầu phục vụ T2 và T4',true],
  ['13:40','Kết thúc line, chốt ca và vệ sinh',false]
];
export function milestoneLate(date, deadline, completedAt) {
  const end = Date.parse(`${date}T${deadline}:00+07:00`);
  const completed = Date.parse(completedAt);
  if (!Number.isFinite(end) || !Number.isFinite(completed)) throw new Error('Thời điểm mốc ca không hợp lệ.');
  return completed > end;
}
export function reconcileShift({ opening, cash, transfer, revenue }) {
  const values = [opening,cash,transfer,revenue].map(value => {
    if (!/^\d+$/.test(String(value))) throw new Error('Nhập số tiền nguyên không âm.');
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number > 1000000000000) throw new Error('Số tiền vượt giới hạn cho phép.');
    return number;
  });
  return values[1] - values[0] + values[2] - values[3];
}
