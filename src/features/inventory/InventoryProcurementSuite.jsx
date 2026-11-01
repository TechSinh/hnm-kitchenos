import React, { useState, useEffect, useMemo } from 'react';
import { Box, Truck, ShieldCheck, AlertTriangle, Search, Plus, CheckCircle, FileText, Scale, TrendingUp, X, PackageX, RefreshCw, MapPin, ClipboardList, Calculator } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const formatMoney = (val) => Math.round(val || 0).toLocaleString('vi-VN') + ' đ';
const formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
};
const getDaysLeft = (expiryStr) => Math.ceil((new Date(expiryStr) - new Date()) / (1000 * 60 * 60 * 24));

export default function InventoryProcurementSuite() {
  const [activeTab, setActiveTab] = useState('PROCUREMENT');
  const [loading, setLoading] = useState(true);
  
  const [pos, setPos] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showInspectModal, setShowInspectModal] = useState(null);
  const [isCreatePOOpen, setIsCreatePOOpen] = useState(false);
  const [newPO, setNewPO] = useState({ supplier_id: '', id: '' });

  const fetchData = async () => {
    setLoading(true);
    const [resPos, resInv, resSup] = await Promise.all([
      supabase.from('purchase_orders').select('*'),
      supabase.from('inventory_batches').select('*'),
      supabase.from('suppliers').select('*')
    ]);
    if (!resPos.error) setPos(resPos.data);
    if (!resInv.error) setInventory(resInv.data);
    if (!resSup.error) setSuppliers(resSup.data);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  // Tạo PO mới
  const handleCreatePO = async () => {
    if (!newPO.supplier_id || !newPO.id) return alert('Nhập mã PO và chọn NCC');
    await supabase.from('purchase_orders').insert([{ id: newPO.id, supplier_id: newPO.supplier_id, status: 'PENDING_RECEIPT', total_amount: 0 }]);
    setIsCreatePOOpen(false);
    fetchData();
  };

  // Cập nhật trạng thái PO (Kiểm định xong -> COMPLETED)
  const handleInspect = async () => {
    await supabase.from('purchase_orders').update({ status: 'COMPLETED' }).eq('id', showInspectModal.id);
    setShowInspectModal(null);
    fetchData();
  };

  const kpis = useMemo(() => {
    const pendingValue = pos.filter(p => p.status === 'PENDING_RECEIPT').length; // Số lượng PO chờ
    const totalInvValue = inventory.reduce((sum, item) => sum + (item.qty * item.cost), 0);
    const danger = inventory.filter(i => getDaysLeft(i.expiry_date) <= 3).length;
    return { pendingValue, totalInvValue, danger };
  }, [pos, inventory]);

  // Render functions... (Tương tự các tab cũ nhưng map data từ state)
  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      {/* KPI Header */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">PO chờ kiểm định</span>
           <div className="text-2xl font-bold text-slate-800">{kpis.pendingValue} <span className="text-sm font-normal">đơn</span></div>
        </div>
        <div className="bg-white rounded-xl border p-4 shadow-sm">
           <span className="text-xs font-bold text-slate-500 uppercase">Giá trị tồn kho</span>
           <div className="text-xl font-bold text-blue-600">{formatMoney(kpis.totalInvValue)}</div>
        </div>
        <div className="bg-red-50 rounded-xl border border-red-200 p-4 shadow-sm">
           <span className="text-xs font-bold text-red-600 uppercase">Hàng cận Date</span>
           <div className="text-2xl font-bold text-red-700">{kpis.danger} <span className="text-sm font-normal">mặt hàng</span></div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-300 mb-6 space-x-1">
        {['PROCUREMENT', 'INSPECTION', 'INVENTORY'].map(t => (
          <button key={t} onClick={() => setActiveTab(t)} className={`px-5 py-3 text-sm font-bold border-b-2 transition ${activeTab === t ? 'border-blue-600 text-blue-600 bg-blue-50' : 'text-slate-500 hover:bg-slate-100'}`}>
            {t === 'PROCUREMENT' ? 'Thu mua & Báo giá' : t === 'INSPECTION' ? 'Kiểm định Cổng B1' : 'Tồn kho & Cận Date'}
          </button>
        ))}
      </div>

      {/* TAB 1 & 2: PO List */}
      {activeTab !== 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4">
          <div className="flex justify-between mb-4">
            <h3 className="font-bold text-lg text-slate-800">Danh sách Đơn hàng (PO)</h3>
            <button onClick={() => setIsCreatePOOpen(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold flex gap-1"><Plus className="w-4 h-4"/> Tạo PO</button>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mã PO</th><th className="p-3">NCC</th><th className="p-3 text-center">Trạng thái</th><th className="p-3 text-right">Thao tác</th></tr></thead>
            <tbody className="divide-y">
              {pos.map(p => {
                const sup = suppliers.find(s => s.supplier_id === p.supplier_id);
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-800">{p.id}</td>
                    <td className="p-3 text-slate-600">{sup?.supplier_name || 'Không xác định'}</td>
                    <td className="p-3 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${p.status === 'PENDING_RECEIPT' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>{p.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      {p.status === 'PENDING_RECEIPT' && activeTab === 'INSPECTION' && (
                        <button onClick={() => setShowInspectModal(p)} className="px-3 py-1 bg-emerald-100 text-emerald-700 font-bold rounded text-xs flex gap-1 ml-auto"><Scale className="w-3 h-3"/> Cân & Kiểm định</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: INVENTORY (Tồn kho) */}
      {activeTab === 'INVENTORY' && (
        <div className="bg-white rounded-xl border shadow-sm p-4 overflow-x-auto">
           <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b"><tr><th className="p-3">Mặt hàng</th><th className="p-3">Kho</th><th className="p-3 text-right">Tồn</th><th className="p-3">Hạn sử dụng</th></tr></thead>
            <tbody className="divide-y">
              {inventory.map(i => {
                 const daysLeft = getDaysLeft(i.expiry_date);
                 return (
                  <tr key={i.id} className="hover:bg-slate-50">
                    <td className="p-3"><div className="font-bold">{i.name}</div><div className="text-xs font-mono">{i.batch_code}</div></td>
                    <td className="p-3"><span className="px-2 py-1 bg-slate-100 rounded text-xs font-bold">{i.warehouse}</span></td>
                    <td className="p-3 text-right font-bold">{i.qty} {i.unit}</td>
                    <td className="p-3">
                      <span className={`px-2 py-1 rounded border text-xs font-bold ${daysLeft <= 3 ? 'bg-red-50 text-red-600' : daysLeft <= 7 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                        {formatDate(i.expiry_date)} ({daysLeft} ngày)
                      </span>
                    </td>
                  </tr>
                 )
              })}
            </tbody>
           </table>
        </div>
      )}

      {/* MODALS */}
      {showInspectModal && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Kiểm định: {showInspectModal.id}</h3>
            <input type="number" placeholder="Cân thực tế (kg)" className="w-full border p-2 rounded mb-3" />
            <textarea placeholder="Lỗi hỏng, héo úa..." className="w-full border p-2 rounded mb-4" rows="2"></textarea>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowInspectModal(null)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleInspect} className="px-4 py-2 bg-emerald-600 text-white rounded font-bold">Nhập Kho</button>
            </div>
          </div>
        </div>
      )}

      {isCreatePOOpen && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl w-full max-w-md p-5 shadow-2xl">
            <h3 className="font-bold mb-4 text-lg">Tạo Đơn PO Mới</h3>
            <input type="text" placeholder="Mã PO (VD: PO-231105)" value={newPO.id} onChange={e => setNewPO({...newPO, id: e.target.value})} className="w-full border p-2 rounded mb-3" />
            <select value={newPO.supplier_id} onChange={e => setNewPO({...newPO, supplier_id: e.target.value})} className="w-full border p-2 rounded mb-4">
              <option value="">-- Chọn NCC --</option>
              {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
            </select>
            <div className="flex justify-end gap-2">
              <button onClick={() => setIsCreatePOOpen(false)} className="px-4 py-2 border rounded font-bold">Hủy</button>
              <button onClick={handleCreatePO} className="px-4 py-2 bg-blue-600 text-white rounded font-bold">Lưu</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}