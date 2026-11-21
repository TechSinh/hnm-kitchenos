import { supabase } from '../../../lib/supabase'; 
import { Department, DepartmentFormValues } from '../../../types';

export const fetchDepartments = async (): Promise<Department[]> => {
  const { data, error } = await supabase
    .from('hnm_departments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
};

export const createDepartment = async (payload: DepartmentFormValues): Promise<Department> => {
  const { data, error } = await supabase
    .from('hnm_departments')
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const updateDepartment = async ({ id, ...payload }: Partial<Department> & { id: string }): Promise<Department> => {
  const { data, error } = await supabase
    .from('hnm_departments')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const deleteDepartment = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('hnm_departments')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
};
