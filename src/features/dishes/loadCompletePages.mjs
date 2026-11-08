const PAGE_SIZE = 500;
const MAX_ROWS = 100000;

export async function loadCompletePages(fetchPage, rowKey) {
  const rows = [];
  const keys = new Set();
  let total = null;
  while (true) {
    const { data, error, count } = await fetchPage(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) throw error;
    if (!Array.isArray(data) || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Không xác định được số dòng dữ liệu; không thể xác nhận danh sách đầy đủ.');
    }
    if (total === null) {
      total = count;
      if (total > MAX_ROWS) throw new Error('Danh sách vượt quá giới hạn tải an toàn; cần phân trang theo nghiệp vụ.');
    } else if (count !== total) {
      throw new Error('Dữ liệu thay đổi trong khi tải; vui lòng tải lại.');
    }
    for (const row of data) {
      const key = rowKey(row);
      if (!key || keys.has(key)) throw new Error('Dữ liệu phân trang không ổn định; vui lòng tải lại.');
      keys.add(key);
      rows.push(row);
    }
    if (rows.length === total) return rows;
    if (!data.length || rows.length > total) {
      throw new Error('Danh sách tải không đầy đủ; vui lòng tải lại.');
    }
  }
}
