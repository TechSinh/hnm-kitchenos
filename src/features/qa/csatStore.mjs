export const csatChannels = [['CHANNEL_SABL','Suất ăn bệnh lý'],['CHANNEL_CANTEEN_T2','Căng tin T2'],['CHANNEL_CANTEEN_T4','Căng tin T4'],['CHANNEL_MINI_MART','Mini Mart']];
export const csatCriteria = ['Chất lượng món ăn','Phục vụ đúng thời gian','Định lượng món ăn','Khu vực và dụng cụ','Giá bán','Thái độ phục vụ'];
export const csatStates = ['Lắng nghe','Ghi nhận','Phân tích','Cải tiến','Đo lại'];
const surveys = [];
const actions = [];
export function validateCsat(channel,scores) {
  if (!csatChannels.some(([value]) => value === channel) || !Array.isArray(scores) || scores.length !== 6 || scores.some(score => !Number.isInteger(score) || score < 1 || score > 4)) throw new Error('CSAT: cần chọn kênh và đủ 6 tiêu chí từ 1 đến 4.');
}
export function listCsatMock() { return { surveys:structuredClone(surveys), actions:structuredClone(actions) }; }
export function recordCsatMock(key,channel,scores) {
  validateCsat(channel,scores);
  if (!key) throw new Error('Thiếu khóa chống trùng.');
  const previous = surveys.find(item => item.id === key);
  if (previous) {
    if (previous.channel !== channel || JSON.stringify(previous.scores) !== JSON.stringify(scores)) throw new Error('Khóa chống trùng đã được dùng cho khảo sát khác.');
    return structuredClone(previous);
  }
  const item = { id:key,channel,scores:[...scores],created_at:new Date().toISOString() };
  surveys.unshift(item);
  if (scores.includes(1)) actions.push({ survey_id:key,state:1 });
  return structuredClone(item);
}
export function advanceCsatMock(id,expected) {
  const item = actions.find(action => action.survey_id === id);
  if (!item || item.state !== expected || item.state >= 5) throw new Error('Trạng thái CSAT đã thay đổi hoặc không thể chuyển tiếp.');
  item.state += 1;
}
