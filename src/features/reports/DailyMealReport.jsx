import React, { useState, useRef, useEffect } from 'react';
import { Upload, Download, FileSpreadsheet, Printer, FileUp, Calendar, Trash2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import ErrorBoundary from '../../components/ErrorBoundary';
import { confirmAction } from '../../components/ui/ConfirmDialog';

const STORAGE_KEY = 'hnm_daily_meal_report_cache';

export default function DailyMealReport() {
  const [reportData, setReportData] = useState(null);
  const [fileName, setFileName] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const fileInputRef = useRef(null);

  // Khôi phục dữ liệu từ localStorage khi F5
  useEffect(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.reportData) {
          setReportData(parsed.reportData);
          setFileName(parsed.fileName || '');
          setSelectedDate(parsed.selectedDate || '');
        }
      }
    } catch (e) {
      console.error('Lỗi khôi phục dữ liệu:', e);
    }
  }, []);

  // Tự động lưu vào localStorage
  useEffect(() => {
    if (reportData) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          reportData,
          fileName,
          selectedDate
        }));
      } catch (e) {
        console.error('Lỗi lưu cache:', e);
      }
    }
  }, [reportData, fileName, selectedDate]);

  const handleClearData = async () => {
    if (!(await confirmAction('Bạn có chắc muốn xóa toàn bộ dữ liệu báo cáo đang lưu?'))) return;
    localStorage.removeItem(STORAGE_KEY);
    setReportData(null);
    setFileName('');
    setSelectedDate('');
    toast.success('Đã xóa dữ liệu báo cáo');
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    reader.onload = (evt) => {
      try {
        const bstr = evt.target.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

        const headerIndex = rows.findIndex(r => String(r[1] || '').trim().includes('Tên khoa'));
        if (headerIndex === -1) {
          toast.error("Không tìm thấy dòng tiêu đề 'Tên khoa'. Vui lòng kiểm tra lại file Excel!");
          return;
        }

        const hospitalName = rows[1][0] || 'BỆNH VIỆN BẠCH MAI CƠ SỞ NINH BÌNH';
        const deptHeaderTitle = rows[4][0] || 'SỐ LIỆU CHẾ ĐỘ ĂN - BỮA';
        const dateRange = rows[5][0] || '';
        
        const dateMatch = dateRange.match(/(\d{2})\/(\d{2})\/(\d{4})/);
        if (dateMatch) {
          setSelectedDate(`${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`);
        }

        const headerRow = rows[headerIndex];
        const totalColIndex = headerRow.findIndex(cell => String(cell).trim() === 'Tổng số');
        if (totalColIndex === -1) {
          toast.error("Không tìm thấy cột 'Tổng số' trong file Excel!");
          return;
        }

        const dietCodesRow = rows[headerIndex + 1];
        const dietCodes = [];
        for (let i = 2; i < totalColIndex; i++) {
          const code = String(dietCodesRow[i] || '').trim();
          if (code) {
            dietCodes.push({ index: i, code: code });
          }
        }

        const tableData = [];
        for (let i = headerIndex + 2; i < rows.length; i++) {
          const row = rows[i];
          if (row.length === 0 || (!row[0] && !row[1] && !row[totalColIndex])) continue;
          if (String(row[0] || '').includes('Người tạo') || String(row[1] || '').includes('Người tạo')) break;

          const stt = row[0];
          const deptName = String(row[1] || '').trim();
          if (!stt && (deptName === '' || deptName.toUpperCase().includes('TỔNG'))) continue;

          if (stt) {
            tableData.push({
              stt: stt,
              deptName: deptName.replace(' (CSNB)', ''),
              values: dietCodes.map(dc => Number(row[dc.index]) || 0),
              total: Number(row[totalColIndex]) || 0 
            });
          }
        }

        const calculatedTotalRow = { stt: '', deptName: 'TỔNG CỘNG', values: [], total: 0 };
        dietCodes.forEach((_, colIndex) => {
          let colSum = tableData.reduce((sum, row) => sum + row.values[colIndex], 0);
          calculatedTotalRow.values.push(colSum);
        });
        calculatedTotalRow.total = tableData.reduce((sum, row) => sum + row.total, 0);

        setReportData({
          hospitalName,
          title: deptHeaderTitle,
          dateRange,
          dietCodes,
          tableData,
          totalRow: calculatedTotalRow
        });

        toast.success("Import dữ liệu báo cáo thành công!");
      } catch (error) {
        console.error(error);
        toast.error("Có lỗi xảy ra khi đọc file Excel.");
      }
    };

    reader.readAsBinaryString(file);
    e.target.value = null; 
  };

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setSelectedDate(newDate);
    if (reportData && newDate) {
      const [year, month, day] = newDate.split('-');
      setReportData(prev => ({
        ...prev,
        dateRange: `Từ ${day}/${month}/${year} đến ${day}/${month}/${year}`
      }));
    }
  };

  const handleExportExcel = () => {
    if (!reportData) return;
    const wsData = [];
    wsData.push([reportData.hospitalName]);
    wsData.push(['']);
    wsData.push([reportData.title]);
    wsData.push([reportData.dateRange]);
    wsData.push(['']);
    wsData.push(['STT', 'Tên khoa', ...reportData.dietCodes.map(d => d.code), 'Tổng số', 'Ghi chú']);
    
    reportData.tableData.forEach(row => {
      wsData.push([row.stt, row.deptName, ...row.values, row.total, '']);
    });
    wsData.push(['', reportData.totalRow.deptName, ...reportData.totalRow.values, reportData.totalRow.total, '']);

    const ws = XLSX.utils.aoa_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'BaoCaoSuatAn');
    ws['!cols'] = [{ wch: 5 }, { wch: 35 }, ...reportData.dietCodes.map(() => ({ wch: 10 })), { wch: 12 }, { wch: 15 }];

    XLSX.writeFile(wb, `Bao_cao_suat_an_${selectedDate || new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success("Đã xuất file Excel!");
  };

  return (
    <ErrorBoundary>
      {/* 🟢 CSS IN ẤN ĐÃ ĐƯỢC VIẾT LẠI HOÀN TOÀN */}
      <style>{`
        @media print {
          @page { 
            size: A4 landscape; 
            margin: 5mm; 
          }
          body { 
            -webkit-print-color-adjust: exact !important; 
            print-color-adjust: exact !important; 
            background: white !important; 
            margin: 0 !important; 
            padding: 0 !important; 
          }
          /* Ẩn các thành phần không cần thiết */
          .print-hide { display: none !important; }
          
          /* Xóa bỏ mọi rào cản về kích thước, thanh cuộn */
          .print-wrapper {
            overflow: visible !important;
            max-height: none !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            width: 100% !important;
          }

          .print-table-container {
            overflow: visible !important;
            max-height: none !important;
          }

          /* Cấu hình lại bảng để tự động co giãn vừa khít 1 trang A4 */
          .print-table {
            width: 100% !important;
            max-width: 100% !important;
            font-size: 6.5px !important; /* Thu nhỏ font chữ tối đa */
            border-collapse: collapse !important;
            table-layout: auto !important; /* Quan trọng: Tự động chia cột theo nội dung */
          }

          .print-table th,
          .print-table td {
            padding: 1px 2px !important;
            position: static !important; /* Bỏ ghim (sticky) khi in */
            white-space: normal !important;
            word-break: break-word !important;
            text-align: center !important;
            min-width: 0 !important; /* Bỏ min-width để bảng không bị tràn */
            border: 1px solid black !important;
            box-shadow: none !important;
            background: transparent !important;
          }

          /* Cố định độ rộng cột Tên Khoa để không bị bóp méo */
          .print-table th:nth-child(2),
          .print-table td:nth-child(2) {
            width: 120px !important;
            text-align: left !important;
          }
          
          /* Ẩn sidebar và header của web nếu có */
          aside, header, nav {
            display: none !important;
          }
        }
      `}</style>

      <div className="min-h-screen bg-slate-50 p-4 md:p-6 print:bg-white print:p-0">
        
        {/* HEADER & ACTIONS */}
        <div className="print-hide mb-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
              <FileSpreadsheet className="w-7 h-7 text-indigo-600" /> Báo cáo Suất ăn Hàng ngày
            </h1>
            <p className="text-slate-500 mt-1 text-sm">Dành cho Ban Giám đốc & Kế toán (Dạng bảng Pivot)</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2">
              <Calendar className="w-4 h-4 text-slate-500" />
              <input aria-label="Chọn ngày" 
                type="date" 
                lang="vi"
                value={selectedDate}
                onChange={handleDateChange}
                className="bg-transparent text-sm font-semibold text-slate-700 outline-none cursor-pointer w-32"
              />
            </div>

            <input aria-label="Chọn tệp" type="file" accept=".xlsx, .xls" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="max-md:min-h-11 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 flex items-center gap-2 shadow-sm transition"
            >
              <FileUp className="w-4 h-4" /> Import Excel
            </button>
            
            {reportData && (
              <button 
                onClick={handleClearData}
                className="max-md:min-h-11 px-3 py-2 bg-rose-50 text-rose-600 border border-rose-200 rounded-lg text-sm font-bold hover:bg-rose-100 flex items-center gap-2"
                title="Xóa dữ liệu đã lưu"
              >
                <Trash2 className="w-4 h-4" /> Xóa
              </button>
            )}
            
            <button 
              onClick={handleExportExcel}
              disabled={!reportData}
              className={`max-md:min-h-11 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition ${
                reportData ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Download className="w-4 h-4" /> Xuất Excel
            </button>

            <button 
              onClick={() => window.print()}
              disabled={!reportData}
              className={`max-md:min-h-11 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-sm transition ${
                reportData ? 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-50' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Printer className="w-4 h-4" /> In Báo Cáo
            </button>
          </div>
        </div>

        {/* EMPTY STATE */}
        {!reportData && (
          <div className="print-hide bg-white rounded-xl border border-slate-200 border-dashed p-12 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4">
              <Upload className="w-8 h-8 text-indigo-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-700 mb-1">Chưa có dữ liệu báo cáo</h3>
            <p className="text-slate-500 max-w-md mb-6">
              Vui lòng chọn file Excel (.xlsx) được xuất từ hệ thống HIS để bắt đầu xem báo cáo Pivot Table.
            </p>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="max-md:min-h-11 px-5 py-2.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg font-bold hover:bg-indigo-100 transition"
            >
              Chọn File Ngay
            </button>
          </div>
        )}

        {/* REPORT TABLE (PIVOT) */}
        {reportData && (
          <div className="print-wrapper bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            
            <div className="p-6 text-center border-b border-slate-200 print:border-b-2 print:border-black print:pb-2 print:pt-0">
              <h2 className="text-sm font-bold uppercase text-slate-800">{reportData.hospitalName}</h2>
              <h3 className="text-lg font-black uppercase text-slate-900 mt-2 print:text-base print:mt-1">{reportData.title}</h3>
              <p className="text-sm italic font-semibold text-slate-700 mt-1">{reportData.dateRange}</p>
            </div>

            <div className="print-table-container overflow-x-auto w-full max-h-[75vh] print:overflow-visible print:max-h-none">
              <table className="print-table w-full text-left text-sm border-collapse min-w-max print:min-w-0">
                <thead className="bg-slate-100 sticky top-0 z-20 shadow-sm print:static">
                  <tr>
                    <th className="px-2 py-2 font-bold text-slate-700 text-center border border-slate-300 w-12 sticky left-0 bg-slate-100 z-30 print:static">STT</th>
                    <th className="px-3 py-2 font-bold text-slate-700 border border-slate-300 min-w-[220px] sticky left-[48px] bg-slate-100 z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] print:static print:shadow-none">Tên khoa</th>
                    
                    {reportData.dietCodes.map((dc, idx) => (
                      <th key={idx} className="px-2 py-2 font-bold text-slate-700 text-center border border-slate-300 min-w-[90px] text-xs">
                        {dc.code}
                      </th>
                    ))}
                    
                    <th className="px-2 py-2 font-black text-slate-900 text-center border border-slate-300 bg-[#fff2cc] min-w-[80px] sticky right-[100px] z-20 print:static">Tổng số</th>
                    <th className="px-2 py-2 font-bold text-slate-700 text-center border border-slate-300 min-w-[100px] sticky right-0 bg-slate-100 z-20 print:static">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportData.tableData.map((row, rowIndex) => (
                    <tr key={rowIndex} className="hover:bg-blue-50/30 transition-colors">
                      <td className="px-2 py-2 text-center border border-slate-200 text-slate-500 sticky left-0 bg-white z-10 print:static">{row.stt}</td>
                      <td className="px-3 py-2 font-semibold text-slate-800 border border-slate-200 sticky left-[48px] bg-white z-10 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] print:static print:shadow-none">
                        {row.deptName}
                      </td>
                      
                      {row.values.map((val, colIndex) => (
                        <td key={colIndex} className={`px-2 py-2 text-center border border-slate-200 ${val > 0 ? 'font-bold text-slate-800' : 'text-slate-300'}`}>
                          {val > 0 ? val : ''}
                        </td>
                      ))}
                      
                      <td className="px-2 py-2 text-center border border-slate-200 font-bold text-slate-900 bg-[#fff2cc]/30 sticky right-[100px] z-10 print:static">
                        {row.total > 0 ? row.total : ''}
                      </td>
                      <td className="px-2 py-2 border border-slate-200 sticky right-0 bg-white z-10 print:static"></td>
                    </tr>
                  ))}
                </tbody>
                
                <tfoot className="bg-slate-100 sticky bottom-0 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] print:static print:shadow-none">
                  <tr>
                    <td className="px-2 py-3 border border-slate-300 bg-slate-100 sticky left-0 z-30 print:static"></td>
                    <td className="px-3 py-3 font-black text-slate-800 border border-slate-300 uppercase text-right sticky left-[48px] bg-slate-100 z-30 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] print:static print:shadow-none">
                      {reportData.totalRow.deptName}
                    </td>
                    
                    {reportData.totalRow.values.map((val, idx) => (
                      <td key={idx} className="px-2 py-3 text-center border border-slate-300 font-black text-slate-900 text-sm bg-slate-200">
                        {val > 0 ? val : ''}
                      </td>
                    ))}
                    
                    <td className="px-2 py-3 text-center border border-slate-300 font-black text-slate-900 text-base bg-[#fff2cc] sticky right-[100px] z-20 print:static">
                      {reportData.totalRow.total}
                    </td>
                    <td className="px-2 py-3 border border-slate-300 sticky right-0 bg-slate-100 z-20 print:static"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {reportData && (
          <div className="print-hide mt-4 flex justify-between text-xs text-slate-500 italic px-2">
            <span>Tên file: {fileName}</span>
            <span>* Dữ liệu được lưu tạm trên trình duyệt. Bấm "Xóa" để làm mới.</span>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}