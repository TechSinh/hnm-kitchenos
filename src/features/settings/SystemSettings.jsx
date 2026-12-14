import React, { useState, useEffect } from 'react';
import {
  Settings,
  User,
  Lock,
  Save,
  Building2,
  Bell,
  RefreshCw,
  Loader2,
  Smartphone,
  CreditCard,
  QrCode,
} from 'lucide-react';
import { getBankConfig, saveBankConfig } from '../../lib/vietqr';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';
import StationPinManager from './StationPinManager';

export default function SystemSettings() {
  const { session, role } = useAuth();
  const [activeTab, setActiveTab] = useState('stations'); // Mặc định mở ngay tab Trạm di động & PIN

  const [loading, setLoading] = useState(false);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [passwordForm, setPasswordForm] = useState({ newPassword: '', confirmPassword: '' });
  const [bankConfig, setBankConfig] = useState(getBankConfig());

  const [config, setConfig] = useState({
    facility_name: '',
    address: '',
    phone: '',
    tax_code: '',
    enable_expiry_warning: true,
    auto_close_shift: false,
  });

  const fetchSystemConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setConfig({
          facility_name: data.facility_name || '',
          address: data.address || '',
          phone: data.phone || '',
          tax_code: data.tax_code || '',
          enable_expiry_warning: data.enable_expiry_warning ?? true,
          auto_close_shift: data.auto_close_shift ?? false,
        });
      }
    } catch (err) {
      console.error('Lỗi tải cấu hình:', err);
      toast.error('Không thể tải cấu hình hệ thống!');
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    fetchSystemConfig();
  }, []);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      return toast.error('Mật khẩu xác nhận không khớp!');
    }
    if (passwordForm.newPassword.length < 6) {
      return toast.error('Mật khẩu phải có ít nhất 6 ký tự!');
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.newPassword,
      });

      if (error) throw error;

      toast.success('Đổi mật khẩu thành công!');
      setPasswordForm({ newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({
          facility_name: config.facility_name,
          address: config.address,
          phone: config.phone,
          tax_code: config.tax_code,
          enable_expiry_warning: config.enable_expiry_warning,
          auto_close_shift: config.auto_close_shift,
          updated_at: new Date().toISOString(),
        })
        .eq('id', 1);

      if (error) throw error;
      toast.success('Đã lưu cấu hình hệ thống thành công!');
    } catch (err) {
      toast.error('Lỗi khi lưu cấu hình: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <Settings className="w-7 h-7 text-blue-600" /> Cài đặt Hệ thống
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Quản lý tài khoản, mã PIN trạm di động và cấu hình hệ thống HNM KitchenOS
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1 space-y-2">
          <button
            type="button"
            onClick={() => setActiveTab('stations')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === 'stations'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Smartphone size={18} /> Trạm di động & PIN
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === 'profile'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <User size={18} /> Hồ sơ cá nhân
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === 'security'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Lock size={18} /> Đổi mật khẩu
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('config')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === 'config'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <Building2 size={18} /> Cấu hình chung
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bank')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition ${
              activeTab === 'bank'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <QrCode size={18} /> Tài khoản VietQR
          </button>
        </div>

        <div className="md:col-span-3">
          {activeTab === 'stations' ? (
            <StationPinManager />
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 min-h-[400px]">
              {activeTab === 'profile' && (
                <div className="animate-fadeIn">
                  <h2 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">
                    Thông tin Tài khoản
                  </h2>
                  <div className="flex items-center gap-6 mb-8">
                    <div className="w-24 h-24 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-3xl font-black shadow-inner">
                      {session?.user?.email?.charAt(0).toUpperCase() || 'A'}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-800">
                        {session?.user?.email?.split('@')[0] || 'Quản trị viên'}
                      </h3>
                      <p className="text-sm text-slate-500 mt-1">
                        Email: {session?.user?.email || 'Chưa cập nhật'}
                      </p>
                      <span className="inline-block mt-2 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase">
                        Quyền: {role || 'Viewer'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                        Mã định danh (UID)
                      </label>
                      <input aria-label="Mã định danh (UID)"
                        type="text"
                        readOnly
                        value={session?.user?.id || ''}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                        Thời gian đăng nhập cuối
                      </label>
                      <input aria-label="Thời gian đăng nhập cuối"
                        type="text"
                        readOnly
                        value={
                          session?.user?.last_sign_in_at
                            ? new Date(session.user.last_sign_in_at).toLocaleString('vi-VN')
                            : ''
                        }
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'security' && (
                <div className="animate-fadeIn max-w-md">
                  <h2 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2">
                    Đổi mật khẩu
                  </h2>
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                        Mật khẩu mới
                      </label>
                      <input aria-label="Mật khẩu mới"
                        type="password"
                        required
                        value={passwordForm.newPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, newPassword: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Nhập mật khẩu mới..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1 uppercase">
                        Xác nhận mật khẩu
                      </label>
                      <input aria-label="Xác nhận mật khẩu"
                        type="password"
                        required
                        value={passwordForm.confirmPassword}
                        onChange={(e) =>
                          setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Nhập lại mật khẩu mới..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="max-md:min-h-11 mt-4 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {loading ? 'Đang cập nhật...' : 'Cập nhật Mật khẩu'}
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'config' && (
                <div className="animate-fadeIn">
                  <h2 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2 flex items-center gap-2">
                    Cấu hình Hệ thống
                    {loadingConfig && <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />}
                  </h2>

                  <div className="space-y-6">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                          <Building2 size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">Thông tin Cơ sở / Chi nhánh</p>
                          <p className="text-xs text-slate-500">
                            Dùng để hiển thị trên hóa đơn và báo cáo
                          </p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="text-xs font-bold text-slate-600 mb-1 block">
                            Tên cơ sở
                          </label>
                          <input aria-label="Tên cơ sở"
                            type="text"
                            value={config.facility_name}
                            onChange={(e) =>
                              setConfig({ ...config, facility_name: e.target.value })
                            }
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div className="col-span-2">
                          <label className="text-xs font-bold text-slate-600 mb-1 block">
                            Địa chỉ
                          </label>
                          <input aria-label="Địa chỉ"
                            type="text"
                            value={config.address}
                            onChange={(e) => setConfig({ ...config, address: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            placeholder="Số nhà, đường, phường/xã..."
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-600 mb-1 block">
                            Số điện thoại
                          </label>
                          <input aria-label="Số điện thoại"
                            type="text"
                            value={config.phone}
                            onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-bold text-slate-600 mb-1 block">
                            Mã số thuế
                          </label>
                          <input aria-label="Mã số thuế"
                            type="text"
                            value={config.tax_code}
                            onChange={(e) => setConfig({ ...config, tax_code: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                            <Bell size={20} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">
                              Thông báo Cảnh báo Tồn kho
                            </p>
                            <p className="text-xs text-slate-500">
                              Gửi thông báo khi hàng sắp hết hoặc cận Date
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.enable_expiry_warning}
                            onChange={(e) =>
                              setConfig({ ...config, enable_expiry_warning: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
                            <Settings size={20} />
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">
                              Tự động chốt ca (Z-Report)
                            </p>
                            <p className="text-xs text-slate-500">
                              Tự động kết toán doanh thu vào 23:59 hàng ngày
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={config.auto_close_shift}
                            onChange={(e) =>
                              setConfig({ ...config, auto_close_shift: e.target.checked })
                            }
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveConfig}
                      disabled={loading || loadingConfig}
                      className="max-md:min-h-11 px-6 py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded-lg flex items-center gap-2 transition disabled:opacity-50"
                    >
                      {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )}
                      {loading ? 'Đang lưu...' : 'Lưu Cấu hình'}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'bank' && (
                <div className="animate-fadeIn space-y-6">
                  <h2 className="text-lg font-bold text-slate-800 border-b pb-2 flex items-center gap-2">
                    <QrCode className="text-indigo-600" size={22} /> Cấu hình Tài khoản VietQR Thu Ngân
                  </h2>

                  <div className="p-5 bg-gradient-to-br from-indigo-50/50 to-slate-50 rounded-2xl border border-indigo-100 space-y-4">
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      Thông tin này dùng để tự động sinh mã VietQR Napas247 khi khách quét thanh toán tại các quầy Siêu thị T1, Căng tin T2/T4, Quầy nước và TeaBreak.
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                          Ngân hàng thụ hưởng (Bank BIN / Code)
                        </label>
                        <select aria-label="Ngân hàng thụ hưởng (Bank BIN / Code)"
                          value={bankConfig.bankId}
                          onChange={(e) => setBankConfig({ ...bankConfig, bankId: e.target.value })}
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                        >
                          <option value="MB">MBBank (Ngân hàng Quân Đội)</option>
                          <option value="VCB">Vietcombank</option>
                          <option value="TCB">Techcombank</option>
                          <option value="BIDV">BIDV</option>
                          <option value="CTG">VietinBank</option>
                          <option value="ACB">ACB</option>
                          <option value="VPB">VPBank</option>
                          <option value="TPB">TPBank</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                          Số tài khoản thụ hưởng
                        </label>
                        <input aria-label="Số tài khoản thụ hưởng"
                          type="text"
                          value={bankConfig.accountNo}
                          onChange={(e) => setBankConfig({ ...bankConfig, accountNo: e.target.value.trim() })}
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-mono font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                          placeholder="Ví dụ: 0987654321..."
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="text-xs font-bold text-slate-700 mb-1.5 block">
                          Tên chủ tài khoản (In hoa không dấu)
                        </label>
                        <input aria-label="Tên chủ tài khoản (In hoa không dấu)"
                          type="text"
                          value={bankConfig.accountName}
                          onChange={(e) => setBankConfig({ ...bankConfig, accountName: e.target.value.toUpperCase() })}
                          className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                          placeholder="CONG TY CP TM HOANG NHAT MINH"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          saveBankConfig(bankConfig);
                          toast.success('Đã lưu cấu hình tài khoản VietQR thành công!');
                        }}
                        className="max-md:min-h-11 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center gap-2 shadow-md shadow-indigo-100 transition active:scale-95"
                      >
                        <Save className="w-4 h-4" /> Lưu cấu hình VietQR
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
