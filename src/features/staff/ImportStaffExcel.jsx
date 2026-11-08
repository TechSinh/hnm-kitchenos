import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isMockDataEnabled, supabase } from '../../lib/supabase'; 
import { syncStaffToProfiles } from '../../lib/staffDirectory';
import { useAuth } from '../../contexts/AuthContext';

const parseCSV = (text) => {
  let result = []; let row = []; let cur = ''; let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    let c = text[i]; let next = text[i + 1];
    if (inQuotes) {
      if (c === '"' && next === '"') { cur += '"'; i++; }
      else if (c === '"') { inQuotes = false; }
      else { cur += c; }
    } else {
      if (c === '"') { inQuotes = true; }
      else if (c === ',') { row.push(cur); cur = ''; }
      else if (c === '\n' || c === '\r') {
        if (cur !== '' || row.length > 0) { row.push(cur); result.push(row); row = []; cur = ''; }
        if (c === '\r' && next === '\n') i++;
      } else { cur += c; }
    }
  }
  if (cur !== '' || row.length > 0) { row.push(cur); result.push(row); }
  return result;
};

export default function ImportStaffExcel() {
  const navigate = useNavigate();
  const { role, loading: authLoading } = useAuth();
  const isAdmin = role?.toUpperCase() === 'ADMIN' || role?.toUpperCase() === 'QUẢN TRỊ VIÊN';
  
  const [file, setFile] = useState(null);
  const [rows, setRows] = useState([]);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const parseNum = (val) => {
    if (val === null || val === undefined || val === '') return 0;
    if (typeof val === 'number') return val;
    if (val instanceof Date) return 0;
    const cleanStr = String(val).replace(/,/g, '').replace(/[^\d.-]/g, '');
    const num = parseFloat(cleanStr);
    return isNaN(num) ? 0 : num;
  };

  const handleFile = useCallback(async (f) => {
    if (!f) return;
    setParsing(true);
    setRows([]);
    setFile(f);

    try {
      let rawData = [];
      if (f.name.toLowerCase().endsWith('.csv')) {
        const text = await f.text();
        const cleanText = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
        rawData = parseCSV(cleanText);
      } else {
        const buf = await f.arrayBuffer();
        const XLSX = await import('xlsx');
        const wb = XLSX.read(buf, { type: 'array', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        rawData = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      }
      
      let headerRowIndex = 0;
      for (let i = 0; i < Math.min(20, rawData.length); i++) {
        const rowStr = String(rawData[i].join('')).toLowerCase();
        if (rowStr.includes('mã nv') || rowStr.includes('mã nv')) {
          headerRowIndex = i;
          break;
        }
      }

      const findCol = (keywords, defaultIdx) => {
        for (let r = headerRowIndex; r <= headerRowIndex + 1; r++) {
          if (!rawData[r]) continue;
          for (let i = 0; i < rawData[r].length; i++) {
            const val = String(rawData[r][i]).toLowerCase().trim();
            if (keywords.some(k => val.includes(k))) return i;
          }
        }
        return defaultIdx;
      };

      const col = {
        staff_code: findCol(['mã nv'], 2),
        full_name: findCol(['họ và tên'], 3),
        position: findCol(['chức danh'], 4),
        // 🟢 ĐỌC CHÍNH XÁC CỘT M (Tổng thu nhập)
        agree_income: findCol(['tổng thu nhập'], 12), 
        work_days: findCol(['công tính lương'], 19),
        ot_hour_1: findCol(['ngày thường'], 25),
        ot_total_amount: findCol(['tổng tiền thêm giờ'], 31),
        allowances: findCol(['tổng các khoản pc'], 36),
        net_income: findCol(['tn thực lĩnh', 'thực lĩnh'], 44),
      };

      const parsed = [];
      for (let i = headerRowIndex + 2; i < rawData.length; i++) {
        const row = rawData[i];
        if (!row || row.length < 10) continue;

        const tt = String(row[1] || '').trim();
        const staffCode = String(row[col.staff_code] || '').trim().toUpperCase();
        const fullName = String(row[col.full_name] || '').trim();
        
        if (!staffCode || !fullName || tt === '' || isNaN(Number(tt))) continue;
        if (staffCode.includes('#REF!') || staffCode.includes('#N/A')) continue;

        parsed.push({
          staff_code: staffCode,
          full_name: fullName,
          position: String(row[col.position] || '').trim(),
          agree_income: parseNum(row[col.agree_income]), // Lấy từ cột M
          work_days: parseNum(row[col.work_days]),
          ot_hour_1: parseNum(row[col.ot_hour_1]),
          ot_total_amount: parseNum(row[col.ot_total_amount]),
          allowances: parseNum(row[col.allowances]),
          net_income: parseNum(row[col.net_income]),
          status: 'active',
          payment_status: 'pending',
          _rowIndex: i + 1
        });
      }

      setRows(parsed);
    } catch (err) {
      alert('Lỗi đọc file: ' + err.message);
    } finally {
      setParsing(false);
    }
  }, []);

  const handleImport = async () => {
    if (rows.length === 0 || !isAdmin) return;
    if (isMockDataEnabled) {
      alert('Phiên Mock không được ghi dữ liệu thật. Tắt VITE_ENABLE_MOCK_DATA và đăng nhập tài khoản Supabase ADMIN để import.');
      return;
    }

    setImporting(true);
    setProgress(0);
    
    const CHUNK = 100;
    let ok = 0;

    const ALLOWED_COLUMNS = [
      'staff_code', 'full_name', 'position', 'status', 'payment_status',
      'agree_income', 'work_days', 'ot_hour_1', 'ot_total_amount',
      'allowances', 'net_income'
    ];
    
    try {
    for (let i = 0; i < rows.length; i += CHUNK) {
      const chunk = rows.slice(i, i + CHUNK).map((r) => {
        const cleanRow = {};
        ALLOWED_COLUMNS.forEach((col) => {
          if (r[col] !== undefined) cleanRow[col] = r[col];
        });
        return cleanRow;
      });
      
      const { error } = await supabase.from('staff').upsert(chunk, { onConflict: 'staff_code' });
      
      if (error) throw error;
      ok += chunk.length;
      setProgress(Math.round((ok / rows.length) * 100));
    }

    await syncStaffToProfiles(rows);
    alert(`Đã import thành công ${ok} nhân sự!`);
    navigate('/staff');
    } catch (error) {
      alert(`Import chưa hoàn tất: ${error.message}. Đã ghi ${ok}/${rows.length} dòng vào staff; cần đối chiếu staff và hồ sơ trước khi thử lại.`);
    } finally {
      setImporting(false);
    }
  };

  if (authLoading) return <div className="p-6 text-center text-slate-500">Đang kiểm tra quyền...</div>;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Import Bảng Lương</h1>
        </div>
        {isMockDataEnabled && <p role="alert" className="rounded bg-amber-50 p-3 text-amber-900">Phiên Mock chỉ xem trước, không import vào Supabase. Tắt Mock và đăng nhập ADMIN thật để ghi dữ liệu.</p>}
        <button onClick={() => navigate('/staff')} className="px-4 py-2 border rounded-lg hover:bg-slate-50 text-sm font-medium">← Quay lại</button>
      </div>

      <div 
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
        className={`border-2 border-dashed rounded-xl p-10 text-center transition ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50'}`}
      >
        <input type="file" ref={inputRef} accept=".xlsx, .xls, .csv" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
        <p className="mb-3 text-slate-600">{file ? `📄 ${file.name}` : 'Kéo thả file Bảng Lương vào đây'}</p>
        <button onClick={() => inputRef.current.click()} className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Chọn file từ máy</button>
      </div>

      {parsing && <p className="text-blue-600 font-medium">Đang phân tích dữ liệu...</p>}

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex gap-4">
            <span className="px-3 py-1 bg-slate-100 rounded-full text-sm font-medium">Dòng nhân sự hợp lệ: {rows.length}</span>
          </div>

          <div className="max-h-[600px] overflow-auto border rounded-lg shadow-sm">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-[#0f172a] text-white sticky top-0 z-10">
                <tr>
                  <th className="p-3">Mã NV</th>
                  <th className="p-3">Họ Tên</th>
                  <th className="p-3 text-right">Thu nhập thỏa thuận</th>
                  <th className="p-3 text-right">Công</th>
                  <th className="p-3 text-right text-indigo-400">Giờ làm thêm</th>
                  <th className="p-3 text-right text-amber-400">Phụ cấp</th>
                  <th className="p-3 text-right text-emerald-400 font-bold">Thực lĩnh</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50">
                    <td className="p-3 font-medium text-blue-600">{r.staff_code}</td>
                    <td className="p-3 font-semibold">{r.full_name}</td>
                    <td className="p-3 text-right font-medium text-slate-700">{new Intl.NumberFormat('vi-VN').format(r.agree_income)}</td>
                    <td className="p-3 text-right">{r.work_days}</td>
                    <td className="p-3 text-right font-bold text-indigo-600">{r.ot_hour_1 > 0 ? r.ot_hour_1 : '—'}</td>
                    <td className="p-3 text-right font-medium text-amber-600">{new Intl.NumberFormat('vi-VN').format(r.allowances)}</td>
                    <td className="p-3 text-right font-bold text-emerald-600">{new Intl.NumberFormat('vi-VN').format(r.net_income)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <button 
              onClick={handleImport} 
              disabled={importing || !isAdmin || isMockDataEnabled}
              className="px-6 py-2 bg-amber-500 text-slate-900 font-bold rounded-lg hover:bg-amber-400 disabled:opacity-50"
            >
              {importing ? `Đang lưu... ${progress}%` : `Xác nhận Import ${rows.length} dòng`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}