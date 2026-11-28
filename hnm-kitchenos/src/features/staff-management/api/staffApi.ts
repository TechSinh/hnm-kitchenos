import { supabase } from '../../../lib/supabase';
import { IStaff } from '../types';

export const staffApi = {
  fetchStaff: async (): Promise<IStaff[]> => {
    const { data, error } = await supabase
      .from('hnm_employees')
      .select(
        'employee_id, full_name, department_id, position_title, contract_type, health_cert_expiry_date, food_safety_cert_expiry_date, status, is_standalone_approved'
      )
      .order('full_name', { ascending: true });

    if (error) throw new Error(error.message);
    return (data || []) as IStaff[];
  },
};