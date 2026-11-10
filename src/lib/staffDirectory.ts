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

export async function syncStaffToProfiles(staffRows?: StaffRow[]) {
  let sourceRows = staffRows;
  if (!sourceRows) {
    const { data, error } = await supabase.from('staff').select('*');
    if (error) throw error;
    sourceRows = data || [];
  }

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

export async function loadCanonicalStaff() {
  // Giữ nguyên phần này
  const { data: staffRows, error } = await supabase.from('staff').select('*');
  if (error) throw error;

  const activeStaff = (staffRows || []).filter((staff) => isActive(staff.status));

  const { data: profiles, error: profileError } = await supabase
    .from('hnm_staff_profiles')
    .select('id, full_name, employee_code, department, job_title, base_salary, status');

  if (profileError) {
    console.error('Không thể tải hnm_staff_profiles:', profileError);
    return activeStaff.map((staff) => ({
      id: staff.id,
      full_name: staff.full_name,
      employee_code: staff.staff_code,
      department: staff.position || '',
      job_title: staff.position || '',
      base_salary: Number(staff.base_salary ?? staff.net_income ?? 0),
      status: 'Active'
    }));
  }

  const profilesByCode = new Map(
    (profiles || []).map((profile) => [normalizeCode(profile.employee_code), profile])
  );

  return activeStaff.map((staff) => {
    const profile = profilesByCode.get(normalizeCode(staff.staff_code));
    return profile ? {
      ...profile,
      full_name: staff.full_name,
      employee_code: staff.staff_code,
      department: staff.position || profile.department,
      job_title: staff.position || profile.job_title,
      base_salary: Number(staff.base_salary ?? staff.net_income ?? profile.base_salary ?? 0)
    } : {
      id: staff.id,
      full_name: staff.full_name,
      employee_code: staff.staff_code,
      department: staff.position || '',
      job_title: staff.position || '',
      base_salary: Number(staff.base_salary ?? staff.net_income ?? 0),
      status: 'Active'
    };
  });
}