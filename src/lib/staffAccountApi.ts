import { supabase } from './supabase';

// Đăng nhập ca bếp / giao hàng qua RPC phía server (migration 20261216080000).
// Bảng hnm_kitchen_staff_accounts đã khoá: client không đọc/ghi trực tiếp, mật khẩu gửi thô qua HTTPS.
export type StaffKind = 'DELIVERY' | 'KITCHEN';

export type StaffRpcResult = {
  ok?: boolean;
  code?: string;
  session_token?: string;
  activated?: boolean;
  device?: string | null;
  since?: string | null;
  attempts_left?: number;
  locked_until?: string;
  valid?: boolean;
};

const call = async (fn: string, args: Record<string, unknown>): Promise<StaffRpcResult> => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return (data || {}) as StaffRpcResult;
};

export const staffLogin = (
  kind: StaffKind,
  code: string,
  phone: string,
  password: string,
  device: string,
  force = false,
  currentToken: string | null = null
) =>
  call('fn_staff_login', {
    p_kind: kind,
    p_code: code,
    p_phone: phone,
    p_password: password,
    p_device: device,
    p_force: force,
    p_current_token: currentToken,
  });

export const staffChangePassword = (
  kind: StaffKind,
  code: string,
  oldPassword: string,
  newPassword: string,
  phone: string,
  device: string
) =>
  call('fn_staff_change_password', {
    p_kind: kind,
    p_code: code,
    p_old: oldPassword,
    p_new: newPassword,
    p_phone: phone || null,
    p_device: device,
  });

export const staffAdminResetPassword = (kind: StaffKind, code: string, newPassword: string) =>
  call('fn_staff_admin_reset_password', { p_kind: kind, p_code: code, p_new: newPassword });

export const staffSessionCheck = (code: string, token: string) =>
  call('fn_staff_session_check', { p_code: code, p_token: token });

export const staffLogout = (code: string, token: string) =>
  call('fn_staff_logout', { p_code: code, p_token: token });

// Thông báo tiếng Việt cho mã lỗi của RPC (không gồm SESSION_ACTIVE: màn hình tự dựng thông báo tranh ca).
export const staffErrorMessage = (res: StaffRpcResult): string => {
  switch (res.code) {
    case 'BAD_PASSWORD':
      return `Mật khẩu không đúng. Còn ${res.attempts_left ?? 0} lần thử trước khi bị khoá 15 phút.`;
    case 'PHONE_MISMATCH':
      return `Số điện thoại không khớp với hồ sơ mã NV này. Còn ${res.attempts_left ?? 0} lần thử trước khi bị khoá 15 phút.`;
    case 'LOCKED': {
      const at = res.locked_until ? new Date(res.locked_until) : null;
      const hhmm = at ? at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
      return `Mã này đang bị khoá do nhập sai nhiều lần${hhmm ? `, thử lại sau ${hhmm}` : ''}. Cần gấp thì nhờ Quản lý đặt lại mật khẩu.`;
    }
    case 'BAD_CODE':
      return 'Mã nhân viên không hợp lệ.';
    case 'BAD_INPUT':
      return 'Số điện thoại tối thiểu 9 số, mật khẩu tối thiểu 4 ký tự.';
    case 'NOT_ACTIVATED':
      return 'Tài khoản này chưa kích hoạt. Vào tab "Vào ca" để kích hoạt lần đầu.';
    case 'FORBIDDEN':
      return 'Chỉ Quản lý/Admin mới đặt lại được mật khẩu. Hãy nhờ Quản lý đăng nhập và đặt lại giúp.';
    case 'UNAUTHENTICATED':
      return 'Phiên đăng nhập hệ thống đã hết. Hãy đăng nhập lại ứng dụng.';
    default:
      return `Không thực hiện được (${res.code || 'lỗi không xác định'}).`;
  }
};
