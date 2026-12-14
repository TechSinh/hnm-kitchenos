import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useDepartments } from '../hooks/useDepartments';
import DepartmentTable from '../components/DepartmentTable';
import DepartmentFormModal from '../components/DepartmentFormModal';
import { Department } from '../types';
import { confirmAction } from '../../../components/ui/ConfirmDialog';

// 🟢 DÙNG EXPORT DEFAULT
export default function DepartmentsPage() {
  const { departments, isLoading, createDepartment, isCreating, updateDepartment, isUpdating, deleteDepartment } = useDepartments();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Department | null>(null);

  const filteredData = departments.filter(item => {
    const search = searchTerm.toLowerCase();
    const code = item.department_code ? String(item.department_code).toLowerCase() : '';
    const name = item.department_name ? String(item.department_name).toLowerCase() : '';
    const nurse = item.head_nurse ? String(item.head_nurse).toLowerCase() : '';
    return code.includes(search) || name.includes(search) || nurse.includes(search);
  });

  const handleOpenModal = (item?: Department) => {
    setEditingItem(item || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSubmit = async (formData: any) => {
    try {
      if (editingItem) {
        await updateDepartment({ id: editingItem.id, ...formData });
      } else {
        await createDepartment(formData);
      }
      handleCloseModal();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (item: Department) => {
    if ((await confirmAction(`Bạn có chắc chắn muốn xóa ${item.department_name || 'khoa phòng này'}?`))) {
      await deleteDepartment(item.id);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Khoa Phòng</h1>
          <p className="text-sm text-gray-500 mt-1">Danh sách các khoa phòng trong bệnh viện</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="max-md:min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Thêm Khoa Phòng
        </button>
      </div>

      <div className="relative max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Tìm theo mã, tên khoa..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">Đang tải dữ liệu...</div>
      ) : (
        <DepartmentTable 
          data={filteredData} 
          onEdit={handleOpenModal} 
          onDelete={handleDelete} 
        />
      )}

      <DepartmentFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        initialData={editingItem}
        isSubmitting={isCreating || isUpdating}
      />
    </div>
  );
}

