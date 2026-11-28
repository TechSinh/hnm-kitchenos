import React, { useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X } from 'lucide-react';

export default function BarcodeScanner({ onScanSuccess, onClose }) {
  useEffect(() => {
    // Khởi tạo Camera
    const scanner = new Html5QrcodeScanner("reader", { 
      fps: 10, 
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    }, /* verbose= */ false);

    scanner.render(
      (decodedText) => {
        scanner.clear(); // Tắt camera sau khi quét thành công
        onScanSuccess(decodedText); // Trả kết quả về cho component cha
      },
      (error) => {
        // Bỏ qua lỗi khi đang dò (chưa tìm thấy mã)
      }
    );

    // Dọn dẹp khi đóng modal
    return () => {
      scanner.clear().catch(error => console.error("Lỗi tắt camera", error));
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="bg-slate-800 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-lg">Quét mã vạch / QR Code</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-700 rounded-lg"><X className="w-5 h-5"/></button>
        </div>
        <div className="p-4 bg-slate-50">
          <div id="reader" className="w-full rounded-xl overflow-hidden border-2 border-blue-500"></div>
          <p className="text-center text-sm text-slate-500 mt-4">Đưa camera lại gần mã vạch trên bao bì</p>
        </div>
      </div>
    </div>
  );
}