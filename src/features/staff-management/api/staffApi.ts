import { supabase } from '../../../lib/supabase'; // Đã chỉnh lại đường dẫn lùi 3 cấp chuẩn xác
import { IStaff } from '../../../types';

export const staffApi = {
  // Lấy danh sách nhân viên từ bảng chính hnm_employees
  fetchStaff: async (): Promise<IStaff[]> => {
    const { data, error } = await supabase
      .from('hnm_employees')
      .select('*')
      .order('full_name', { ascending: true });

    if (error) throw new Error(error.message);
    return data || [];
  },
};
