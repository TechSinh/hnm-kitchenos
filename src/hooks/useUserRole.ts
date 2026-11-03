import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { UserRole } from '@/types/document';

export function useUserRole() {
  const [role, setRole] = useState<UserRole>('VIEWER');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRole() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setLoading(false);
        return;
      }

      // Gọi hàm RPC để lấy quyền (Bỏ qua RLS)
      const { data, error } = await supabase.rpc('get_user_role', {
        p_user_id: session.user.id
      });

      if (error) {
        console.error("Lỗi lấy quyền:", error);
      } else if (data) {
        setRole(data as UserRole);
      }
      
      setLoading(false);
    }
    fetchRole();
  }, []);

  return { role, loading };
}