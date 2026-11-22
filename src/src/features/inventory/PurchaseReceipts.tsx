import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function PurchaseReceipts() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      const { data } = await supabase.from('hnm_purchase_receipts').select('*').order('created_at', { ascending: false });
      if (data) setData(data);
    };
    fetchData();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Phiếu Nhận Hàng</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-4 py-2 text-left">Mã Phiếu</th>
              <th className="px-4 py-2 text-left">Mã NCC</th>
              <th className="px-4 py-2 text-left">Tổng Tiền</th>
              <th className="px-4 py-2 text-left">Ngày Nhận</th>
            </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.receipt_id} className="border-t">
                <td className="px-4 py-2">{item.receipt_code}</td>
                <td className="px-4 py-2">{item.supplier_id}</td>
                <td className="px-4 py-2">{item.total_amount?.toLocaleString('vi-VN')} đ</td>
                <td className="px-4 py-2">{item.receipt_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}