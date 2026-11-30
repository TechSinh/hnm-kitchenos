import { supabase } from './supabase';

// Trạm Kiosk chạy bằng anon key: mọi truy cập bảng phải đi qua RPC fn_kiosk_gateway (kiểm phiên PIN,
// ma trận quyền theo trạm, ẩn cột nhạy cảm, ghi nhật ký). Builder dưới đây mô phỏng API supabase-js
// để các màn hình dùng chung cho cả người dùng đăng nhập và trạm Kiosk.

export function hasKioskToken(session) {
  return Boolean(session?.station_code && session?.session_token);
}

function splitTopLevel(expr) {
  const parts = [];
  let depth = 0;
  let quoted = false;
  let current = '';
  for (const ch of String(expr || '')) {
    if (ch === '"') quoted = !quoted;
    if (!quoted && ch === '(') depth += 1;
    if (!quoted && ch === ')') depth -= 1;
    if (!quoted && depth === 0 && ch === ',') {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const unquote = (value) => {
  const text = String(value).trim();
  return text.startsWith('"') && text.endsWith('"') ? text.slice(1, -1) : text;
};

// Chuyển chuỗi .or() kiểu PostgREST ("a.eq.1,b.in.(x,y)") thành danh sách điều kiện có cấu trúc
export function parseOrFilter(expr) {
  return splitTopLevel(expr).map((part) => {
    const firstDot = part.indexOf('.');
    const secondDot = part.indexOf('.', firstDot + 1);
    if (firstDot <= 0 || secondDot <= firstDot) {
      throw new Error(`Điều kiện lọc không hợp lệ: ${part}`);
    }
    const col = part.slice(0, firstDot);
    const op = part.slice(firstDot + 1, secondDot);
    const raw = part.slice(secondDot + 1);
    if (op === 'in') {
      const inner = raw.replace(/^\(/, '').replace(/\)$/, '');
      return { col, op, val: splitTopLevel(inner).map(unquote) };
    }
    if (op === 'is') {
      return { col, op, val: raw === 'null' ? null : raw };
    }
    return { col, op, val: unquote(raw) };
  });
}

class KioskQueryBuilder {
  constructor(client, session, table) {
    this.client = client;
    this.session = session;
    this.mode = 'many';
    this.blockedMessage = null;
    this.request = { table, action: 'select', filters: [], or: [], order: [] };
  }

  select(columns = '*') {
    if (this.request.action === 'select') this.request.columns = columns;
    return this;
  }

  filter(col, op, val) {
    this.request.filters.push({ col, op, val });
    return this;
  }

  eq(col, val) { return this.filter(col, 'eq', val); }
  neq(col, val) { return this.filter(col, 'neq', val); }
  gt(col, val) { return this.filter(col, 'gt', val); }
  gte(col, val) { return this.filter(col, 'gte', val); }
  lt(col, val) { return this.filter(col, 'lt', val); }
  lte(col, val) { return this.filter(col, 'lte', val); }
  in(col, values) { return this.filter(col, 'in', Array.isArray(values) ? values : [values]); }
  is(col, val) { return this.filter(col, 'is', val); }
  ilike(col, val) { return this.filter(col, 'ilike', val); }
  like(col, val) { return this.filter(col, 'like', val); }

  or(expr) {
    this.request.or.push(parseOrFilter(expr));
    return this;
  }

  order(col, options = {}) {
    const entry = { col, asc: options.ascending !== false };
    if (typeof options.nullsFirst === 'boolean') entry.nulls_first = options.nullsFirst;
    this.request.order.push(entry);
    return this;
  }

  limit(count) {
    this.request.limit = count;
    return this;
  }

  single() {
    this.mode = 'single';
    return this;
  }

  maybeSingle() {
    this.mode = 'maybe';
    return this;
  }

  insert(values) {
    this.request.action = 'insert';
    this.request.values = values;
    return this;
  }

  update(values) {
    this.request.action = 'update';
    this.request.values = values;
    return this;
  }

  upsert() {
    this.blockedMessage = 'Trạm Kiosk không được ghi đè dữ liệu trực tiếp.';
    return this;
  }

  delete() {
    this.blockedMessage = 'Trạm Kiosk không được xóa dữ liệu (lưu trữ tối thiểu 12 tháng).';
    return this;
  }

  // Khóa chống trùng: gửi lại cùng khóa sẽ nhận lại kết quả cũ thay vì tạo bản ghi mới
  idempotent(key) {
    if (key) this.request.client_request_id = key;
    return this;
  }

  async execute() {
    if (this.blockedMessage) {
      return { data: null, error: { message: this.blockedMessage, code: 'KIOSK_FORBIDDEN' } };
    }
    const { data, error } = await this.client.rpc('fn_kiosk_gateway', {
      p_station_code: this.session.station_code,
      p_session_token: this.session.session_token,
      p_request: this.request,
    });
    if (error) return { data: null, error };

    const rows = Array.isArray(data?.data) ? data.data : [];
    if (this.mode === 'single') {
      if (rows.length !== 1) {
        return {
          data: null,
          error: {
            message: rows.length ? 'Kết quả có nhiều hơn 1 dòng' : 'Không tìm thấy dữ liệu',
            code: 'PGRST116',
          },
        };
      }
      return { data: rows[0], error: null };
    }
    if (this.mode === 'maybe') {
      if (rows.length > 1) {
        return { data: null, error: { message: 'Kết quả có nhiều hơn 1 dòng', code: 'PGRST116' } };
      }
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null, count: rows.length };
  }

  then(onFulfilled, onRejected) {
    return this.execute().then(onFulfilled, onRejected);
  }
}

// Không có phiên Kiosk → trả về chính client supabase (hành vi cũ cho người dùng đã đăng nhập)
export function createKioskDb(session, client = supabase) {
  if (!hasKioskToken(session)) return client;
  return {
    isKiosk: true,
    from: (table) => new KioskQueryBuilder(client, session, table),
    rpc: (...args) => client.rpc(...args),
    channel: (...args) => client.channel(...args),
    removeChannel: (...args) => client.removeChannel(...args),
    get storage() {
      return client.storage;
    },
    get functions() {
      return client.functions;
    },
  };
}
