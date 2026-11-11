import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useDiets } from '../hooks/useDiets';
import DietTable from '../components/DietTable';
import DietFormModal from '../components/DietFormModal';
import { Diet } from '../types';

export default function DietsPage() {
  const { diets, departments, isLoading, createDiet, isCreating, updateDiet, isUpdating, deleteDiet } = useDiets();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Diet | null>(null);

  const filteredData = diets.filter(item => {
    const search = searchTerm.toLowerCase();
    const code = item.diet_code ? String(item.diet_code).toLowerCase() : '';
    const name = item.diet_name ? String(item.diet_name).toLowerCase() : '';
    return code.includes(search) || name.includes(search);
  });

  const handleOpenModal = (item?: Diet) => {
    setEditingItem(item || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
  };

  const handleSubmit = async (formData: any) => {
    try {
      const payload = { ...formData, department_id: formData.department_id || null };
      if (editingItem) {
        await updateDiet({ id: editingItem.id, ...payload });
      } else {
        await createDiet(payload);
      }
      handleCloseModal();
    } catch (error) {
      console.error(error);
    }
  };

  const handleDelete = async (item: Diet) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa ${item.diet_name || 'chế độ ăn này'}?`)) {
      await deleteDiet(item.id);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý Chế độ ăn Bệnh lý</h1>
          <p className="text-sm text-gray-500 mt-1">Danh mục các chế độ ăn kiêng, ăn mặn, ăn nhạt...</p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Thêm Chế Độ Ăn
        </button>
      </div>

      <div className="relative max-w-md">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Tìm theo mã hoặc tên chế độ ăn..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="block w-full rounded-lg border border-gray-300 py-2 pl-10 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">Đang tải dữ liệu...</div>
      ) : (
        <DietTable 
          data={filteredData} 
          departments={departments}
          onEdit={handleOpenModal} 
          onDelete={handleDelete} 
        />
      )}

      <DietFormModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSubmit={handleSubmit}
        initialData={editingItem}
        isSubmitting={isCreating || isUpdating}
        departments={departments}
      />
    </div>
  );
}