import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';

export function useDashboardStats(range = 'today') {
  return useQuery({
    queryKey: ['dashboard-stats-v2', range], // 🟢 Thêm range vào key để React Query tự fetch lại khi đổi bộ lọc
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_dashboard_stats_v2', { p_range: range });
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });
}