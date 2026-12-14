import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { vietnamDate } from '../../utils/vietnamDate.mjs';

const inputStyle = 'mt-1 w-full rounded border p-2';

export default function SupplierRating() {
  const [suppliers, setSuppliers] = useState([]);
  const [supplier, setSupplier] = useState('');
  const [score, setScore] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [scoreError, setScoreError] = useState('');
  const [scoreLoading, setScoreLoading] = useState(false);
  const refreshId = useRef(0);
  const [form, setForm] = useState({
    start: vietnamDate(),
    end: vietnamDate(),
    quality: '',
    delivery: '',
    cooperation: '',
    code: '',
    date: vietnamDate(),
    location: '',
    description: ''
  });
  const [assessmentKey, setAssessmentKey] = useState(() => crypto.randomUUID());
  const [ncrKey, setNcrKey] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);

  const update = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setAssessmentKey(crypto.randomUUID());
    setNcrKey(crypto.randomUUID());
  };

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase
        .from('suppliers')
        .select('supplier_id,supplier_name')
        .order('supplier_name');
      if (error) {
        toast.error('Khong tai duoc NCC: ' + error.message);
      } else {
        setSuppliers(data || []);
      }
    };
    load();
  }, []);

  const refresh = async (id) => {
    const request = ++refreshId.current;
    setScore(null);
    setHistory([]);
    setHistoryError('');
    setScoreError('');
    if (!id) {
      setScoreLoading(false);
      return;
    }
    setScoreLoading(true);
    const [scoreResult, historyResult] = await Promise.all([
      supabase.rpc('fn_supplier_current_score', { p_supplier: id }),
      supabase
        .from('hnm_supplier_assessments')
        .select('id,period_start,period_end,quality,delivery,cooperation,created_at')
        .eq('supplier_id', id)
        .order('created_at', { ascending: false })
        .limit(50)
    ]);
    if (request !== refreshId.current) return;
    setScoreLoading(false);
    if (scoreResult.error) setScoreError(scoreResult.error.message);
    else setScore(scoreResult.data && scoreResult.data[0] ? scoreResult.data[0] : null);
    if (historyResult.error) setHistoryError(historyResult.error.message);
    else setHistory(historyResult.data || []);
  };

  const selectSupplier = async (value) => {
    setSupplier(value);
    setAssessmentKey(crypto.randomUUID());
    setNcrKey(crypto.randomUUID());
    await refresh(value);
  };

  const save = async (type) => {
    if (!supplier) {
      toast.error('Chon nha cung cap.');
      return;
    }
    if (type === 'assessment') {
      var missing = false;
      var fields = ['quality', 'delivery', 'cooperation'];
      for (var i = 0; i < fields.length; i++) {
        if (form[fields[i]] === '') missing = true;
      }
      if (missing || !form.start || !form.end) {
        toast.error('Nhap du ky danh gia va ba diem.');
        return;
      }
    }
    if (type === 'ncr') {
      if (!form.code.trim() || !form.date || !form.location.trim() || !form.description.trim()) {
        toast.error('Nhap ma, ngay, kho va noi dung NCR C.5.01-BM.');
        return;
      }
    }
    setBusy(true);
    try {
      var request;
      if (type === 'assessment') {
        request = {
          name: 'fn_record_supplier_assessment',
          args: {
            p_key: assessmentKey,
            p_supplier: supplier,
            p_start: form.start,
            p_end: form.end,
            p_quality: form.quality,
            p_delivery: form.delivery,
            p_cooperation: form.cooperation
          }
        };
      } else {
        request = {
          name: 'fn_record_supplier_ncr_in_warehouse',
          args: {
            p_key: ncrKey,
            p_supplier: supplier,
            p_code: form.code.trim(),
            p_date: form.date,
            p_location: form.location.trim(),
            p_description: form.description.trim()
          }
        };
      }
      const { error } = await supabase.rpc(request.name, request.args);
      if (error) throw error;
      toast.success(type === 'assessment' ? 'Da luu danh gia NCC.' : 'Da ghi nhan NCR NCC.');
      if (type === 'assessment') {
        setAssessmentKey(crypto.randomUUID());
      } else {
        setNcrKey(crypto.randomUUID());
        setForm((current) => ({ ...current, code: '' }));
      }
      await refresh(supplier);
    } catch (error) {
      toast.error('Khong luu duoc: ' + error.message);
    } finally {
      setBusy(false);
    }
  };

  const renderInput = (field, label, type, max) => {
    return (
      <label className="block text-sm">
        {label}
        <input
          className={inputStyle}
          type={type}
          max={max}
          min={type === 'number' ? '0' : undefined}
          step={type === 'number' ? 'any' : undefined}
          value={form[field]}
          onChange={(event) => update(field, event.target.value)}
        />
      </label>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4 pb-10">
      <h1 className="text-2xl font-bold">Cham diem nha cung cap</h1>
      <p className="text-sm text-slate-600">
        Moi NCR C.5.01-BM ghi trong ky tru 5 diem, toi da tru 10. NCR duoc hien thi cung so kho; NCC hang D bi chan tao hoac phat hanh PO.
      </p>

      <label className="block rounded border bg-white p-3 text-sm">
        Nha cung cap
        <select aria-label="Chọn giá trị lọc"
          disabled={busy}
          className={inputStyle}
          value={supplier}
          onChange={(event) => selectSupplier(event.target.value)}
        >
          <option value="">Chon NCC</option>
          {suppliers.map((s) => (
            <option key={s.supplier_id} value={s.supplier_id}>
              {s.supplier_name}
            </option>
          ))}
        </select>
      </label>

      {supplier ? (
        <p className="rounded bg-slate-100 p-3">
          {scoreLoading
            ? 'Dang tai danh gia...'
            : scoreError
            ? 'Khong tai duoc diem NCC: ' + scoreError
            : score
            ? 'Diem ' + score.total_score + '/100 - ' + score.grade + ' - ' + score.ncr_count + ' NCR trong ky'
            : 'Chua co danh gia NCC.'}
        </p>
      ) : null}

      <section className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-bold">Ghi NCR C.5.01-BM</h2>
        {renderInput('code', 'Ma bien ban NCR', 'text')}
        {renderInput('date', 'Ngay su co', 'date')}
        {renderInput('location', 'Dia diem kho', 'text')}
        {renderInput('description', 'Noi dung vi pham', 'text')}
        <button
          disabled={busy}
          onClick={() => save('ncr')}
          className="max-md:min-h-11 rounded bg-amber-700 px-4 py-2 text-white"
        >
          Ghi NCR
        </button>
      </section>

      <section className="space-y-3 rounded border bg-white p-4">
        <h2 className="font-bold">Danh gia trong ky</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {renderInput('start', 'Tu ngay', 'date')}
          {renderInput('end', 'Den ngay', 'date')}
          {renderInput('quality', 'Chat luong (0-40)', 'number', 40)}
          {renderInput('delivery', 'Tien do (0-30)', 'number', 30)}
          {renderInput('cooperation', 'Hop tac (0-20)', 'number', 20)}
        </div>
        <button
          disabled={busy}
          onClick={() => save('assessment')}
          className="max-md:min-h-11 rounded bg-blue-700 px-4 py-2 text-white"
        >
          Luu danh gia
        </button>
      </section>

      {supplier ? (
        <section className="rounded-xl border bg-white p-4">
          <h2 className="font-bold">Lich su danh gia cua NCC</h2>
          <p className="my-2 text-sm text-slate-600">
            Toi da 50 danh gia gan nhat. Diem hien tai o tren tinh them NCR trong ky cua danh gia moi nhat; khong cong diem lich su co dinh cho cac ky cu.
          </p>
          {scoreLoading ? (
            <p>Dang tai lich su...</p>
          ) : historyError ? (
            <p role="alert" className="text-red-700">
              Khong tai duoc lich su: {historyError}
            </p>
          ) : history.length === 0 ? (
            <p>Chua co danh gia.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    <th>Ky</th>
                    <th>Chat luong / 40</th>
                    <th>Tien do / 30</th>
                    <th>Hop tac / 20</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="py-2">
                        {item.period_start} - {item.period_end}
                      </td>
                      <td>{item.quality}</td>
                      <td>{item.delivery}</td>
                      <td>{item.cooperation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}