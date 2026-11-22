import { useQuery } from '@tanstack/react-query';
import { staffApi } from '../api/staffApi';

export const useStaff = () => {
  const query = useQuery({
    queryKey: ['staff-list'],
    queryFn: staffApi.fetchStaff,
    staleTime: 5 * 60 * 1000, // Cache dữ liệu 5 phút để chuyển tab không bị giật/tải lại
  });

  return {
    staffList: query.data || [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
};