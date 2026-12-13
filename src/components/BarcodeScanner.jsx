import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera, ImagePlus, SwitchCamera, AlertCircle } from 'lucide-react';

const FORMATS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_39,
];

export default function BarcodeScanner({ onScanSuccess, onClose }) {
  const readerId = 'hnm-barcode-reader';
  const scannerRef = useRef(null);
  const onSuccessRef = useRef(onScanSuccess);
  const handledRef = useRef(false);
  const fileInputRef = useRef(null);

  const [facingMode, setFacingMode] = useState('environment');
  const [statusMsg, setStatusMsg] = useState('Đang khởi động camera...');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    onSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  const stopAndClearScanner = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (!inst) return;
    try {
      if (inst.isScanning) {
        await inst.stop();
      }
    } catch {
      // Bỏ qua lỗi nếu camera chưa chạy
    }
    try {
      await inst.clear();
    } catch {
      // Bỏ qua lỗi dọn dẹp
    }
  }, []);

  const handleDecoded = useCallback(
    async (decodedText) => {
      if (handledRef.current) return;
      const clean = String(decodedText || '').trim();
      if (!clean) return;
      handledRef.current = true;
      await stopAndClearScanner();
      onSuccessRef.current?.(clean);
    },
    [stopAndClearScanner]
  );

  useEffect(() => {
    let active = true;
    handledRef.current = false;
    setErrorMsg('');
    setStatusMsg('Đang mở camera...');

    const startCamera = async () => {
      await stopAndClearScanner();
      if (!active) return;

      const container = document.getElementById(readerId);
      if (container) container.innerHTML = '';

      const html5Qr = new Html5Qrcode(readerId, {
        formatsToSupport: FORMATS,
        verbose: false,
      });
      scannerRef.current = html5Qr;

      try {
        await html5Qr.start(
          { facingMode },
          {
            fps: 12,
            qrbox: (viewWidth, viewHeight) => {
              const minSide = Math.min(viewWidth || 280, viewHeight || 280);
              const size = Math.max(180, Math.min(280, Math.floor(minSide * 0.72)));
              return { width: size, height: Math.floor(size * 0.65) };
            },
          },
          (decodedText) => {
            handleDecoded(decodedText);
          },
          () => {
            // Đang dò mã
          }
        );
        if (active) {
          setStatusMsg('Đưa mã vạch hoặc QR vào khung quét');
        }
      } catch (err) {
        if (!active) return;
        const raw = String(err?.message || err || '');
        setStatusMsg('');
        if (raw.toLowerCase().includes('permission') || raw.toLowerCase().includes('notallowed')) {
          setErrorMsg(
            'Trình duyệt đang chặn quyền Camera. Hãy cấp quyền Camera cho trang web hoặc chọn ảnh bên dưới.'
          );
        } else {
          setErrorMsg(
            'Không mở được camera trực tiếp (có thể thiết bị khóa/không có camera). Bạn vẫn có thể chọn ảnh mã vạch/QR.'
          );
        }
      }
    };

    startCamera();

    return () => {
      active = false;
      stopAndClearScanner();
    };
  }, [facingMode, handleDecoded, stopAndClearScanner]);

  const handleFileScan = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setStatusMsg('Đang đọc mã từ ảnh...');
    try {
      await stopAndClearScanner();
      const container = document.getElementById(readerId);
      if (container) container.innerHTML = '';

      const tempScanner = new Html5Qrcode(readerId, {
        formatsToSupport: FORMATS,
        verbose: false,
      });
      const result = await tempScanner.scanFile(file, true);
      try {
        await tempScanner.clear();
      } catch {
        // ignore
      }
      await handleDecoded(result);
    } catch (err) {
      setStatusMsg('');
      setErrorMsg(
        `Không nhận diện được mã trong ảnh: ${err?.message || 'Hãy chụp rõ mã hơn'}`
      );
    }
  };

  const handleCloseClick = async () => {
    await stopAndClearScanner();
    onClose?.();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 z-[100] flex items-center justify-center p-4 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col">
        <div className="bg-slate-800 p-4 flex justify-between items-center text-white">
          <h3 className="font-bold text-base sm:text-lg flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            Quét mã vạch / QR Code
          </h3>
          <button
            type="button"
            onClick={handleCloseClick}
            className="max-md:min-h-11 max-md:min-w-11 p-1.5 hover:bg-slate-700 rounded-lg"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-slate-50 space-y-3">
          <div
            id={readerId}
            className="w-full min-h-[240px] bg-slate-900 rounded-xl overflow-hidden border-2 border-blue-500 flex items-center justify-center"
          />

          {statusMsg && (
            <p className="text-center text-xs font-semibold text-slate-600">{statusMsg}</p>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              className="max-md:min-h-11 py-2.5 px-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <SwitchCamera className="w-4 h-4" />
              Đổi camera
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="max-md:min-h-11 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <ImagePlus className="w-4 h-4" />
              Chọn ảnh mã
            </button>
          </div>

          <input aria-label="Chọn tệp"
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileScan}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
