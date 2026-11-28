import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { createDiet, deleteDiet, fetchDiets, updateDiet } from '../api/dietApi';
import { fetchDepartments } from '../../departments/api/departmentApi';

const QUERY_KEY = 'diets';
const DEPT_QUERY_KEY = 'departments';

export const useDiets = () => {
  const queryClient = useQueryClient();

  const handleError = (error: any, action: string) => {
    const message = typeof error === 'string' ? error : error?.message || 'Đã có lỗi xảy ra';
    toast.error(`${action} thất bại: ${String(message)}`);
  };

  // Lấy danh sách chế độ ăn
  const { data: diets = [], isLoading, isError } = useQuery({
    queryKey: [QUERY_KEY],
    queryFn: fetchDiets,
  });

  // Lấy danh sách khoa phòng (để đổ vào dropdown)
  const { data: departments = [] } = useQuery({
    queryKey: [DEPT_QUERY_KEY],
    queryFn: fetchDepartments,
  });

  const createMutation = useMutation({
    mutationFn: createDiet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Thêm chế độ ăn thành công!');
    },
    onError: (error) => handleError(error, 'Thêm chế độ ăn'),
  });

  const updateMutation = useMutation({
    mutationFn: updateDiet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Cập nhật chế độ ăn thành công!');
    },
    onError: (error) => handleError(error, 'Cập nhật chế độ ăn'),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteDiet,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY] });
      toast.success('Xóa chế độ ăn thành công!');
    },
    onError: (error) => handleError(error, 'Xóa chế độ ăn'),
  });

  return {
    diets,
    departments,
    isLoading,
    isError,
    createDiet: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateDiet: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    deleteDiet: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
};