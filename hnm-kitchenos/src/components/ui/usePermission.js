import { useAuth } from '../../contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../../lib/supabase';

export const usePermission = () => {
  const { role, user } = useAuth();

  // Lấy danh sách quyền của Role hiện tại
  const { data: permissions = [], isLoading } = useQuery({
    queryKey: ['permissions', role],
    queryFn: async () => {
      if (!role) return [];
      const { data, error } = await supabase
        .from('role_permissions')
        .select('*')
        .eq('role', role.toUpperCase());
      if (error) throw error;
      return data || [];
    },
    enabled: !!role && !!user,
  });

  // Hàm kiểm tra quyền: check('STAFF', 'write')
  const check = (module, action = 'read') => {
    if (role?.toUpperCase() === 'ADMIN') return true; // Admin luôn có toàn quyền
    const perm = permissions.find(p => p.module === module || p.module === 'ALL');
    if (!perm) return false;
    
    if (action === 'read') return perm.can_read;
    if (action === 'write') return perm.can_write;
    if (action === 'delete') return perm.can_delete;
    return false;
  };

  return { check, isLoading, permissions };
};
