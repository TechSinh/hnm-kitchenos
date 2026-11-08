import { useEffect, useState } from 'react';
import { evaluateSopAssessment } from './sopAssessmentRules.mjs';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { approveSopProvisional, listSopApprovals, listSopAssessments, mockAssessmentStaff, recordSopAssessment } from './sopAssessmentMockStore.mjs';

export default function SopAssessmentPreview() {
  const [form, setForm] = useState({ staffCode: '', correct: '', total: '15', checklist: Array(6).fill(false), knockout: false });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [staff, setStaff] = useState([]);
  const [records, setRecords] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [loadingError, setLoadingError] = useState('');
  const [saving, setSaving] = useState(false);
  const [key, setKey] = useState(() => crypto.randomUUID());
  const update = changes => { setForm(current => ({ ...current, ...changes })); setKey(crypto.randomUUID()); setResult(null); setError(''); };
  const load = async () => {
    if (isMockDataEnabled) { setStaff(mockAssessmentStaff); setRecords(listSopAssessments()); setApprovals(listSopApprovals()); return; }
    const [people, assessments, signoffs] = await Promise.all([
      supabase.from('staff').select('staff_code,full_name').order('full_name'),
      supabase.from('hnm_sop_assessments').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('hnm_sop_provisional_approvals').select('*')
    ]);
    if (people.error || assessments.error || signoffs.error) { setLoadingError((people.error || assessments.error || signoffs.error).message); return; }
    setLoadingError(''); setStaff(people.data || []); setRecords(assessments.data || []); setApprovals(signoffs.data || []);
  };
  useEffect(() => { load(); }, []);
  const approve = async id => {
    setSaving(true);
    try {
      if (isMockDataEnabled) approveSopProvisional(id);
      else { const { error: failure } = await supabase.rpc('fn_approve_sop_provisional', { p_assessment: id }); if (failure) throw failure; }
      setError(''); await load();
    } catch (failure) { setError(failure.message); }
    finally { setSaving(false); }
  };
  const archive = async id => {
    setSaving(true);
    try {
      const { error: failure } = await supabase.rpc('fn_archive_sop_assessment', { p_id: id });
      if (failure) throw failure;
      setError(''); await load();
    } catch (failure) { setError(failure.message); }
    finally { setSaving(false); }
  };
  const evaluate = async event => {
    event.preventDefault();
    try {
      evaluateSopAssessment(form);
      if (!form.staffCode) throw new Error('Chọn nhân sự trong danh mục.');
      setSaving(true);
      let item;
      if (isMockDataEnabled) item = recordSopAssessment(key, form);
      else {
        const { data, error: failure } = await supabase.rpc('fn_record_sop_assessment', { p_key: key, p_staff_code: form.staffCode, p_total: Number(form.total), p_correct: Number(form.correct), p_checklist: form.checklist, p_knockout: form.knockout });
        if (failure) throw failure;
        item = data;
      }
      setResult(item); setError(''); setKey(crypto.randomUUID()); await load();
    }
    catch (failure) { setError(failure.message); setResult(null); }
    finally { setSaving(false); }
  };
  return <div className="mx-auto max-w-3xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">Ghi kết quả sát hạch SOP C.2.04 / C.2.05</h1>
    <p className="rounded bg-amber-50 p-3 text-amber-900">TC1–TC6 chưa có nội dung chính thức; kết quả chưa là chứng nhận, không cấp quyền vận hành. {isMockDataEnabled && 'Dữ liệu mẫu chỉ lưu trong bộ nhớ và mất khi tải lại.'}</p>
    {loadingError && <p role="alert" className="text-red-700">Không tải được dữ liệu: {loadingError}</p>}
    <form onSubmit={evaluate} className="space-y-3 rounded border bg-white p-4">
      <label className="block">Nhân sự<select disabled={saving} className="block w-full rounded border p-2" value={form.staffCode} onChange={event => update({ staffCode: event.target.value })}><option value="">Chọn nhân sự</option>{staff.map(person => <option key={person.staff_code} value={person.staff_code}>{person.staff_code} — {person.full_name}</option>)}</select></label>
      <label className="block">Tổng số câu (15–20)<input disabled={saving} className="block w-full rounded border p-2" type="number" min="15" max="20" value={form.total} onChange={event => update({ total: event.target.value })} /></label>
      <label className="block">Số câu đúng<input disabled={saving} className="block w-full rounded border p-2" type="number" min="0" value={form.correct} onChange={event => update({ correct: event.target.value })} /></label>
      <fieldset disabled={saving}><legend>Thực hành: xác nhận 6 tiêu chí</legend>{form.checklist.map((checked, index) => <label className="mr-4 inline-flex gap-2" key={index}><input type="checkbox" checked={checked} onChange={event => update({ checklist: form.checklist.map((value, i) => i === index ? event.target.checked : value) })} />TC{index + 1}</label>)}</fieldset>
      <label className="flex gap-2"><input disabled={saving} type="checkbox" checked={form.knockout} onChange={event => update({ knockout: event.target.checked })} />Vi phạm ít nhất một trong 5 lệnh cấm</label>
      <button disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu kết quả sát hạch</button>
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {result && <p role="status" className="font-bold">{result.result === 'PASSED' ? 'Đạt điều kiện điểm — chưa được chứng nhận.' : 'Không đạt.'}</p>}
    </form>
    <section className="rounded border bg-white p-4"><h2 className="font-bold">Kết quả gần đây</h2>{records.map(item => <div key={item.id} className="border-t py-2"><p>{item.staff_code} · {item.correct_answers}/{item.total_questions} · {item.result === 'PASSED' ? 'Đạt điều kiện điểm' : 'Không đạt'} · {new Date(item.created_at).toLocaleString('vi-VN')} {item.archived_at && '· Đã lưu trữ'}</p>{approvals.some(approval => approval.assessment_id === item.id) ? <p>Đã ghi nhận QA/ADMIN tạm thời — không cấp chứng nhận.</p> : item.result === 'PASSED' && !item.archived_at && <button type="button" disabled={saving} onClick={() => approve(item.id)} className="rounded border px-3 py-1">Phê duyệt tạm</button>}{!isMockDataEnabled && !item.archived_at && <button type="button" disabled={saving} onClick={() => archive(item.id)} className="ml-2 rounded border px-3 py-1">Lưu trữ mềm</button>}</div>)}</section>
  </div>;
}
