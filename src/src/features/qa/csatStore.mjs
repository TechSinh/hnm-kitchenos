export const csatChannels = [['CHANNEL_SABL','Suất ăn bệnh lý'],['CHANNEL_CANTEEN_T2','Căng tin T2'],['CHANNEL_CANTEEN_T4','Căng tin T4'],['CHANNEL_MINI_MART','Mini Mart']];
export const csatCriteria = ['Chất lượng món ăn','Phục vụ đúng thời gian','Định lượng món ăn','Khu vực và dụng cụ','Giá bán','Thái độ phục vụ'];
export const csatStates = ['Lắng nghe','Ghi nhận','Phân tích','Cải tiến','Đo lại'];

export function validateCsat(channel, scores) {
  if (!csatChannels.some(([value]) => value === channel) || !Array.isArray(scores) || scores.length !== 6 || scores.some(score => !Number.isInteger(score) || score < 1 || score > 4)) {
    throw new Error('CSAT: cần chọn kênh và đủ 6 tiêu chí từ 1 đến 4.');
  }
}