import React, { useState, useEffect } from 'react';
import { Package, ChefHat, AlertTriangle, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

export default function InventoryDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const { data: res, error } = await supabase.rpc('fn_get_inventory_dashboard');
      if (error) throw error;
      setData(res);
    } catch (err) {
      toast.error('Lỗi tải dashboard: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchDashboard(); }, []);

  if (loading) return <div className="p-10 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-blue-600"/></div>;
  if (!data) return <div className="p-10 text-center text-slate-500">Không có dữ liệu.</div>;

  return (
    <div className="p-6 bg-slate-50 min-h-screen font-sans">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Package className="text-blue-600 w-7 h-7"/> Tổng Quan Kho & Bếp
        </h1>
        <p className="text-slate-500 text-sm mt-1">Bức tranh toàn cảnh về hoạt động Kho và Chi phí Bếp</p>
      </div>

      {/* KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Tổng Giá Trị Tồn Kho</p>
              <p className="text-2xl font-black text-blue-600 mt-1">{Number(data.total_stock_value).toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Package className="w-5 h-5"/></div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Chi Phí Bếp Tháng Này</p>
              <p className="text-2xl font-black text-orange-600 mt-1">{Number(data.total_kitchen_cost).toLocaleString('vi-VN')} đ</p>
            </div>
            <div className="p-2 bg-orange-50 text-orange-600 rounded-lg"><ChefHat className="w-5 h-5"/></div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">NVL Sắp Hết</p>
              <p className="text-2xl font-black text-amber-600 mt-1">{data.low_stock_count} <span className="text-sm font-normal">mặt hàng</span></p>
            </div>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg"><AlertTriangle className="w-5 h-5"/></div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-bold text-slate-500 uppercase">Lô Sắp Hết Hạn (30 Ngày)</p>
              <p className="text-2xl font-black text-rose-600 mt-1">{data.expiring_count} <span className="text-sm font-normal">lô</span></p>
            </div>
            <div className="p-2 bg-rose-50 text-rose-600 rounded-lg"><AlertCircle className="w-5 h-5"/></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CẢNH BÁO TỒN KHO THẤP */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-amber-50 flex justify-between items-center">
            <h3 className="font-bold text-amber-800 flex items-center gap-2"><AlertTriangle className="w-5 h-5"/> Top NVL Sắp Hết (Cần nhập thêm)</h3>
            <Link to="/po-auto" className="text-xs font-bold text-amber-600 hover:text-amber-800 flex items-center gap-1">Tạo PO <ArrowRight className="w-3 h-3"/></Link>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="p-3">Nguyên liệu</th><th className="p-3 text-center">Tồn hiện tại</th><th className="p-3 text-center">Định mức Min</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.low_stock_list.length === 0 ? (
                <tr><td colSpan="3" className="p-6 text-center text-slate-500">Kho đang đủ hàng.</td></tr>
              ) : data.low_stock_list.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-3 font-medium text-slate-800">{item.item_name}</td>
                  <td className="p-3 text-center font-bold text-rose-600">{item.stock_quantity} {item.unit}</td>
                  <td className="p-3 text-center text-slate-500">{item.min_stock_level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* CẢNH BÁO HẾT HẠN */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b bg-rose-50 flex justify-between items-center">
            <h3 className="font-bold text-rose-800 flex items-center gap-2"><AlertCircle className="w-5 h-5"/> Lô Hàng Sắp Hết Hạn</h3>
            <Link to="/expiry" className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1">Xem tất cả <ArrowRight className="w-3 h-3"/></Link>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="p-3">Nguyên liệu</th><th className="p-3">Mã Lô</th><th className="p-3 text-center">Số lượng</th><th className="p-3 text-right">Hạn sử dụng</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.expiring_list.length === 0 ? (
                <tr><td colSpan="4" className="p-6 text-center text-slate-500">Không có lô nào sắp hết hạn.</td></tr>
              ) : data.expiring_list.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="p-3 font-medium text-slate-800">{item.item_name}</td>
                  <td className="p-3 text-xs font-mono text-slate-500">{item.batch_code}</td>
                  <td className="p-3 text-center font-bold text-blue-600">{item.qty} {item.unit}</td>
                  <td className="p-3 text-right font-bold text-rose-600">{new Date(item.expiry_date).toLocaleDateString('vi-VN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}