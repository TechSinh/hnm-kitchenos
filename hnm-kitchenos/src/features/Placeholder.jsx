import { Construction } from 'lucide-react';

export default function Placeholder() {
  return (
    <div className="flex flex-col items-center justify-center h-[70vh] text-center">
      <div className="bg-amber-100 p-6 rounded-full mb-6">
        <Construction size={64} className="text-amber-600" />
      </div>
      <h1 className="text-3xl font-bold text-slate-800 mb-2">Tính năng đang phát triển</h1>
      <p className="text-slate-500 max-w-md">
        Phân hệ này đang được lập trình. Vui lòng quay lại sau hoặc chọn một mục khác trên thanh Menu bên trái.
      </p>
    </div>
  );
}