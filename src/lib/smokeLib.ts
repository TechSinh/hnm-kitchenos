// Phần thuần (không cần trình duyệt) của smoke test menu, để test bằng vitest.

export type RequestVerdict = 'allow' | 'block-write' | 'block-rpc';

const API = /\/(rest|functions|storage)\/v1\//;
const RPC = /\/rest\/v1\/rpc\/([A-Za-z0-9_]+)/;

/**
 * Quyết định cho 1 request. Mặc định an toàn: ghi hoặc RPC chưa phân loại thì chặn.
 * Request đăng nhập/làm mới token (/auth/v1/) luôn cho qua.
 */
export function classifyRequest(
  method: string,
  url: string,
  readRpc: ReadonlySet<string>,
): { verdict: RequestVerdict; rpc?: string } {
  if (!API.test(url)) return { verdict: 'allow' };
  const m = method.toUpperCase();
  if (m === 'GET' || m === 'HEAD' || m === 'OPTIONS') return { verdict: 'allow' };
  const rpc = RPC.exec(url)?.[1];
  if (m === 'POST' && rpc) {
    return readRpc.has(rpc) ? { verdict: 'allow', rpc } : { verdict: 'block-rpc', rpc };
  }
  return { verdict: 'block-write' };
}

/** So sánh tập link sidebar thật với tập mong đợi theo cấu hình. */
export function diffMenu(expected: readonly string[], actual: readonly string[]) {
  const exp = new Set(expected);
  const act = new Set(actual);
  return {
    missing: [...exp].filter((p) => !act.has(p)).sort(),
    extra: [...act].filter((p) => !exp.has(p)).sort(),
  };
}

/** Lỗi do cổng vai trò của RPC (T-0058..T-0062, hoặc hàm tự kiểm kiểu "Chỉ ADMIN hoặc QA..."). */
export function isRoleGateError(text: string): boolean {
  return /Không đủ quyền|Chỉ (ADMIN|MANAGER|QA|FINANCE|CHEF|KHO|WAREHOUSE)/i.test(text);
}
