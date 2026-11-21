import { supabase } from '../../../lib/supabase'; 
import { Diet, DietFormValues } from '../../../types';

export const fetchDiets = async (): Promise<Diet[]> => {
  const { data, error } = await supabase
    .from('hnm_diets')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data || [];
};

export const createDiet = async (payload: DietFormValues): Promise<Diet> => {
  const { data, error } = await supabase
    .from('hnm_diets')
    .insert([payload])
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const updateDiet = async ({ id, ...payload }: Partial<Diet> & { id: string }): Promise<Diet> => {
  const { data, error } = await supabase
    .from('hnm_diets')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
};

export const deleteDiet = async (id: string): Promise<void> => {
  const { error } = await supabase
    .from('hnm_diets')
    .delete()
    .eq('id', id);

  if (error) throw new Error(error.message);
};
