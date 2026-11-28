export interface Department {
  id: string;
  department_code: string;
  department_name: string;
  building: string | null;
  floor: string | null;
  head_nurse: string | null;
  phone: string | null;
  created_at: string;
}

export type DepartmentFormValues = Omit<Department, 'id' | 'created_at'>;