import React, { useState, useEffect } from 'react';
import { Calculator, Calendar, CheckCircle, Save, AlertTriangle, Truck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';

export default function POAutoCalculator() {
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState([]);
  
  // State cho việc tạo PO
  const [suppliers, setSuppliers] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [selectedItems, setSelectedItems] = useState({}); // Lưu các món được tick chọn

  // Lấy danh sách NCC
  useEffect(() => {
    const fetchSuppliers = async () => {
      const { data: supData } = await supabase.from('suppliers').select('supplier_id, supplier_name').eq('status', 'ACTIVE');
      setSuppliers(supData || []);
    };
    fetchSuppliers();
  }, []);

  // Tính toán nhu cầu
  const handleCalculate = async () => {
    setLoading(true);
    setError(null);
    setSelectedItems({}); // Reset lại lựa chọn
    
    try {
      const { data: rpcData, error: rpcError } = await supabase.rpc('calculate_po_demand', { p_date: date });
      if (rpcError) throw rpcError;
      
      setData(rpcData || []);
      
      // Mặc định tick chọn tất cả các món cần mua
      const initialSelected = {};
      (rpcData || []).forEach((item, idx) => {
        initialSelected[idx] = true;
      });
      setSelectedItems(initialSelected);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Tính tổng tiền các món được chọn
  const totalAmount = data.reduce((sum, item, idx) => {
    if (selectedItems[idx]) {
      return sum + (item.to_buy_qty * item.unit_price);
    }
    return sum;
  }, 0);

  const handleToggleItem = (idx) => {
    setSelectedItems(prev => ({ ...prev, [idx]: !prev[idx] }));
  };

  // Tạo Đơn mua hàng
  const handleCreatePO = async () => {
    if (!selectedSupplier) return toast.warning('Vui lòng chọn Nhà cung cấp!');
    const itemsToBuy = data.filter((_, idx) => selectedItems[idx]);
    if (itemsToBuy.length === 0) return toast.warning('Vui lòng chọn ít nhất 1 nguyên liệu!');

    setIsCreating(true);
    try {
      const poCode = `PO-AUTO-${Date.now().toString().slice(-6)}`;
      
      // 1. Tạo header PO
      const { data: poData, error: poError } = await supabase.from('purchase_orders').insert([{
        po_code: poCode,
        supplier_id: selectedSupplier,
        order_date: date,
        notes: `Hệ thống tự động tạo từ kế hoạch ngày ${date}`,
        total_amount: totalAmount,
        status: 'DRAFT' // Trạng thái nháp, chờ duyệt
      }]).select().single();
      
      if (poError) throw poError;

      // 2. Tạo chi tiết PO
      const detailsPayload = itemsToBuy.map(item => ({
        po_id: poData.po_id,
        ingredient_id: item.ingredient_id,
        quantity: item.to_buy_qty,
        unit: item.unit,
        unit_price: item.unit_price,
        total_price: item.to_buy_qty * item.unit_price
      }));

      const { error: detailError } = await supabase.from('purchase_order_details').insert(detailsPayload);
      if (detailError) throw detailError;

      toast.success('Tạo Đơn mua hàng nháp thành công!');
      setData([]); // Xóa bảng sau khi tạo
      
    } catch (err) {
      toast.error('Lỗi tạo PO: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-6xl mx-auto space-y-6">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <Calculator className="w-7 h-7 text-blue-600" /> Tự động tính Nhu cầu Mua hàng
              </h1>
              <p className="text-slate-500 mt-1 text-sm">Dựa trên Kế hoạch nấu & Định mức BOM để đề xuất số lượng cần mua</p>
            </div>
            
            <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-sm">
              <Calendar size={18} className="text-slate-400 ml-2" />
              <input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                className="font-bold text-slate-700 outline-none bg-transparent py-1"
              />
              <button onClick={handleCalculate} disabled={loading} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 disabled:opacity-50 transition ml-2">
                Tính toán
              </button>
            </div>
          </div>

          {loading && <LoadingState rows={4} variant="row" label="Đang tính toán nhu cầu..." className="mt-8 bg-white p-6 rounded-xl border" />}

          {error && (
            <div className="mt-8">
              <ErrorState title="Lỗi tính toán" message={error} onRetry={handleCalculate} />
            </div>
          )}

          {!loading && !error && data.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6 animate-fadeIn">
              <div className="p-4 border-b bg-slate-50 flex items-center justify-between">
                <h2 className="font-bold text-slate-800">Danh sách Nguyên liệu cần mua</h2>
                <p className="text-sm text-slate-500">Đã tự động cộng hao hụt & trừ tồn kho</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="bg-slate-100 text-slate-600 border-b">
                    <tr>
                      <th className="p-3 text-center w-12"><input type="checkbox" checked={Object.values(selectedItems).every(Boolean)} onChange={(e) => {
                        const checked = e.target.checked;
                        const newSelected = {};
                        data.forEach((_, idx) => newSelected[idx] = checked);
                        setSelectedItems(newSelected);
                      }} /></th>
                      <th className="p-3 font-semibold">Tên NVL</th>
                      <th className="p-3 font-semibold text-right">Tồn kho</th>
                      <th className="p-3 font-semibold text-right">Cần nấu (đã +HH)</th>
                      <th className="p-3 font-semibold text-right text-rose-600">Cần mua</th>
                      <th className="p-3 font-semibold text-right">Đơn giá</th>
                      <th className="p-3 font-semibold text-right">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.map((item, idx) => (
                      <tr key={idx} className={`hover:bg-slate-50 transition ${selectedItems[idx] ? 'bg-blue-50/30' : ''}`}>
                        <td className="p-3 text-center">
                          <input type="checkbox" checked={!!selectedItems[idx]} onChange={() => handleToggleItem(idx)} />
                        </td>
                        <td className="p-3 font-bold text-slate-800">{item.ingredient_name}</td>
                        <td className="p-3 text-right font-semibold text-slate-500">{item.current_stock} {item.unit}</td>
                        <td className="p-3 text-right font-semibold text-slate-700">{item.required_qty} {item.unit}</td>
                        <td className="p-3 text-right font-bold text-rose-600 text-lg">{item.to_buy_qty} {item.unit}</td>
                        <td className="p-3 text-right text-slate-600">{formatMoney(item.unit_price)}</td>
                        <td className="p-3 text-right font-bold text-emerald-600">{formatMoney(item.to_buy_qty * item.unit_price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* FOOTER TẠO PO */}
              <div className="p-4 border-t bg-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
                <div className="flex items-center gap-3 w-full md:w-auto">
                  <Truck className="text-slate-400" />
                  <select 
                    value={selectedSupplier} 
                    onChange={(e) => setSelectedSupplier(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-semibold bg-white outline-none focus:ring-2 focus:ring-blue-100 min-w-[250px]"
                  >
                    <option value="">-- Chọn Nhà cung cấp --</option>
                    {suppliers.map(s => (
                      <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                  <div className="text-right">
                    <p className="text-xs text-slate-500 font-bold uppercase">Tổng tiền dự kiến</p>
                    <p className="text-2xl font-black text-blue-600">{formatMoney(totalAmount)}</p>
                  </div>
                  <button 
                    onClick={handleCreatePO} 
                    disabled={isCreating || !selectedSupplier || totalAmount === 0}
                    className="px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 transition shadow-lg shadow-blue-200 flex items-center gap-2"
                  >
                    {isCreating ? 'Đang tạo...' : <><Save size={18}/> Tạo Đơn PO Nháp</>}
                  </button>
                </div>
              </div>
            </div>
          )}

          {!loading && !error && data.length === 0 && (
            <div className="mt-8">
              <EmptyState 
                icon={CheckCircle} 
                title="Kho đủ nguyên liệu" 
                description="Dựa trên kế hoạch nấu ngày hôm nay, tồn kho hiện tại đã đủ để đáp ứng. Không cần mua thêm!" 
                action={{ label: 'Chọn ngày khác', onClick: () => document.querySelector('input[type="date"]').showPicker() }}
              />
            </div>
          )}

        </div>
      </div>
    </ErrorBoundary>
  );
}