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

type ProfilePayload = {
  full_name: string;
  employee_code: string;
  department: string | null;
  job_title: string | null;
  base_salary: number;
  status: string;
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
  const payloadByCode = new Map<string, ProfilePayload>();

  sourceRows.forEach((staff) => {
    const employeeCode = normalizeCode(staff.staff_code);
    if (!employeeCode) return;

    payloadByCode.set(employeeCode, {
      full_name: staff.full_name,
      employee_code: employeeCode,
      department: staff.position || null,
      job_title: staff.position || null,
      base_salary: Number(staff.base_salary ?? staff.net_income ?? 0),
      status: isActive(staff.status) ? 'Active' : 'Inactive'
    });
  });

  const codes = Array.from(payloadByCode.keys());
  if (codes.length === 0) return;

  const { data: existingProfiles, error: profileLookupError } = await supabase
    .from('hnm_staff_profiles')
    .select('id, employee_code')
    .in('employee_code', codes);
  if (profileLookupError) throw profileLookupError;

  const existingByCode = new Map(
    (existingProfiles || []).map((profile) => [
      normalizeCode(profile.employee_code),
      profile.id
    ])
  );

  for (const [code, payload] of payloadByCode) {
    const existingId = existingByCode.get(code);
    if (existingId) {
      const { data, error } = await supabase.from('hnm_staff_profiles').update(payload).eq('id', existingId).select('id').maybeSingle();
      if (error) throw error;
      if (!data) throw new Error(`Không cập nhật được hồ sơ ${code}: không tìm thấy hoặc không có quyền.`);
    } else {
      const { error } = await supabase.from('hnm_staff_profiles').insert(payload);
      if (error) throw error;
    }
  }
}

export async function loadCanonicalStaff() {
  const { data: staffRows, error } = await supabase
    .from('staff')
    .select('*');

  if (error) throw error;

  const activeStaff = (staffRows || []).filter((staff) =>
    isActive(staff.status)
  );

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
