import React, { useState, useEffect } from 'react';
import {
  ChefHat, RefreshCw, MessageSquareQuote, Sparkles, Plus, Trash2, CheckCircle, X, Calendar, UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  HOSPITAL_DEPARTMENTS,
  CLINICAL_MEAL_SESSIONS,
} from '../clinical-meals/hospitalDietCatalog.mjs';

export default function MealPortionAdjustment() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [adjustments, setAdjustments] = useState([]);
  const [loading, setLoading] = useState(false);

  // State Modal Zalo & Tùy chỉnh thủ công
  const [showZaloModal, setShowZaloModal] = useState(false);
  const [zaloInputText, setZaloInputText] = useState('');
  const [zaloManualRows, setZaloManualRows] = useState([]);

  const fetchAdjustments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('hnm_meal_adjustments')
        .select('*')
        .eq('adjustment_date', selectedDate)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setAdjustments(data || []);
    } catch (err) {
      toast.error('Lỗi tải dữ liệu điều chỉnh: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdjustments();
  }, [selectedDate]);

  // HÀM GỬI TELEGRAM TRỰC TIẾP (Fix cứng Token & Chat ID để chạy ngay lập tức)
  const sendTelegramToKitchen = async (row, realQty) => {
    try {
      const BOT_TOKEN = '9206754591:AAGmpzpvMWEbTErWF9Eu4By7Y-3AMVF2dak';
      const CHAT_ID = '-5454686912';

      const sessionObj = CLINICAL_MEAL_SESSIONS.find(s => s.sessionCode === row.sessionCode) || CLINICAL_MEAL_SESSIONS[4];
      const message = `🚨 *BIẾN ĐỘNG SUẤT ĂN SÁT GIỜ (QC)*\n` +
                      `🏥 *Khoa:* ${row.department}\n` +
                      `👤 *Bệnh nhân:* ${row.patientName || 'Không nêu tên'}\n` +
                      `📋 *Mã chế độ:* \`${row.dietCode}\`\n` +
                      `🔄 *Biến động:* *${realQty > 0 ? '+' + realQty : realQty} suất* (${sessionObj.label})\n` +
                      `💬 *Nội dung:* ${row.reason}\n` +
                      `⚡ *Yêu cầu Tổ bếp B1 kiểm tra & xử lý ngay!*`;

      const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: message,
          parse_mode: 'Markdown'
        })
      });

      const jsonRes = await res.json();
      console.log('Telegram Push Result:', jsonRes);
    } catch (err) {
      console.error('Lỗi gửi Telegram:', err);
    }
  };

  // BÓC TÁCH THÔNG MINH ZALO SIÊU CHUẨN XÁC (Hỗ trợ cả bn, nb, bệnh nhân, đổi/hủy suất)
  const handleParseZaloMessage = () => {
    if (!zaloInputText.trim()) {
      toast.warning('Vui lòng dán nội dung tin nhắn Zalo vào ô!');
      return;
    }

    const text = zaloInputText.trim();
    const lowerText = text.toLowerCase();

    // 1. Nhận diện Khoa chuẩn xác
    let matchedDept = HOSPITAL_DEPARTMENTS[0].name;
    if (/chống độc|hồi sức|cấp cứu/i.test(text)) {
      const found = HOSPITAL_DEPARTMENTS.find(d => d.name.toLowerCase().includes('hồi sức') || d.name.toLowerCase().includes('chống độc'));
      if (found) matchedDept = found.name;
    } else if (/nhiệt đới/i.test(text)) {
      const found = HOSPITAL_DEPARTMENTS.find(d => d.name.toLowerCase().includes('nhiệt đới'));
      if (found) matchedDept = found.name;
    } else if (/\bnhi\b/i.test(text)) {
      const found = HOSPITAL_DEPARTMENTS.find(d => d.name.toLowerCase().includes('nhi + sơ sinh') || d.name.toLowerCase().includes('khoa nhi'));
      if (found) matchedDept = found.name;
    } else if (/khớp|cơ xương khớp/i.test(text)) {
      const found = HOSPITAL_DEPARTMENTS.find(d => d.name.toLowerCase().includes('cơ xương khớp'));
      if (found) matchedDept = found.name;
    } else {
      for (const dept of HOSPITAL_DEPARTMENTS) {
        const keywords = [dept.name.toLowerCase(), dept.hisCode?.toLowerCase(), dept.name.replace('Khoa ', '').toLowerCase()].filter(Boolean);
        if (keywords.some(kw => lowerText.includes(kw))) {
          matchedDept = dept.name;
          break;
        }
      }
    }

    // 2. Nhận diện tên bệnh nhân chuẩn xác (Bắt chuẩn các từ khóa: bn, nb, bệnh nhân, người bệnh)
    let patientName = '';
    const bnMatch = text.match(/(?:bn|nb|bệnh nhân|người bệnh)\s*[:.-]?\s*([A-ZÀ-Ỹa-zà-ỹ\s]+?)(?=\s+(?:bữa|trưa|chiều|tối|sáng|đổi|sử dụng|cả ngày|ngày|trừ|\+|\-|\d{1,2}\/\d{1,2})|$|\.)/i);
    if (bnMatch) {
      patientName = bnMatch[1].trim();
    } else {
      const words = text.split(' ');
      const capitalizedTokens = [];
      for (const w of words) {
        if (/^[A-ZÀ-Ỹ][a-zà-ỹ]+$/.test(w)) {
          capitalizedTokens.push(w);
        } else if (capitalizedTokens.length > 0 && capitalizedTokens.length >= 2) {
          break;
        }
      }
      if (capitalizedTokens.length > 0) {
        patientName = capitalizedTokens.join(' ');
      }
    }

    // 3. Kiểm tra xem có "cả ngày" không
    const isAllDay = /cả ngày|suốt ngày/i.test(text);

    // 4. Bóc tách các tác vụ có dấu + hoặc - hoặc mã chế độ
    const taskRegex = /([+-])?\s*(\d+)?\s*([A-Z]{2}\d{2}[A-Z0-9-]*|[A-Z]{2}\d{1,2})/gi;
    let match;
    const rawTasks = [];

    while ((match = taskRegex.exec(text)) !== null) {
      const explicitSign = match[1];
      const qty = match[2] ? parseInt(match[2], 10) : 1;
      const diet = match[3].toUpperCase();
      
      let sign = explicitSign;
      if (!sign) {
        const subStr = text.slice(0, match.index);
        if (/trừ|hủy|bớt|giảm/i.test(subStr)) sign = '-';
        else sign = '+';
      }

      rawTasks.push({
        type: sign === '-' ? 'DECREASE' : 'INCREASE',
        quantity: qty,
        dietCode: diet,
      });
    }

    const generatedRows = [];
    const hasLunch = /trưa/i.test(text);
    const hasDinner = /chiều|tối/i.test(text);
    const hasBothLunchAndDinner = hasLunch && hasDinner;

    rawTasks.forEach(task => {
      const currentPatientName = patientName;

      if (hasBothLunchAndDinner && task.type === 'INCREASE') {
        const lunchSession = CLINICAL_MEAL_SESSIONS.find(s => s.hourCode === '11') || CLINICAL_MEAL_SESSIONS[2];
        const dinnerSession = CLINICAL_MEAL_SESSIONS.find(s => s.hourCode === '18') || CLINICAL_MEAL_SESSIONS[4];

        [lunchSession, dinnerSession].forEach(session => {
          generatedRows.push({
            department: matchedDept,
            sessionCode: session.sessionCode,
            sessionLabel: session.label,
            dietCode: task.dietCode,
            type: task.type,
            quantity: task.quantity,
            patientName: currentPatientName,
            reason: text,
          });
        });
      } else {
        let targetSession = CLINICAL_MEAL_SESSIONS[4];
        if (hasLunch) targetSession = CLINICAL_MEAL_SESSIONS.find(s => s.hourCode === '11') || CLINICAL_MEAL_SESSIONS[2];
        else if (hasDinner) targetSession = CLINICAL_MEAL_SESSIONS.find(s => s.hourCode === '18') || CLINICAL_MEAL_SESSIONS[4];

        generatedRows.push({
          department: matchedDept,
          sessionCode: targetSession.sessionCode,
          sessionLabel: targetSession.label,
          dietCode: task.dietCode,
          type: task.type,
          quantity: task.quantity,
          patientName: currentPatientName,
          reason: text,
        });
      }
    });

    if (generatedRows.length === 0) {
      toast.error('Không tìm thấy mã chế độ ăn hợp lệ trong tin nhắn!');
      return;
    }

    setZaloManualRows(generatedRows);
    toast.success(`Đã bóc tách thành công ${generatedRows.length} tác vụ chuẩn xác từ tin nhắn Zalo!`);
  };

  const handleAddManualRow = () => {
    setZaloManualRows(prev => [
      ...prev,
      {
        department: HOSPITAL_DEPARTMENTS[0].name,
        sessionCode: CLINICAL_MEAL_SESSIONS[4].sessionCode,
        sessionLabel: CLINICAL_MEAL_SESSIONS[4].label,
        dietCode: 'BT01-11',
        type: 'DECREASE',
        quantity: 1,
        patientName: '',
        reason: 'Điều chỉnh thủ công từ QC',
      }
    ]);
  };

  const handleRemoveManualRow = (index) => {
    setZaloManualRows(prev => prev.filter((_, i) => i !== index));
  };

  const handleExecuteZaloActions = async () => {
    if (zaloManualRows.length === 0) {
      toast.warning('Không có tác vụ nào để thực thi!');
      return;
    }
    try {
      for (const row of zaloManualRows) {
        const realQty = row.type === 'DECREASE' ? -Number(row.quantity) : Number(row.quantity);
        const sessionObj = CLINICAL_MEAL_SESSIONS.find(s => s.sessionCode === row.sessionCode) || CLINICAL_MEAL_SESSIONS[4];
        const patientInfoStr = row.patientName ? ` (BN: ${row.patientName})` : '';
        
        // 1. Lưu vào bảng biến động Supabase
        await supabase.from('hnm_meal_adjustments').insert([
          {
            adjustment_date: selectedDate,
            department_name: row.department,
            meal_type: `${sessionObj.label} [${row.dietCode}]`,
            quantity: realQty,
            reason: `[ZALO QC] ${row.reason || 'Điều chỉnh suất ăn'}${patientInfoStr}`,
          },
        ]);

        // 2. Bắn tin nhắn thông báo tự động sang Telegram nhóm Bếp B1
        await sendTelegramToKitchen(row, realQty);
      }

      toast.success('Đã thực thi biến động thành công & Đã gửi thông báo đến Bếp B1 qua Telegram!');
      setShowZaloModal(false);
      setZaloInputText('');
      setZaloManualRows([]);
      await fetchAdjustments();
    } catch (err) {
      toast.error('Lỗi thực thi xuống hệ thống: ' + err.message);
    }
  };

  const handleDeleteSingleAdjustment = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa phiếu điều chỉnh này không?')) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('id', id);
      if (error) throw error;
      toast.success('Đã xóa phiếu điều chỉnh!');
      await fetchAdjustments();
    } catch (err) {
      toast.error('Lỗi xóa: ' + err.message);
    }
  };

  const handleClearAllAdjustments = async () => {
    if (!window.confirm('Xóa toàn bộ lịch sử biến động trong ngày để đưa số liệu về mức gốc HIS?')) return;
    try {
      const { error } = await supabase.from('hnm_meal_adjustments').delete().eq('adjustment_date', selectedDate);
      if (error) throw error;
      toast.success('Đã làm sạch toàn bộ biến động trong ngày!');
      await fetchAdjustments();
    } catch (err) {
      toast.error('Lỗi: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6 font-sans">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black text-slate-800">
            <ChefHat className="h-8 w-8 text-sky-600" /> Điều chỉnh Suất ăn (QC & Dinh dưỡng)
          </h1>
          <p className="mt-1 text-sm text-slate-500 font-medium">
            Tiếp nhận báo hủy, đổi suất từ các khoa phòng bệnh viện Bạch Mai CS2
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-sm">
            <Calendar size={16} className="text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="font-bold text-slate-700 text-sm outline-none bg-transparent"
            />
          </div>
          <button
            onClick={() => { setShowZaloModal(true); if(zaloManualRows.length === 0) handleAddManualRow(); }}
            className="flex items-center gap-2 rounded-xl bg-sky-600 hover:bg-sky-700 px-4 py-2 text-sm font-bold text-white shadow transition"
          >
            <MessageSquareQuote size={18} /> Nhập nhanh từ Zalo & Tùy chỉnh
          </button>
          <button
            onClick={fetchAdjustments}
            className="flex items-center gap-2 rounded-xl bg-white border px-4 py-2 text-sm font-bold text-slate-700 shadow-sm"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới
          </button>
        </div>
      </div>

      {/* DANH SÁCH BIẾN ĐỘNG ĐÃ GHI NHẬN TRONG NGÀY */}
      <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-4">
        <div className="flex justify-between items-center border-b pb-3">
          <div>
            <h2 className="font-bold text-slate-800 text-base">Lịch sử biến động suất ăn trong ngày ({selectedDate})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Các thay đổi này được áp dụng trực tiếp xuống y lệnh Bếp B1 & Kế hoạch</p>
          </div>
          {adjustments.length > 0 && (
            <button
              onClick={handleClearAllAdjustments}
              className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 px-3.5 py-2 rounded-xl text-xs font-bold border border-rose-200 transition"
            >
              <Trash2 size={14} /> Xóa toàn bộ biến động ngày
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs text-slate-500 uppercase">
              <tr>
                <th className="p-3">Khoa lâm sàng</th>
                <th className="p-3">Loại bữa ăn / Mã chế độ</th>
                <th className="p-3 text-center">Biến động</th>
                <th className="p-3">Nội dung ghi nhận / Nguồn Zalo</th>
                <th className="p-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {adjustments.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/60">
                  <td className="p-3 font-bold text-slate-800">{item.department_name}</td>
                  <td className="p-3 font-semibold text-sky-700">{item.meal_type}</td>
                  <td className="p-3 text-center">
                    <span className={`inline-block px-2.5 py-1 rounded-lg font-black text-xs ${item.quantity < 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {item.quantity > 0 ? `+${item.quantity}` : item.quantity} suất
                    </span>
                  </td>
                  <td className="p-3 text-xs text-slate-600 max-w-xs truncate">{item.reason}</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => handleDeleteSingleAdjustment(item.id)}
                      className="text-rose-500 hover:text-rose-700 p-1 rounded-lg hover:bg-rose-50 transition"
                      title="Xóa dòng này"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {adjustments.length === 0 && !loading && (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-400 text-sm">
                    Chưa có biến động nào được ghi nhận trong ngày hôm nay. Bấm <strong className="text-sky-600">"Nhập nhanh từ Zalo"</strong> để thêm mới.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL NHẬP NHANH ZALO & TÙY CHỈNH THỦ CÔNG */}
      {showZaloModal && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-2xl bg-white shadow-2xl p-5 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-sky-900 text-base flex items-center gap-2">
                <MessageSquareQuote size={20} /> Hộp thông minh Zalo & Tùy chỉnh thủ công (QC)
              </h3>
              <button onClick={() => setShowZaloModal(false)}><X size={20} /></button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1 space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase">1. Dán tin nhắn Zalo khoa phòng</label>
                <textarea
                  rows={6}
                  value={zaloInputText}
                  onChange={(e) => setZaloInputText(e.target.value)}
                  placeholder="VD: Khoa cơ xương khớp xin hủy bn Trịnh Viết Điền bữa chiều nay -1GO01..."
                  className="w-full rounded-xl border p-2.5 text-xs focus:ring-2 focus:ring-sky-500 outline-none"
                />
                <button
                  onClick={handleParseZaloMessage}
                  className="w-full bg-sky-600 hover:bg-sky-700 text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 shadow"
                >
                  <Sparkles size={14} /> Tự động bóc tách vào bảng
                </button>
              </div>

              <div className="md:col-span-2 space-y-2 flex flex-col">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-700 uppercase">2. Kiểm tra & Sửa trực tiếp kết quả trước khi thực thi</label>
                  <button
                    onClick={handleAddManualRow}
                    className="flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2.5 py-1 rounded-lg text-xs font-bold border border-emerald-200"
                  >
                    <Plus size={14} /> Thêm dòng
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto max-h-80 border rounded-xl p-2 space-y-3 bg-slate-50">
                  {zaloManualRows.map((row, index) => (
                    <div key={index} className="bg-white p-3 rounded-xl border shadow-sm space-y-2.5 relative group">
                      <button
                        onClick={() => handleRemoveManualRow(index)}
                        className="absolute top-2 right-2 text-rose-500 hover:text-rose-700 p-1"
                        title="Xóa dòng này"
                      >
                        <Trash2 size={14} />
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pr-6">
                        <div>
                          <span className="text-[10px] font-bold text-slate-500">Khoa lâm sàng</span>
                          <select
                            value={row.department}
                            onChange={(e) => {
                              const val = e.target.value;
                              setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, department: val } : r));
                            }}
                            className="w-full rounded-lg border p-1.5 text-xs font-semibold"
                          >
                            {HOSPITAL_DEPARTMENTS.map(d => (
                              <option key={d.hisCode} value={d.name}>{d.name}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-500">Khung giờ ăn</span>
                          <select
                            value={row.sessionCode}
                            onChange={(e) => {
                              const val = e.target.value;
                              const sessObj = CLINICAL_MEAL_SESSIONS.find(s => s.sessionCode === val);
                              setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, sessionCode: val, sessionLabel: sessObj ? sessObj.label : val } : r));
                            }}
                            className="w-full rounded-lg border p-1.5 text-xs"
                          >
                            {CLINICAL_MEAL_SESSIONS.map(s => (
                              <option key={s.sessionCode} value={s.sessionCode}>{s.label}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <span className="text-[10px] font-bold text-slate-500">Loại biến động</span>
                          <div className="flex rounded-lg border overflow-hidden mt-0.5">
                            <button
                              type="button"
                              onClick={() => setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, type: 'DECREASE' } : r))}
                              className={`flex-1 py-1 text-xs font-bold ${row.type === 'DECREASE' ? 'bg-rose-100 text-rose-700' : 'bg-slate-50 text-slate-500'}`}
                            >
                              Báo hủy (-)
                            </button>
                            <button
                              type="button"
                              onClick={() => setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, type: 'INCREASE' } : r))}
                              className={`flex-1 py-1 text-xs font-bold ${row.type === 'INCREASE' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-50 text-slate-500'}`}
                            >
                              Bổ sung (+)
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1">
                          <div>
                            <span className="text-[10px] font-bold text-slate-500">Mã chế độ</span>
                            <input
                              type="text"
                              value={row.dietCode}
                              onChange={(e) => {
                                const val = e.target.value.toUpperCase();
                                setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, dietCode: val } : r));
                              }}
                              className="w-full rounded-lg border p-1.5 text-xs font-mono font-bold text-amber-800 uppercase"
                              placeholder="GO01"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-500">Số lượng</span>
                            <input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) => {
                                const val = Math.max(1, Number(e.target.value));
                                setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, quantity: val } : r));
                              }}
                              className="w-full rounded-lg border p-1.5 text-xs font-bold text-center"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <span className="text-[10px] font-bold text-slate-500 flex items-center gap-1">
                            <UserCheck size={12} className="text-sky-600" /> Tên bệnh nhân / Ghi chú cụ thể
                          </span>
                          <input
                            type="text"
                            value={row.patientName || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setZaloManualRows(prev => prev.map((r, i) => i === index ? { ...r, patientName: val } : r));
                            }}
                            className="w-full rounded-lg border p-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400"
                            placeholder="Nhập tên bệnh nhân (VD: Trịnh Viết Điền)..."
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                  {zaloManualRows.length === 0 && (
                    <div className="text-center py-8 text-slate-400 text-xs">Chưa có tác vụ nào. Bấm "Thêm dòng" để nhập thủ công.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t mt-auto">
              <button onClick={() => setShowZaloModal(false)} className="px-4 py-2 text-sm font-semibold text-slate-600">Hủy</button>
              <button
                onClick={handleExecuteZaloActions}
                disabled={zaloManualRows.length === 0}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 shadow disabled:opacity-50"
              >
                <CheckCircle size={16} /> Thực thi xuống Bếp B1 & Kế hoạch
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};