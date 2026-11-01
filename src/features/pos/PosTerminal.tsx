import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { User, Users, CreditCard, QrCode, Banknote, Utensils } from 'lucide-react';

type Shift = "BREAKFAST" | "LUNCH" | "DINNER" | "NIGHT";
type PaymentMethod = "MEAL_CARD_SCAN" | "QR_TRANSFER" | "CASH" | "VOUCHER";
type CustomerType = "GUEST" | "EMPLOYEE";

export default function PosTerminal({
  cashierId = "00000000-0000-0000-0000-000000000000",
  shift = "LUNCH"
}: {
  cashierId?: string;
  shift?: Shift;
}) {
  const [customerType, setCustomerType] = useState<CustomerType>("GUEST");
  const [payment, setPayment] = useState<PaymentMethod>("CASH");
  const [counters, setCounters] = useState({ guest: 0, employee: 0 });
  const [scanBuffer, setScanBuffer] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState({ text: '', type: '' });
  
  const inputRef = useRef<HTMLInputElement>(null);
  const PRICE = 40000; // Mức giá duy nhất theo thực tế
  const COMBO_ID = "11111111-2222-3333-4444-555555555555"; // Giả sử đây là ID của Suất 40k trong DB

  // Tự động focus vào ô quét thẻ
  useEffect(() => {
    const refocus = setInterval(() => {
      if (document.activeElement !== inputRef.current) inputRef.current?.focus();
    }, 500);
    return () => clearInterval(refocus);
  }, []);

  const submitTransaction = useCallback(
    async (cardRef?: string) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      setToastMsg({ text: '', type: '' });

      // Nếu là Nhân viên, mặc định thanh toán bằng thẻ (để đối soát lương)
      const finalPayment = customerType === "EMPLOYEE" ? "MEAL_CARD_SCAN" : payment;
      const amount = customerType === "EMPLOYEE" ? 0 : PRICE; // Nhân viên tạm tính 0đ trên POS, trừ vào lương sau

      // Cập nhật bộ đếm Optimistic UI
      setCounters(prev => ({
        ...prev,
        [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] + 1
      }));

      const { error } = await supabase.from("sales_transactions").insert({
        combo_id: COMBO_ID,
        shift: shift,
        payment_method: finalPayment,
        quantity: 1,
        total_gross_amount: amount,
        cashier_id: cashierId,
        card_ref: cardRef || (customerType === "EMPLOYEE" ? "EMP_SCAN" : null),
        // Ghi chú để phân biệt khách và nhân viên
        note: customerType === "EMPLOYEE" ? "Suất ăn nhân viên (Định mức ca)" : "Khách lẻ"
      });

      if (error) {
        // Rollback nếu lỗi
        setCounters(prev => ({
          ...prev,
          [customerType === "GUEST" ? "guest" : "employee"]: prev[customerType === "GUEST" ? "guest" : "employee"] - 1
        }));
        setToastMsg({ text: `Lỗi: ${error.message}`, type: 'error' });
      } else {
        setToastMsg({ 
          text: `Đã phát 1 suất ${customerType === "EMPLOYEE" ? "cho Nhân viên" : "Khách"} thành công!`, 
          type: 'success' 
        });
        setTimeout(() => setToastMsg({ text: '', type: '' }), 3000);
      }
      setIsSubmitting(false);
    },
    [customerType, payment, shift, cashierId, isSubmitting]
  );

  const handleScanKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const cardRef = scanBuffer.trim();
      if (cardRef.length >= 4) {
        submitTransaction(cardRef);
        setScanBuffer("");
      }
      return;
    }
    setScanBuffer((prev) => prev + e.key);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white p-4 select-none flex flex-col justify-center items-center">
      
      <div className="w-full max-w-4xl">
        {/* HEADER */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black flex items-center gap-3">
              🍚 QUẦY PHÁT CƠM
            </h1>
            <p className="text-slate-400 mt-1">Ca trực: {shift} | Nhân viên: Admin</p>
          </div>
          <div className="flex gap-4">
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Khách lẻ</div>
              <div className="text-3xl font-black text-blue-400">{counters.guest}</div>
            </div>
            <div className="w-px bg-slate-700"></div>
            <div className="text-right">
              <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">Nhân viên</div>
              <div className="text-3xl font-black text-emerald-400">{counters.employee}</div>
            </div>
          </div>
        </div>

        {/* CHỌN ĐỐI TƯỢNG (KHÁCH / NHÂN VIÊN) */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <button
            onClick={() => { setCustomerType("GUEST"); setPayment("CASH"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "GUEST" ? "bg-blue-600 border-blue-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <Users size={24} /> KHÁCH LẺ (Thu tiền)
          </button>
          <button
            onClick={() => { setCustomerType("EMPLOYEE"); setPayment("MEAL_CARD_SCAN"); }}
            className={`p-4 rounded-xl border-2 transition flex items-center justify-center gap-3 font-bold text-lg
              ${customerType === "EMPLOYEE" ? "bg-emerald-600 border-emerald-400" : "bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700"}`}
          >
            <User size={24} /> NHÂN VIÊN (Định mức ca)
          </button>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* CỘT TRÁI: THÔNG TIN SUẤT ĂN */}
          <div className="col-span-1 space-y-4">
            <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
              <div className="text-slate-400 text-xs mb-2 uppercase tracking-wider">Suất ăn tiêu chuẩn</div>
              <div className="text-xl font-bold mb-1">Cơm Bữa Chính</div>
              <div className="text-emerald-400 font-semibold text-lg">40.000 đ</div>
            </div>

            {customerType === "EMPLOYEE" ? (
              <div className="bg-emerald-900/40 border border-emerald-500/50 rounded-xl p-4 text-center">
                <p className="text-emerald-400 font-bold mb-1">1 Suất / 1 Ca</p>
                <p className="text-xs text-emerald-200/70">Sẽ tự động trừ vào bảng lương cuối tháng</p>
              </div>
            ) : (
              <div className="bg-slate-800 rounded-xl p-4">
                <div className="text-slate-400 text-xs mb-3 uppercase tracking-wider">Hình thức thanh toán</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "CASH", label: "Tiền mặt", icon: <Banknote size={16}/> },
                    { id: "QR_TRANSFER", label: "Chuyển khoản", icon: <QrCode size={16}/> }
                  ].map(p => (
                    <button
                      key={p.id}
                      onClick={() => setPayment(p.id as PaymentMethod)}
                      className={`py-3 rounded-lg text-sm font-bold transition flex flex-col items-center justify-center gap-1
                        ${payment === p.id ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-400 hover:bg-slate-600"}`}
                    >
                      {p.icon} {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: QUÉT THẺ VÀ NÚT PHÁT */}
          <div className="col-span-2 space-y-4">
            {/* Ô QUÉT THẺ (Chỉ hiện khi là Nhân viên, hoặc hiện mờ để quẹt thẻ khách) */}
            <div className={`rounded-xl p-4 border-2 transition ${customerType === "EMPLOYEE" ? "bg-emerald-900/30 border-emerald-500" : "bg-slate-800 border-slate-600"}`}>
              <div className={`text-xs mb-2 font-semibold ${customerType === "EMPLOYEE" ? "text-emerald-400" : "text-slate-400"}`}>
                ⚡ QUẸT THẺ NHÂN VIÊN (Tự động Enter)
              </div>
              <input
                ref={inputRef}
                type="text"
                onKeyDown={handleScanKeyDown}
                className="w-full bg-transparent border-0 outline-none text-2xl font-mono placeholder:text-slate-600 text-white"
                placeholder="Quẹt thẻ tại đây..."
                autoFocus
              />
              {scanBuffer && (
                <div className="text-xs text-emerald-400 mt-1 font-mono">→ {scanBuffer}</div>
              )}
            </div>

            {/* NÚT PHÁT CƠM */}
            <button
              onClick={() => submitTransaction()}
              disabled={isSubmitting}
              className={`w-full h-40 rounded-2xl text-3xl font-black shadow-lg transition active:scale-95 disabled:opacity-50 flex flex-col items-center justify-center gap-2
                ${customerType === "EMPLOYEE" ? "bg-emerald-500 hover:bg-emerald-400 text-slate-900" : "bg-blue-600 hover:bg-blue-500 text-white"}`}
            >
              {isSubmitting ? "⏳ ĐANG LƯU..." : (
                <>
                  <Utensils size={40} />
                  PHÁT 1 SUẤT
                </>
              )}
            </button>
          </div>
        </div>

        {/* THÔNG BÁO */}
        {toastMsg.text && (
          <div className={`mt-6 p-4 rounded-xl text-center font-bold text-lg animate-pulse ${toastMsg.type === 'error' ? 'bg-red-500/20 text-red-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
            {toastMsg.text}
          </div>
        )}

      </div>
    </div>
  );
}