export interface IStaff {
  employee_id: string;
  full_name: string;
  department_id: string;
  position_title: string;
  contract_type: string;
  health_cert_expiry_date: string;
  food_safety_cert_expiry_date: string;
  status: string | null;
  is_standalone_approved: boolean | null;
}