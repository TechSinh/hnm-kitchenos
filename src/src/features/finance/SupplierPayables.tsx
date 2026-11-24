import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function SupplierPayables() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.from('supplier_payables').select('*').order('created_at', { ascending: false });
      if (data) setData(data);
    };
    fetchData();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Công Nợ Nhà Cung Cấp</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left">Mã PO</th>
              <th className="px-4 py-2 text-left">Mã NCC</th>
              <th className="px-4 py-2 text-left">Số Tiền</th>
              <th className="px-4 py-2 text-left">Trạng Thái</th>
              <th className="px-4 py-2 text-left">Trạng Thái Giá</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.payable_id} className="border-t">
                <td className="px-4 py-2">{item.po_id}</td>
                <td className="px-4 py-2">{item.supplier_id}</td>
                <td className="px-4 py-2">{item.amount?.toLocaleString('vi-VN')} đ</td>
                <td className="px-4 py-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${item.status === 'OPEN' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                    {item.status}
                  </span>
                </td>
                <td className="px-4 py-2">{item.price_check_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}