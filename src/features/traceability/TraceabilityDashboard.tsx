import { useState } from 'react';
import {
  traceForward,
  traceBackward,
  recallCandidates,
  TraceForwardRow,
  TraceBackwardRow,
  RecallCandidateRow,
} from '../../services/traceabilityService';

export default function TraceabilityDashboard() {
  const [activeTab, setActiveTab] = useState<'forward' | 'backward' | 'recall'>('forward');

  const [batchCodeInput, setBatchCodeInput] = useState('');
  const [forwardData, setForwardData] = useState<TraceForwardRow[]>([]);
  const [forwardLoading, setForwardLoading] = useState(false);
  const [forwardError, setForwardError] = useState('');

  const [deliveryCodeInput, setDeliveryCodeInput] = useState('');
  const [backwardData, setBackwardData] = useState<TraceBackwardRow[]>([]);
  const [backwardLoading, setBackwardLoading] = useState(false);
  const [backwardError, setBackwardError] = useState('');

  const [recallInput, setRecallInput] = useState('');
  const [recallData, setRecallData] = useState<RecallCandidateRow[]>([]);
  const [recallLoading, setRecallLoading] = useState(false);
  const [recallError, setRecallError] = useState('');

  const handleForwardSearch = async () => {
    if (!batchCodeInput.trim()) return;
    setForwardLoading(true);
    setForwardError('');
    try {
      const data = await traceForward(batchCodeInput.trim());
      setForwardData(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setForwardError(err.message);
      } else {
        setForwardError('Lỗi khi truy xuất dữ liệu');
      }
      setForwardData([]);
    } finally {
      setForwardLoading(false);
    }
  };

  const handleBackwardSearch = async () => {
    if (!deliveryCodeInput.trim()) return;
    setBackwardLoading(true);
    setBackwardError('');
    try {
      const data = await traceBackward(deliveryCodeInput.trim());
      setBackwardData(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setBackwardError(err.message);
      } else {
        setBackwardError('Lỗi khi truy xuất dữ liệu');
      }
      setBackwardData([]);
    } finally {
      setBackwardLoading(false);
    }
  };

  const handleRecallSearch = async () => {
    if (!recallInput.trim()) return;
    setRecallLoading(true);
    setRecallError('');
    try {
      const data = await recallCandidates(recallInput.trim());
      setRecallData(data);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setRecallError(err.message);
      } else {
        setRecallError('Lỗi khi truy xuất dữ liệu');
      }
      setRecallData([]);
    } finally {
      setRecallLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-gray-50 min-h-screen">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Truy xuất Nguồn gốc & Mã lô Nội bộ</h1>
          <p className="text-sm text-gray-500 mt-1">Hệ thống truy xuất chuỗi cung ứng theo ISO 22000 & Hợp đồng 02</p>
        </div>
      </div>

      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('forward')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'forward'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Truy xuất xuôi
          </button>
          <button
            onClick={() => setActiveTab('backward')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'backward'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Truy xuất ngược
          </button>
          <button
            onClick={() => setActiveTab('recall')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'recall'
                ? 'border-red-500 text-red-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Recall / Thu hồi
          </button>
        </nav>
      </div>

      {activeTab === 'forward' && (
        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Lô NVL</label>
              <input aria-label="Mã Lô NVL"
                type="text"
                className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-blue-500 focus:border-blue-500"
                placeholder="VD: HNM-NVL-20261115-0001"
                value={batchCodeInput}
                onChange={(e) => setBatchCodeInput(e.target.value)}
              />
            </div>
            <button
              onClick={handleForwardSearch}
              disabled={forwardLoading}
              className="max-md:min-h-11 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {forwardLoading ? 'Đang tìm...' : 'Truy xuất'}
            </button>
          </div>
          {forwardError && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{forwardError}</div>}
          {forwardData.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Lô NVL</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">NCC</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Mẻ nấu</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Món</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Phiếu giao</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Nhiệt độ</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SL Giao</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {forwardData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-sm text-gray-900">{row.input_batch_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.supplier_name}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.production_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.dish_name}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.delivery_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.temperature_arrival} °C</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.delivery_quantity} {row.delivery_unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!forwardLoading && forwardData.length === 0 && !forwardError && (
            <div className="text-center text-gray-500 py-8 text-sm">Nhập mã lô NVL và bấm Truy xuất</div>
          )}
        </div>
      )}

      {activeTab === 'backward' && (
        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Phiếu Giao</label>
              <input aria-label="Mã Phiếu Giao"
                type="text"
                className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-blue-500 focus:border-blue-500"
                placeholder="VD: PG-20261115-0001"
                value={deliveryCodeInput}
                onChange={(e) => setDeliveryCodeInput(e.target.value)}
              />
            </div>
            <button
              onClick={handleBackwardSearch}
              disabled={backwardLoading}
              className="max-md:min-h-11 bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {backwardLoading ? 'Đang tìm...' : 'Truy xuất'}
            </button>
          </div>
          {backwardError && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{backwardError}</div>}
          {backwardData.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Lô NVL</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">NVL</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">NCC</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Phiếu nhập</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Lô NSX</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SL Dùng</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {backwardData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-sm text-gray-900">{row.input_batch_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.input_ingredient}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.supplier_name}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.receipt_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.manufacturer_lot}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.quantity_used} {row.input_unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!backwardLoading && backwardData.length === 0 && !backwardError && (
            <div className="text-center text-gray-500 py-8 text-sm">Nhập mã phiếu giao và bấm Truy xuất</div>
          )}
        </div>
      )}

      {activeTab === 'recall' && (
        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mã Lô NVL (Cần thu hồi)</label>
              <input aria-label="Mã Lô NVL (Cần thu hồi)"
                type="text"
                className="w-full border border-gray-300 rounded-md p-2 text-sm focus:ring-red-500 focus:border-red-500"
                placeholder="VD: HNM-NVL-20261115-0001"
                value={recallInput}
                onChange={(e) => setRecallInput(e.target.value)}
              />
            </div>
            <button
              onClick={handleRecallSearch}
              disabled={recallLoading}
              className="max-md:min-h-11 bg-red-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-red-700 disabled:opacity-50"
            >
              {recallLoading ? 'Đang tìm...' : 'Tìm suất bị ảnh hưởng'}
            </button>
          </div>
          {recallError && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{recallError}</div>}
          {recallData.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Phiếu giao</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Ngày giao</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Điểm đến</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Món</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">SL ảnh hưởng</th>
                    <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {recallData.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 text-sm text-gray-900 font-bold">{row.delivery_code}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.delivery_date}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.destination}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.dish_name}</td>
                      <td className="px-4 py-2 text-sm text-red-600 font-bold">{row.affected_quantity} {row.affected_unit}</td>
                      <td className="px-4 py-2 text-sm text-gray-500">{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!recallLoading && recallData.length === 0 && !recallError && (
            <div className="text-center text-gray-500 py-8 text-sm">Nhập mã lô NVL cần thu hồi và bấm tìm kiếm</div>
          )}
        </div>
      )}
    </div>
  );
}