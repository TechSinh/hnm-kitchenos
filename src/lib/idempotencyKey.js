// Khoá idempotency ổn định cho một thao tác ghi.
// Cùng nội dung gửi lại (bấm lại, mạng chập chờn, thử lại) -> cùng một khoá, server trả kết quả cũ.
// Nội dung đổi (người dùng sửa form) -> khoá mới, vì server từ chối cùng khoá khác nội dung.
// Gọi clearIdempotencyKey sau khi server xác nhận thành công để lần thao tác kế tiếp có khoá mới.

const newKey = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;

/** @param {{ current: { key: string, fingerprint: string } | null }} ref */
export function getIdempotencyKey(ref, fingerprint) {
  if (!ref.current || ref.current.fingerprint !== fingerprint) {
    ref.current = { key: newKey(), fingerprint };
  }
  return ref.current.key;
}

/** @param {{ current: unknown }} ref */
export function clearIdempotencyKey(ref) {
  ref.current = null;
}
