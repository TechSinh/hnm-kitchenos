import React, { useState, useEffect, useMemo } from 'react';
import {
  ChefHat, Clock, ArrowRight, CheckCircle, PackageOpen,
  Truck, RefreshCw, X, Save, Layers, Loader2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner'; // Import thư viện Toast

const STATUS_FLOW = {
  PENDING: { label: 'Chờ sơ chế', color: 'bg-slate-100 border-slate-300', textColor: 'text-slate-600', next: 'PREPARING' },
  PREPARING: { label: 'Đang nấu', color: 'bg-amber-50 border-amber-300', textColor: 'text-amber-700', next: 'PACKAGED' },
  PACKAGED: { label: 'Đã đóng khay', color: 'bg-blue-50 border-blue-300', textColor: 'text-blue-700', next: 'DELIVERED' },
  DELIVERED: { label: 'Đã giao Tầng 2', color: 'bg-emerald-50 border-emerald-300', textColor: 'text-emerald-700', next: null },
};

export default function ProductionCommandCenter() {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modal Giao Hàng
  const [showDeliverModal, setShowDeliverModal] = useState(null); 
  const [deliverQty, setDeliverQty] = useState('');
  const [saving, setSaving] = useState(false);

  // Trạng thái loading cho từng nút hành động
  const [updatingId, setUpdatingId] = useState(null);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('production_batches')
        .select('*')
        .eq('batch_date', new Date().toISOString().split('T')[0])
        .order('deadline', { ascending: true });
      
      if (error) throw error;
      setBatches(data || []);
    } catch (err) {
      toast.error("Lỗi tải dữ liệu: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBatches(); }, []);

  // Tính toán Tiến độ tổng
  const summary = useMemo(() => {
    let phase1Total = 0, phase1Done = 0;
    let phase2Total = 0, phase2Done = 0;
    
    batches.forEach(b => {
      if (b.phase === 'PHASE_1') {
        phase1Total += b.target_qty;
        phase1Done += (b.delivered_qty || 0);
      } else {
        phase2Total += b.target_qty;
        phase2Done += (b.delivered_qty || 0);
      }
    });

    return { phase1Total, phase1Done, phase2Total, phase2Done };
  }, [batches]);

  // Hành động: Chuyển trạng thái
  const handleNextStatus = async (batch) => {
    const nextStatus = STATUS_FLOW[batch.status].next;
    if (!nextStatus) return;

    if (nextStatus === 'DELIVERED') {
      setDeliverQty(batch.target_qty.toString());
      setShowDeliverModal(batch);
      return;
    }

    setUpdatingId(batch.batch_id);
    try {
      const { error } = await supabase
        .from('production_batches')
        .update({ status: nextStatus })
        .eq('batch_id', batch.batch_id);
      
      if (error) throw error;
      toast.success(`Đã chuyển sang trạng thái: ${STATUS_FLOW[nextStatus].label}`);
      fetchBatches();
    } catch (err) {
      toast.error("Lỗi cập nhật: " + err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // Hành động: Xác nhận Giao hàng
  const handleConfirmDeliver = async () => {
    if (!deliverQty || Number(deliverQty) <= 0) {
      return toast.warning('Nhập số lượng giao hợp lệ!');
    }
    
    setSaving(true);
    try {
      const { error } = await supabase
        .from('production_batches')
        .update({ 
          status: 'DELIVERED',
          delivered_qty: Number(deliverQty)
        })
        .eq('batch_id', showDeliverModal.batch_id);
      
      if (error) throw error;
      
      toast.success('Đã bàn giao thành công xuống Tầng 2!');
      setShowDeliverModal(null);
      fetchBatches();
    } catch (err) {
      toast.error("Lỗi: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <ChefHat className="w-7 h-7 text-rose-600" /> Trung tâm Chỉ huy Sản xuất (Hầm B1)
          </h1>
          <p className="text-slate-500 mt-1 text-sm">Quản lý nấu cuốn chiếu (Đợt 1: 70% - Đợt 2: 30%) & Bàn giao Tầng 2</p>
        </div>
        <button onClick={fetchBatches} disabled={loading} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-2 transition disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Làm mới
        </button>
      </div>

      {/* SUMMARY KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-blue-600 uppercase font-black mb-1 flex items-center gap-1"><Layers className="w-4 h-4"/> Đợt 1 (70% - Cao điểm 10h45)</div>
            <div className="text-2xl font-black text-slate-800">{summary.phase1Done} / {summary.phase1Total} <span className="text-sm font-normal">phần</span></div>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-blue-100 flex items-center justify-center font-bold text-blue-600 bg-blue-50 text-sm">
            {summary.phase1Total > 0 ? Math.round((summary.phase1Done / summary.phase1Total) * 100) : 0}%
          </div>
        </div>
        
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-purple-600 uppercase font-black mb-1 flex items-center gap-1"><Layers className="w-4 h-4"/> Đợt 2 (30% - Bù đắp cuối giờ)</div>
            <div className="text-2xl font-black text-slate-800">{summary.phase2Done} / {summary.phase2Total} <span className="text-sm font-normal">phần</span></div>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-purple-100 flex items-center justify-center font-bold text-purple-600 bg-purple-50 text-sm">
            {summary.phase2Total > 0 ? Math.round((summary.phase2Done / summary.phase2Total) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* KANBAN BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
        {Object.entries(STATUS_FLOW).map(([statusKey, statusInfo]) => {
          const columnBatches = batches.filter(b => b.status === statusKey);
          return (
            <div key={statusKey} className={`rounded-xl border-t-4 ${statusInfo.color.split(' ')[1]} bg-slate-50/50 p-3 min-h-[400px]`}>
              <div className="flex justify-between items-center mb-3 px-1">
                <h3 className={`font-black uppercase text-sm ${statusInfo.textColor}`}>{statusInfo.label}</h3>
                <span className="bg-white px-2 py-0.5 rounded-full text-xs font-bold text-slate-500 shadow-sm">{columnBatches.length}</span>
              </div>

              <div className="space-y-3">
                {columnBatches.map(batch => {
                  const isPhase1 = batch.phase === 'PHASE_1';
                  const isUpdating = updatingId === batch.batch_id;
                  
                  return (
                    <div key={batch.batch_id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="font-bold text-slate-800 text-base leading-tight pr-2">{batch.dish_name}</h4>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <div className="flex items-center gap-1 text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" /> {batch.deadline?.slice(0, 5)}
                          </div>
                          <span className={`text-[10px] font-black px-1.5 py-0.5 rounded uppercase ${isPhase1 ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                            {isPhase1 ? 'Đợt 1' : 'Đợt 2'}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-end mb-3 mt-4">
                        <div>
                          <div className="text-[10px] text-slate-500 uppercase font-bold">Mục tiêu</div>
                          <div className="text-lg font-black text-slate-700">{batch.target_qty} <span className="text-xs font-normal">{batch.unit}</span></div>
                        </div>
                        {batch.status === 'DELIVERED' && (
                          <div className="text-right">
                            <div className="text-[10px] text-emerald-600 mb-0.5 font-bold uppercase">Thực giao</div>
                            <div className="text-lg font-black text-emerald-600">{batch.delivered_qty}</div>
                          </div>
                        )}
                      </div>

                      {/* Nút Hành Động */}
                      {statusInfo.next && (
                        <button 
                          onClick={() => handleNextStatus(batch)}
                          disabled={isUpdating}
                          className="w-full py-2 bg-slate-800 text-white rounded-lg text-xs font-bold hover:bg-slate-900 transition flex items-center justify-center gap-1 mt-3 disabled:opacity-70"
                        >
                          {isUpdating ? (
                            <><Loader2 className="w-3.5 h-3.5 animate-spin"/> Đang lưu...</>
                          ) : statusInfo.next === 'DELIVERED' ? (
                            <><Truck className="w-3.5 h-3.5"/> Bàn giao</>
                          ) : statusInfo.next === 'PACKAGED' ? (
                            <><PackageOpen className="w-3.5 h-3.5"/> Đóng khay</>
                          ) : (
                            <><ArrowRight className="w-3.5 h-3.5"/> Bắt đầu nấu</>
                          )}
                        </button>
                      )}
                      {!statusInfo.next && (
                        <div className="w-full py-2 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-lg text-xs font-bold text-center flex items-center justify-center gap-1 mt-3">
                          <CheckCircle className="w-3.5 h-3.5"/> Đã hoàn tất
                        </div>
                      )}
                    </div>
                  );
                })}
                
                {columnBatches.length === 0 && (
                  <div className="text-center py-10 text-slate-400 text-xs italic">Trống</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL BÀN GIAO */}
      {showDeliverModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-[60] flex items-center justify-center p-4 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="bg-slate-900 px-5 py-4 flex justify-between items-center text-white">
              <h3 className="font-bold text-lg flex items-center gap-2"><Truck className="w-5 h-5 text-emerald-400"/> Bàn giao Tầng 2</h3>
              <button onClick={() => setShowDeliverModal(null)} className="hover:text-red-400"><X className="w-5 h-5"/></button>
            </div>
            <div className="p-5 space-y-4">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-center">
                <div className="font-bold text-slate-800 text-lg">{showDeliverModal.dish_name}</div>
                <div className="text-xs font-bold text-blue-600 mb-1">{showDeliverModal.phase === 'PHASE_1' ? 'ĐỢT 1 (70%)' : 'ĐỢT 2 (30%)'}</div>
                <div className="text-sm text-slate-500">Mục tiêu: {showDeliverModal.target_qty} {showDeliverModal.unit}</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1 uppercase text-center">Số lượng thực tế giao</label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-2xl font-black text-center text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500" 
                  value={deliverQty} 
                  onChange={e => setDeliverQty(e.target.value)} 
                  autoFocus
                />
              </div>
            </div>
            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <button onClick={() => setShowDeliverModal(null)} className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200 rounded-lg">Hủy</button>
              <button onClick={handleConfirmDeliver} disabled={saving} className="px-5 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2 disabled:opacity-50">
                {saving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}