import { supabase } from './supabase';

type StaffRow = {
  id: string;
  staff_code: string;
  full_name: string;
  position: string | null;
  base_salary: number | null;
  net_income: number | null;
  status: string | null;
};

const normalizeCode = (value: unknown) =>
  String(value || '').trim().toUpperCase();

const isActive = (status: unknown) => {
  const value = String(status || 'Active').trim().toUpperCase();
  return ['', 'ACTIVE', 'ĐANG LÀM VIỆC', 'ĐANG HOẠT ĐỘNG'].includes(value);
};

export async function syncStaffToProfiles(sourceRows: StaffRow[]) {

  // Chuẩn bị dữ liệu mảng JSON để gửi xuống RPC
  const payloads = sourceRows.map((staff) => ({
    employee_code: normalizeCode(staff.staff_code),
    full_name: staff.full_name,
    department: staff.position || null,
    job_title: staff.position || null,
    base_salary: Number(staff.base_salary ?? staff.net_income ?? 0),
    status: isActive(staff.status) ? 'Active' : 'Inactive'
  })).filter(item => item.employee_code); // Bỏ qua nếu không có mã

  if (payloads.length === 0) return;

  // Gọi RPC đồng bộ 1 lần duy nhất (Thay vì vòng lặp Insert/Update)
  const { error } = await supabase.rpc('sync_staff_profiles', {
    staff_data: payloads
  });

  if (error) throw error;
}
