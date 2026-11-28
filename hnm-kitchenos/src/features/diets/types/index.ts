export interface Diet {
  id: string;
  diet_code: string;
  diet_name: string;
  description: string | null;
  status: string | null;
  department_id: string | null;
  created_at: string;
}

export type DietFormValues = Omit<Diet, 'id' | 'created_at'>;