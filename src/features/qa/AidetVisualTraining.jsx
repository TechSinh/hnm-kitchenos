import { useEffect, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { aidetSteps, scoreVisualA1, validateAidet } from './aidetVisualRules.mjs';
import { addTrainingCatalogMock, listTrainingMock, mockAssessmentStaff, recordAidetMock, recordVisualScoreMock } from './aidetVisualMockStore.mjs';
import VisualQuizManager from './VisualQuizManager';

const resultLabels = { PASSED: 'Đạt', REMINDER_NEEDED: 'Cần nhắc lại', FAILED_RETRAIN: 'Chưa đạt — cần đào tạo lại' };
const inputClass = 'block w-full rounded border p-2';

export default function AidetVisualTraining() {
  const [data, setData] = useState({ catalog: [], evaluations: [], quizzes: [] });
  const [staff, setStaff] = useState([]);
  const [catalog, setCatalog] = useState({ kind: 'SCENARIO', code: '', title: '', description: '' });
  const [aidet, setAidet] = useState({ staffCode: '', scenario: '', steps: Array(5).fill('') });
  const [quiz, setQuiz] = useState({ staffCode: '', correct: '' });
  const [keys, setKeys] = useState(() => ({ catalog: crypto.randomUUID(), aidet: crypto.randomUUID(), quiz: crypto.randomUUID() }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [editLocked, setEditLocked] = useState(false);

  const load = async () => {
    if (isMockDataEnabled) { setData(listTrainingMock()); setStaff(mockAssessmentStaff); return; }
    const [people, items, evaluations, quizzes] = await Promise.all([
      supabase.from('staff').select('staff_code,full_name').order('full_name'),
      supabase.from('hnm_training_catalog').select('*').order('created_at', { ascending: false }),
      supabase.from('hnm_aidet_evaluations').select('*').order('created_at', { ascending: false }).limit(100),
      supabase.from('hnm_visual_a1_scores').select('*').order('created_at', { ascending: false }).limit(100),
    ]);
    const failure = people.error || items.error || evaluations.error || quizzes.error;
    if (failure) throw failure;
    setStaff(people.data); setData({ catalog: items.data, evaluations: evaluations.data, quizzes: quizzes.data });
  };
  useEffect(() => { load().catch(failure => setError(`Không tải được dữ liệu: ${failure.message}`)); }, []);
  const changeKey = name => setKeys(current => ({ ...current, [name]: crypto.randomUUID() }));
  const updateCatalog = changes => { setCatalog(current => ({ ...current, ...changes })); changeKey('catalog'); };
  const updateAidet = changes => { setAidet(current => ({ ...current, ...changes })); changeKey('aidet'); };
  const updateQuiz = changes => { setQuiz(current => ({ ...current, ...changes })); changeKey('quiz'); };
  const save = async (event, name, operation, reset) => {
    event.preventDefault();
    setBusy(true); setError(''); setNotice('');
    try {
      await operation();
      reset(); changeKey(name); setNotice('Đã lưu dữ liệu.');
      await load();
    } catch (failure) { setError(failure instanceof Error ? failure.message : String(failure)); }
    finally { setBusy(false); }
  };
  const rpc = async (name, args) => {
    const { error: failure } = await supabase.rpc(name, args);
    if (failure) throw failure;
  };
  const submitCatalog = event => save(event, 'catalog', async () => {
    const { kind, code, title, description } = catalog;
    if (isMockDataEnabled) addTrainingCatalogMock(keys.catalog, kind, code, title, description);
    else await rpc('fn_add_training_catalog', { p_key: keys.catalog, p_kind: kind, p_code: code, p_title: title, p_description: description });
  }, () => setCatalog({ kind: 'SCENARIO', code: '', title: '', description: '' }));
  const submitAidet = event => save(event, 'aidet', async () => {
    if (aidet.steps.some(value => value === '')) throw new Error('Chọn Đạt hoặc Chưa đạt cho cả 5 bước.');
    const steps = aidet.steps.map(value => value === 'yes');
    validateAidet(steps);
    if (!aidet.staffCode || !aidet.scenario) throw new Error('Chọn nhân sự và tình huống.');
    if (isMockDataEnabled) recordAidetMock(keys.aidet, aidet.staffCode, aidet.scenario, steps);
    else await rpc('fn_record_aidet_evaluation', { p_key: keys.aidet, p_staff_code: aidet.staffCode, p_scenario: aidet.scenario, p_steps: steps });
  }, () => setAidet({ staffCode: '', scenario: '', steps: Array(5).fill('') }));
  const submitQuiz = event => save(event, 'quiz', async () => {
    if (quiz.correct === '') throw new Error('Nhập số câu đúng.');
    const correct = Number(quiz.correct);
    scoreVisualA1(correct);
    if (!quiz.staffCode) throw new Error('Chọn nhân sự.');
    if (isMockDataEnabled) recordVisualScoreMock(keys.quiz, quiz.staffCode, correct);
    else await rpc('fn_record_visual_a1_score', { p_key: keys.quiz, p_staff_code: quiz.staffCode, p_correct: correct });
  }, () => setQuiz({ staffCode: '', correct: '' }));
  const editItem = item => {
    setEditing({ id: item.id, revision: item.revision, title: item.title, description: item.description, key: crypto.randomUUID(), archive: false });
    setEditLocked(false); setError(''); setNotice('');
  };
  const submitEdit = async event => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true); setEditLocked(true); setError(''); setNotice('');
    try {
      await rpc('fn_manage_training_catalog', {
        p_key: editing.key, p_id: editing.id, p_revision: editing.revision,
        p_title: editing.title, p_description: editing.description, p_archive: editing.archive,
      });
      setEditing(null); setEditLocked(false); setNotice(editing.archive ? 'Đã lưu trữ danh mục; lịch sử đánh giá được giữ lại.' : 'Đã cập nhật danh mục.');
      await load();
    } catch (failure) {
      setError(`${failure.message || String(failure)}. Có thể gửi lại cùng yêu cầu hoặc tải lại danh mục để đối soát.`);
    } finally { setBusy(false); }
  };
  const staffOptions = <><option value="">Chọn nhân sự</option>{staff.map(person => <option key={person.staff_code} value={person.staff_code}>{person.staff_code} — {person.full_name}</option>)}</>;
  const scenarios = data.catalog.filter(item => item.kind === 'SCENARIO' && !item.archived_at);
  const posters = data.catalog.filter(item => item.kind === 'POSTER' && !item.archived_at);

  return <div className="mx-auto max-w-4xl space-y-4 pb-10">
    <h1 className="text-2xl font-bold">AIDET &amp; Visual A1</h1>
    <p className="rounded bg-amber-50 p-3 text-amber-900">Nhập tài liệu và tình huống từ nguồn HNM đã xác nhận. Có thể nhập điểm thủ công hoặc ghi bài 10 câu trên máy chủ; chưa có cổng thi độc lập, chứng nhận hoặc phân công đào tạo lại.{isMockDataEnabled && ' Mock Data chỉ lưu trong bộ nhớ và mất khi tải lại.'}</p>
    {error && <p role="alert" className="rounded bg-red-50 p-3 text-red-700">{error}</p>}
    {notice && <p role="status" className="text-green-700">{notice}</p>}
    <VisualQuizManager staff={staff} />
    <form onSubmit={submitCatalog} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Danh mục tình huống và poster</h2>
      <p>Tình huống: {scenarios.length}/30 · Poster: {posters.length}/15 (mục tiêu theo roadmap; chưa xác nhận nội dung chính thức).</p>
      <label className="block">Loại<select disabled={busy} className={inputClass} value={catalog.kind} onChange={event => updateCatalog({ kind: event.target.value })}><option value="SCENARIO">Tình huống AIDET</option><option value="POSTER">Poster Visual A1</option></select></label>
      <label className="block">Mã<input disabled={busy} required maxLength={50} className={inputClass} value={catalog.code} onChange={event => updateCatalog({ code: event.target.value })} /></label>
      <label className="block">Tên<input disabled={busy} required maxLength={200} className={inputClass} value={catalog.title} onChange={event => updateCatalog({ title: event.target.value })} /></label>
      <label className="block">Nội dung hoặc vị trí tài liệu<textarea disabled={busy} required maxLength={4000} className={inputClass} value={catalog.description} onChange={event => updateCatalog({ description: event.target.value })} /></label>
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">Thêm vào danh mục</button>
      <ul>{data.catalog.map(item => <li className="border-t py-2" key={item.id}><strong>{item.kind === 'SCENARIO' ? 'Tình huống' : 'Poster'} {item.code} — {item.title} {item.archived_at && '(Đã lưu trữ)'}</strong><p className="whitespace-pre-wrap">{item.description}</p>{!isMockDataEnabled && !item.archived_at && <button type="button" disabled={busy || Boolean(editing)} className="rounded border px-3 py-1" onClick={() => editItem(item)}>Sửa / lưu trữ</button>}</li>)}</ul>
    </form>
    {editing && <form onSubmit={submitEdit} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Sửa hoặc lưu trữ danh mục</h2>
      <label className="block">Tên<input required maxLength={200} disabled={busy || editLocked} className={inputClass} value={editing.title} onChange={event => setEditing(current => ({ ...current, title: event.target.value }))} /></label>
      <label className="block">Nội dung<textarea required maxLength={4000} disabled={busy || editLocked} className={inputClass} value={editing.description} onChange={event => setEditing(current => ({ ...current, description: event.target.value }))} /></label>
      <label className="flex gap-2"><input type="checkbox" disabled={busy || editLocked} checked={editing.archive} onChange={event => setEditing(current => ({ ...current, archive: event.target.checked }))} />Lưu trữ mềm, không xóa lịch sử</label>
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">{editLocked ? 'Gửi lại cùng yêu cầu' : 'Lưu thay đổi'}</button>
      <button type="button" disabled={busy} className="ml-2 rounded border px-4 py-2" onClick={() => { setEditing(null); setEditLocked(false); load().catch(failure => setError(`Không tải được dữ liệu: ${failure.message}`)); }}>Đóng và tải lại</button>
    </form>}
    <form onSubmit={submitAidet} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Đánh giá giao tiếp AIDET</h2>
      <label className="block">Nhân sự AIDET<select disabled={busy} className={inputClass} value={aidet.staffCode} onChange={event => updateAidet({ staffCode: event.target.value })}>{staffOptions}</select></label>
      <label className="block">Tình huống<select disabled={busy} className={inputClass} value={aidet.scenario} onChange={event => updateAidet({ scenario: event.target.value })}><option value="">Chọn tình huống</option>{scenarios.map(item => <option key={item.id} value={item.id}>{item.code} — {item.title}</option>)}</select></label>
      {aidetSteps.map((label, index) => <label key={label} className="block">{label}<select disabled={busy} className={inputClass} value={aidet.steps[index]} onChange={event => updateAidet({ steps: aidet.steps.map((value, i) => i === index ? event.target.value : value) })}><option value="">Chọn kết quả</option><option value="yes">Đạt</option><option value="no">Chưa đạt</option></select></label>)}
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu đánh giá AIDET</button>
      <h3 className="font-semibold">Đánh giá gần đây</h3>
      {data.evaluations.map(item => <div className="border-t py-2" key={item.id}><p>{item.staff_code} · {data.catalog.find(entry => entry.id === item.scenario_id)?.title || 'Tình huống không khả dụng'} · {item.steps.filter(Boolean).length}/5 bước đạt · {new Date(item.created_at).toLocaleString('vi-VN')}</p><ul>{aidetSteps.map((label, index) => <li key={label}>{label}: {item.steps[index] ? 'Đạt' : 'Chưa đạt'}</li>)}</ul></div>)}
    </form>
    <form onSubmit={submitQuiz} className="space-y-3 rounded border bg-white p-4">
      <h2 className="font-bold">Ghi điểm bảo hộ Visual A1</h2>
      <label className="block">Nhân sự Visual A1<select disabled={busy} className={inputClass} value={quiz.staffCode} onChange={event => updateQuiz({ staffCode: event.target.value })}>{staffOptions}</select></label>
      <label className="block">Số câu đúng trên 10<input disabled={busy} type="number" min="0" max="10" step="1" className={inputClass} value={quiz.correct} onChange={event => updateQuiz({ correct: event.target.value })} /></label>
      <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white">Lưu điểm Visual A1</button>
      <h3 className="font-semibold">Điểm gần đây</h3>
      {data.quizzes.map(item => <p className="border-t py-2" key={item.id}>{item.staff_code} · {item.correct_answers}/10 · {resultLabels[item.result]} · {new Date(item.created_at).toLocaleString('vi-VN')}</p>)}
    </form>
  </div>;
}
