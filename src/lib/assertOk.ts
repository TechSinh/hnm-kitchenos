/**
 * Supabase không ném lỗi khi ghi thất bại (RLS, mạng, ràng buộc): nó trả `{ error }`.
 * Bọc kết quả bằng assertOk để lỗi luôn được ném ra, tránh báo "thành công" giả.
 *
 * Dùng: `assertOk(await supabase.from('t').delete().eq('id', id));`
 */
export function assertOk<T extends { error: { message?: string } | null }>(result: T): T {
  if (result.error) {
    throw result.error instanceof Error
      ? result.error
      : new Error(result.error.message || 'Lỗi không xác định');
  }
  return result;
}
