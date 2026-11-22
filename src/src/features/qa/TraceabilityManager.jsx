import React, { useState } from 'react';
import { Search, GitPullRequest, Package, ChefHat, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';

import ErrorBoundary from '../../components/ErrorBoundary';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';

export default function TraceabilityManager() {
  const [batchCode, setBatchCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!batchCode.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const { data, error: rpcError } = await supabase.rpc('trace_batch_origin', {
        p_batch_code: batchCode.trim()
      });
      if (rpcError) throw rpcError;
      
      if (data?.error) throw new Error(data.error);
      
      if (!data?.batch_info) {
        throw new Error('Không tìm thấy dữ liệu lô hàng. Vui lòng kiểm tra lại mã lô.');
      }
      
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="text-center mb-8">
            <h1 className="text-2xl font-black text-slate-800 flex items-center justify-center gap-2">
              <GitPullRequest className="w-8 h-8 text-blue-600" /> Truy xuất Nguồn gốc 3 Bước
            </h1>
            <p className="text-slate-500 mt-2 text-sm max-w-2xl mx-auto">
              Nhập Mã Lô (VD: LOT-2026-001) để tìm ra Mẻ nấu và Bệnh nhân đã sử dụng nguyên liệu này. 
              Đáp ứng tiêu chuẩn HACCP/ISO bếp ăn bệnh viện.
            </p>
          </div>

          {/* FORM TÌM KIẾM */}
          <form onSubmit={handleSearch} className="flex gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-200">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input 
                type="text" 
                placeholder="Nhập mã lô (VD: LOT-2026-11-001)..." 
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-lg border-none outline-none text-lg font-mono focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <button type="submit" disabled={loading || !batchCode.trim()} className="px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
              Truy xuất
            </button>
          </form>

          {/* HIỂN THỊ KẾT QUẢ */}
          {loading && <LoadingState rows={3} variant="card" label="Đang truy vết dữ liệu..." className="mt-8" />}

          {error && (
            <div className="mt-8">
              <ErrorState title="Lỗi truy xuất" message={error} onRetry={() => handleSearch({ preventDefault: () => {} })} />
            </div>
          )}

          {result && !loading && !error && result.batch_info && (
            <div className="mt-8 space-y-0">
              {/* BƯỚC 1: LÔ NGUYÊN LIỆU */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold border-2 border-blue-600 z-10">1</div>
                  <div className="w-0.5 h-full bg-blue-200 my-1"></div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-blue-200 shadow-sm p-5 mb-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-5"><Package size={64}/></div>
                  <h3 className="font-bold text-blue-800 text-sm uppercase tracking-wider mb-3">Bước 1: Tiếp nhận Lô hàng</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500">Mã Lô</p>
                      <p className="font-mono font-bold text-lg text-slate-800">{result?.batch_info?.batch_code || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Nguyên liệu</p>
                      <p className="font-bold text-slate-800">{result?.batch_info?.name || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Ngày nhập</p>
                      <p className="font-semibold">
                        {result?.batch_info?.received_at 
                          ? new Date(result.batch_info.received_at).toLocaleString('vi-VN') 
                          : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Số lượng</p>
                      <p className="font-semibold text-emerald-600">
                        {result?.batch_info?.qty || 0} {result?.batch_info?.unit || ''}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* BƯỚC 2: MẺ NẤU */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center font-bold border-2 border-amber-500 z-10">2</div>
                  <div className="w-0.5 h-full bg-amber-200 my-1"></div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-amber-200 shadow-sm p-5 mb-6">
                  <h3 className="font-bold text-amber-700 text-sm uppercase tracking-wider mb-3">Bước 2: Sơ chế & Chế biến</h3>
                  
                  {(!result?.related_batches || result.related_batches.length === 0) ? (
                    <div className="bg-slate-50 rounded-lg p-4 text-center">
                      <p className="text-sm text-slate-500">Chưa ghi nhận mẻ nấu nào sử dụng nguyên liệu này (hoặc dữ liệu BOM chưa được nối).</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {result.related_batches.map((batch, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-amber-50 p-3 rounded-lg border border-amber-100">
                          <div className="flex items-center gap-3">
                            <ChefHat className="text-amber-600" size={20}/>
                            <div>
                              <p className="font-bold text-slate-800">{batch?.dish_name || 'N/A'}</p>
                              <p className="text-xs text-slate-500 font-mono">Mẻ: {batch?.batch_id || 'N/A'}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-bold text-slate-700">{batch?.target_qty || 0} suất</p>
                            <p className="text-xs text-slate-500">
                              {batch?.batch_date ? new Date(batch.batch_date).toLocaleDateString('vi-VN') : 'N/A'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* BƯỚC 3: BỆNH NHÂN */}
              <div className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold border-2 border-emerald-500 z-10">3</div>
                </div>
                <div className="flex-1 bg-white rounded-xl border border-emerald-200 shadow-sm p-5">
                  <h3 className="font-bold text-emerald-700 text-sm uppercase tracking-wider mb-3">Bước 3: Phân phát cho Bệnh nhân</h3>
                  
                  {(!result?.related_patients || result.related_patients.length === 0) ? (
                    <div className="bg-slate-50 rounded-lg p-4 text-center border border-slate-100">
                      <ShieldCheck size={32} className="mx-auto text-emerald-500 mb-2" />
                      <p className="text-sm font-bold text-slate-700">Chưa ghi nhận bệnh nhân nào nhận suất ăn từ mẻ này</p>
                      <p className="text-xs text-slate-500 mt-1">(Hoặc dữ liệu y lệnh chưa được nhập).</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {result.related_patients.map((patient, idx) => (
                        <div key={idx} className="bg-emerald-50 border border-emerald-100 p-3 rounded-lg flex flex-col justify-between">
                          <div>
                            <p className="font-bold text-slate-800">{patient?.staff_name || 'Bệnh nhân ẩn danh'}</p>
                            <p className="text-xs text-emerald-700 font-semibold mt-1">Mã: {patient?.staff_code || 'N/A'}</p>
                          </div>
                          <div className="mt-2 pt-2 border-t border-emerald-200/50">
                            <p className="text-xs text-slate-600">Trạng thái: <span className="font-semibold">{patient?.status || 'N/A'}</span></p>
                            <p className="text-xs text-slate-600 mt-1">Món: {patient?.dish_name || 'N/A'}</p>
                            <p className="text-xs text-slate-600 mt-1">
                              Giờ phát: {patient?.distribution_time 
                                ? new Date(patient.distribution_time).toLocaleString('vi-VN') 
                                : 'N/A'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {!result && !loading && !error && (
            <div className="mt-12">
              <EmptyState 
                icon={Search} 
                title="Chưa có dữ liệu truy xuất" 
                description="Vui lòng nhập mã lô hàng in trên tem nhãn để xem chuỗi cung ứng." 
              />
            </div>
          )}

        </div>
      </div>
    </ErrorBoundary>
  );
}