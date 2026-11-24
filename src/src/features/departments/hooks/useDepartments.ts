import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createDepartment, deleteDepartment, fetchDepartments, updateDepartment } from '../api/departmentApi';

const QUERY_KEY = 'departments';

export const useDepartments = () => {
  const queryClient = useQueryClient();

  const handleError = (error: any, action: string) => {
    const message = typeof error === 'string' ? error : error?.message || 'Đã có lỗi xảy ra';
    toast.error(`${action} thất bại: ${String(message)}`);
  };

  const { data: departments = [], isLoading, isError } = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchDepartments,
  });

  const createMutation = useMutation({
    mutationFn: createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Thêm khoa phòng thành công!');
    },
    onError: (error) => handleError(error, 'Thêm khoa phòng'),
  });

  const updateMutation = useMutation({
    mutationFn: updateDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Cập nhật khoa phòng thành công!');
    },
    onError: (error) => handleError(error, 'Cập nhật khoa phòng'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Xóa khoa phòng thành công!');
    },
    onError: (error) => handleError(error, 'Xóa khoa phòng'),
  });

  return {
    departments,
    isLoading,
    isError,
    createDepartment: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateDepartment: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteDepartment: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
};