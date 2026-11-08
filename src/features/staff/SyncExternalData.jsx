import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Upload, ArrowLeft, CheckCircle, RefreshCw, AlertCircle, Save, XCircle } from 'lucide-react';

export default function SyncExternalData() {
  const navigate = useNavigate();
  const { role, loading: authLoading } = useAuth();
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';

  const [file, setFile] = useState(null);
  const [type, setType] = useState('bank'); // 'bank' | 'insurance'
  const [previewData, setPreviewData] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState(null);
  const [dbStaff, setDbStaff] = useState([]);
  const inputRef = useRef(null);

  useEffect(() => {
    const fetchStaff = async () => {
      const { data } = await supabase.from('staff').select('staff_code, full_name');
      if (data) setDbStaff(data);
    };
    fetchStaff();
  }, []);

  const cleanStr = (s) => String(s || '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]/g, '');

  const parseNum = (val) => {
    if (!val || String(val).includes('#')) return 0;
    if (typeof val === 'number') return val;
    const str = String(val).replace(/,/g, '').replace(/[^\d.-]/g, '');
    const num = Number(str);
    return isNaN(num) ? 0 : num;
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setAnalyzing(true);
    setPreviewData([]);
    setResult(null);

    try {
      const buf = await file.arrayBuffer();
      const XLSX = await import('xlsx');
      const wb = XLSX.read(buf, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

      let headerRowIndex = 0;
      for (let i = 0; i < Math.min(20, rawData.length); i++) {
        const rowStr = cleanStr(rawData[i].join(''));
        if (rowStr.includes('hovaten') || rowStr.includes('hoten') || rowStr.includes('manv')) {
          headerRowIndex = i;
          break;
        }
      }

      const headers = rawData[headerRowIndex] || [];
      
      const findColIndex = (keywords) => {
        return headers.findIndex(h => {
          const cleanH = cleanStr(h);
          return keywords.some(k => cleanH.includes(k));
        });
      };

      let nameIdx = findColIndex(['hovaten', 'hoten']);
      let codeIdx = findColIndex(['manv', 'maso']);
      let ownerIdx = findColIndex(['chutaikhoan']);
      let accIdx = findColIndex(['sotaikhoan']);
      
      if (type === 'bank') {
        if (nameIdx === -1) nameIdx = 0;
        if (ownerIdx === -1) ownerIdx = 1;
        if (accIdx === -1) accIdx = 2;
      }

      const parsedList = [];

      for (let i = headerRowIndex + 1; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length === 0) continue;

        let code = codeIdx !== -1 ? String(row[codeIdx] || '').trim().toUpperCase() : '';
        let name = nameIdx !== -1 ? String(row[nameIdx] || '').trim() : '';
        
        if (!code && !name) continue;

        let bankAccount = '', bankOwner = '';
        let bhxh = 0, bhyt = 0, bhtn = 0;

        if (type === 'bank') {
          bankOwner = String(row[ownerIdx] || '').trim();
          bankAccount = String(row[accIdx] || '').trim();
          
          if (!bankAccount || bankAccount === '0' || bankAccount.includes('#')) continue;
        } else {
          bhxh = parseNum(row[7]);
          bhyt = parseNum(row[8]);
          bhtn = parseNum(row[9]);
          if (bhxh === 0 && bhyt === 0 && bhtn === 0) continue;
        }

        let matchedStaff = null;
        if (code) {
          matchedStaff = dbStaff.find(s => s.staff_code.toUpperCase() === code);
        }
        if (!matchedStaff && name) {
          const cleanName = cleanStr(name);
          matchedStaff = dbStaff.find(s => cleanStr(s.full_name) === cleanName);
        }

        parsedList.push({
          rowIndex: i + 1,
          csvCode: code || '—',
          csvName: name,
          dbStaff: matchedStaff,
          bankAccount: type === 'bank' ? bankAccount : null,
          bankOwner: type === 'bank' ? bankOwner : null,
          bhxh: type === 'insurance' ? bhxh : null,
          bhyt: type === 'insurance' ? bhyt : null,
          bhtn: type === 'insurance' ? bhtn : null,
          status: matchedStaff ? 'matched' : 'not_found'
        });
      }

      if (parsedList.length === 0) {
        throw new Error('Không tìm thấy dòng dữ liệu hợp lệ nào trong file!');
      }

      setPreviewData(parsedList);
    } catch (err) {
      setResult({ success: false, msg: err.message });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCommit = async () => {
    if (!isAdmin) return;
    if (isMockDataEnabled) {
      setResult({ success: false, msg: 'Phiên Mock không được ghi dữ liệu thật. Tắt Mock và đăng nhập tài khoản Supabase ADMIN.' });
      return;
    }
    setSyncing(true);
    setResult(null);

    try {
      const validUpdates = previewData.filter(d => d.status === 'matched');
      
      if (validUpdates.length === 0) throw new Error('Không có dòng nào khớp với nhân viên trong hệ thống để lưu!');

      const updateMap = new Map();
      validUpdates.forEach(d => {
        const staffCode = d.dbStaff.staff_code;
        if (!updateMap.has(staffCode)) {
          // 🟢 FIX LỖI: Bổ sung full_name vào payload để thỏa mãn điều kiện NOT NULL khi UPSERT
          updateMap.set(staffCode, { 
            staff_code: staffCode,
            full_name: d.dbStaff.full_name 
          });
        }
        const current = updateMap.get(staffCode);
        
        if (type === 'bank') {
          current.bank_account = d.bankAccount;
          current.bank_owner_name = d.bankOwner;
        } else {
          current.bhxh_amount = d.bhxh;
          current.bhyt_amount = d.bhyt;
          current.bhtn_amount = d.bhtn;
          current.insurance_amount = d.bhxh + d.bhyt + d.bhtn;
        }
      });

      const payload = Array.from(updateMap.values());

      const { error } = await supabase.from('staff').upsert(payload, { onConflict: 'staff_code' });
      if (error) throw error;

      setResult({ success: true, msg: `Đã đồng bộ thành công ${payload.length} nhân sự!` });
      setPreviewData([]);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setResult({ success: false, msg: err.message });
    } finally {
      setSyncing(false);
    }
  };

  if (authLoading) return <div className="p-6 text-center">Đang kiểm tra quyền...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/staff')} className="p-2 hover:bg-slate-100 rounded-full transition">
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Đồng bộ Dữ liệu Ngoại vi</h1>
          <p className="text-sm text-slate-500">Tự động cập nhật STK và Bảo hiểm từ file Kế toán</p>
        </div>
        {isMockDataEnabled && <p role="alert" className="rounded bg-amber-50 p-3 text-amber-900">Phiên Mock không được đồng bộ dữ liệu thật. Tắt Mock và đăng nhập ADMIN Supabase.</p>}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => { setType('bank'); setFile(null); setPreviewData([]); setResult(null); }}
            className={`flex-1 py-3 rounded-lg border-2 font-medium transition ${type === 'bank' ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            🏦 File Chuyển Khoản (STK)
          </button>
          <button
            onClick={() => { setType('insurance'); setFile(null); setPreviewData([]); setResult(null); }}
            className={`flex-1 py-3 rounded-lg border-2 font-medium transition ${type === 'insurance' ? 'border-emerald-600 bg-emerald-50 text-emerald-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
          >
            🛡️ File Bảo Hiểm (BHXH)
          </button>
        </div>

        {!previewData.length && (
          <>
            <div 
              className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center bg-slate-50 mb-4"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
            >
              <input type="file" ref={inputRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
              <Upload size={32} className="mx-auto text-slate-400 mb-3" />
              <p className="text-slate-600 mb-2">{file ? `📄 ${file.name}` : 'Kéo thả file CSV/Excel vào đây'}</p>
              <button onClick={() => inputRef.current.click()} className="px-4 py-2 bg-slate-200 rounded-lg text-sm font-medium hover:bg-slate-300">Chọn file</button>
            </div>

            {file && (
              <button
                onClick={handleAnalyze}
                disabled={analyzing}
                className="w-full py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {analyzing ? <RefreshCw size={20} className="animate-spin" /> : <CheckCircle size={20} />}
                {analyzing ? 'Đang phân tích...' : 'Phân tích dữ liệu'}
              </button>
            )}
          </>
        )}

        {result && (
          <div className={`mt-4 p-4 rounded-lg border ${result.success ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <p className="font-semibold flex items-center gap-2">
              {result.success ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
              {result.msg}
            </p>
          </div>
        )}
      </div>

      {previewData.length > 0 && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-sm text-amber-800 flex items-center justify-between">
            <span>Đã tìm thấy <b>{previewData.length}</b> dòng dữ liệu. Vui lòng kiểm tra kỹ trước khi lưu.</span>
            <button 
              onClick={handleCommit}
              disabled={syncing || !isAdmin || isMockDataEnabled}
              className="px-4 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 shadow-sm"
            >
              {syncing ? <RefreshCw size={16} className="animate-spin" /> : <Save size={16} />}
              {syncing ? 'Đang lưu...' : 'Xác nhận Đồng bộ'}
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm max-h-[600px]">
            <table className="min-w-full text-sm text-left">
              <thead className="bg-[#0f172a] text-white sticky top-0">
                <tr>
                  <th className="p-3">Dòng</th>
                  <th className="p-3">Họ tên trong File</th>
                  <th className="p-3">Đối chiếu Hệ thống</th>
                  <th className="p-3">Chủ tài khoản</th>
                  <th className="p-3">Số tài khoản</th>
                  <th className="p-3 text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewData.map((row, i) => (
                  <tr key={i} className={row.status === 'matched' ? 'hover:bg-slate-50' : 'bg-red-50/50'}>
                    <td className="p-3 text-slate-500">{row.rowIndex}</td>
                    <td className="p-3 font-medium text-slate-800">{row.csvName}</td>
                    <td className="p-3">
                      {row.dbStaff ? (
                        <span className="font-semibold text-blue-600">{row.dbStaff.full_name} ({row.dbStaff.staff_code})</span>
                      ) : (
                        <span className="text-red-400 italic">Không tìm thấy</span>
                      )}
                    </td>
                    <td className="p-3 text-slate-600 uppercase font-medium">{row.bankOwner || '—'}</td>
                    <td className="p-3 font-mono text-blue-600">{row.bankAccount || '—'}</td>
                    <td className="p-3 text-center">
                      {row.status === 'matched' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-xs bg-emerald-50 px-2 py-1 rounded">
                          <CheckCircle size={14} /> Khớp
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-red-600 font-semibold text-xs bg-red-100 px-2 py-1 rounded">
                          <XCircle size={14} /> Bỏ qua
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}