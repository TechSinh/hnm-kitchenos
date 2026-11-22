import React, { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, Building2, CreditCard, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { INPUT_CLS } from '../../utils/formatters';

export default function SettingsManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    hospital_name: '', hospital_address: '', hospital_phone: '',
    bank_account: '', bank_name: '',
    allowance_meal: '', allowance_early: '', bhxh_rate: ''
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('settings').select('*');
      if (error) throw error;
      
      const settingsObj = {};
      data.forEach(item => { settingsObj[item.key] = item.value; });
      setFormData(prev => ({ ...prev, ...settingsObj }));
    } catch (err) {
      alert("Lỗi tải cấu hình: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSettings(); }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = Object.entries(formData).map(([key, value]) => ({
        key, value: value.toString()
      }));
      // Upsert toàn bộ
      const { error } = await supabase.from('settings').upsert(updates);
      if (error) throw error;
      alert('Đã lưu cấu hình hệ thống!');
    } catch (err) {
      alert("Lỗi khi lưu: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (key, val) => setFormData(prev => ({ ...prev, [key]: val }));

  if (loading) return <div className="p-10 text-center">Đang tải cấu hình...</div>;

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><Settings className="w-7 h-7 text-blue-600" /> Cấu hình Hệ thống</h1>
          <p className="text-slate-500 mt-1 text-sm">Thiết lập thông tin chung, tài khoản ngân hàng và mức phụ cấp</p>
        </div>
        <div className="flex gap-2">
          <button onClick={fetchSettings} className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-700 hover:bg-slate-100"><RefreshCw className="w-4 h-4"/></button>
          <button onClick={handleSave} disabled={saving} className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold shadow-sm hover:bg-blue-700 flex items-center gap-2">
            {saving ? <RefreshCw className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4"/>} Lưu thay đổi
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Thông tin Bệnh viện */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2"><Building2 className="w-5 h-5 text-blue-500"/> Thông tin Bệnh viện</h3>
          <div className="space-y-4">
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Bệnh viện / Cơ sở</label><input type="text" className={INPUT_CLS} value={formData.hospital_name} onChange={e => handleChange('hospital_name', e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Địa chỉ</label><input type="text" className={INPUT_CLS} value={formData.hospital_address} onChange={e => handleChange('hospital_address', e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số điện thoại</label><input type="text" className={INPUT_CLS} value={formData.hospital_phone} onChange={e => handleChange('hospital_phone', e.target.value)} /></div>
          </div>
        </div>

        {/* Thông tin Thanh toán */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2"><CreditCard className="w-5 h-5 text-emerald-500"/> Thanh toán & Ngân hàng</h3>
          <div className="space-y-4">
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Số tài khoản nhận chuyển khoản</label><input type="text" className={INPUT_CLS} value={formData.bank_account} onChange={e => handleChange('bank_account', e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tên Ngân hàng</label><input type="text" className={INPUT_CLS} value={formData.bank_name} onChange={e => handleChange('bank_name', e.target.value)} /></div>
          </div>
        </div>

        {/* Cấu hình Tài chính / Lương */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm md:col-span-2">
          <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-2"><DollarSign className="w-5 h-5 text-amber-500"/> Cấu hình Phụ cấp & Bảo hiểm</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phụ cấp Ăn ca (VNĐ/ngày)</label><input type="number" className={INPUT_CLS} value={formData.allowance_meal} onChange={e => handleChange('allowance_meal', e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Phụ cấp Ca sớm (VNĐ/ngày)</label><input type="number" className={INPUT_CLS} value={formData.allowance_early} onChange={e => handleChange('allowance_early', e.target.value)} /></div>
            <div><label className="block text-xs font-bold text-slate-600 mb-1 uppercase">Tỷ lệ BHXH (VD: 0.105)</label><input type="number" step="0.001" className={INPUT_CLS} value={formData.bhxh_rate} onChange={e => handleChange('bhxh_rate', e.target.value)} /></div>
          </div>
        </div>
      </div>
    </div>
  );
}