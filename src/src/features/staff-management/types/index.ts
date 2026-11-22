export interface IStaff {
  id: string;
  full_name: string;
  employee_code?: string;
  role: string;
  department_id?: string;
  status: 'active' | 'inactive' | 'on_leave';
  created_at?: string;
}