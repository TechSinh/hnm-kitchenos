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

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p);

/**
 * Kết quả mở 1 route. finalPath là đường dẫn SAU khi router chuyển hướng:
 * AdminRoute chuyển về "/" mà không hiện chữ gì nên phải so đường dẫn, không chỉ đọc nội dung.
 */
export function classifyRoute(o: {
  route: string;
  finalPath: string;
  denied: boolean; // trang hiện "Truy cập bị từ chối"
  inMenu: boolean; // role này thấy mục menu của route
  hasMenuItem: boolean; // route có mục menu (với bất kỳ role nào)
}): { err?: string; warn?: string } {
  if (norm(o.finalPath).startsWith('/login')) return { err: 'bị đẩy về /login' };
  const redirected = norm(o.finalPath) !== norm(o.route);
  if (o.inMenu && o.denied) return { err: 'menu hiện nhưng route chặn "Truy cập bị từ chối"' };
  if (o.inMenu && redirected) return { err: `menu hiện nhưng route bị chuyển hướng sang ${o.finalPath}` };
  if (!o.inMenu && o.hasMenuItem && !o.denied && !redirected) {
    return { warn: 'menu ẩn nhưng route vẫn mở (chủ ý nếu chỉ ẩn menu)' };
  }
  return {};
}

export const MAX_WORKERS = 4;

/** Số tab chạy song song: sai/âm về 1, vượt trần thì hạ xuống trần (trừ khi force). Production chỉ có pool kết nối nhỏ. */
export function clampWorkers(requested: number, force = false): number {
  const n = Number.isFinite(requested) && requested >= 1 ? Math.floor(requested) : 1;
  return force ? n : Math.min(n, MAX_WORKERS);
}
