import { useEffect, useRef, useState } from 'react';
import { isMockDataEnabled, supabase } from '../../lib/supabase';
import { canDiscardFailedBomRequest } from '../dishes/bomRequestDisposition.mjs';

const pendingKey = 'hnm.visual-quiz.pending.v1';
const emptyForm = () => ({ id: crypto.randomUUID(), revision: 0, prompt: '', options: ['', '', '', ''], correct: '0' });

export default function VisualQuizManager({ staff }) {
  const [questions, setQuestions] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [staffCode, setStaffCode] = useState('');
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(() => {
    try {
      const request = JSON.parse(sessionStorage.getItem(pendingKey) || 'null');
      if (request && (!['fn_save_visual_quiz_question', 'fn_submit_visual_quiz'].includes(request.rpc)
        || !request.args || typeof request.args !== 'object')) return { invalid: true };
      return request;
    }
    catch { return { invalid: true }; }
  });
  const inFlight = useRef(false);

  const load = async () => {
    const { data, error: failure } = await supabase.rpc('fn_list_visual_quiz_questions');
    if (failure) throw failure;
    setQuestions(data || []);
  };
  useEffect(() => {
    if (isMockDataEnabled) return;
    load().catch(failure => setError(`Không tải được ngân hàng đề: ${failure.message}`));
  }, []);

  const send = async (request, isRetry = false) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true); setError(''); setMessage('');
    try {
      sessionStorage.setItem(pendingKey, JSON.stringify(request));
      setPending(request);
      const { data, error: failure } = await supabase.rpc(request.rpc, request.args);
      if (failure) {
        if (canDiscardFailedBomRequest(failure, isRetry)) {
          sessionStorage.removeItem(pendingKey);
          setPending(null);
        }
        throw failure;
      }
      if (!data || typeof data !== 'object') throw new Error('Phản hồi không hợp lệ.');
      sessionStorage.removeItem(pendingKey);
      setPending(null);
      if (request.rpc === 'fn_submit_visual_quiz') {
        setMessage(`Kết quả: ${data.correct_answers}/10 — ${data.result}.`);
        setAnswers({}); setStaffCode('');
      } else {
        setMessage('Đã lưu câu hỏi.'); setForm(emptyForm());
      }
      await load();
    } catch (failure) {
      setError(`${failure.message || String(failure)}. Nếu yêu cầu đang chờ, hãy gửi lại cùng nội dung; không đóng tab trước khi đối soát.`);
    } finally { inFlight.current = false; setBusy(false); }
  };

  const save = (event, archive = false) => {
    event.preventDefault();
    if (pending) return;
    if (!form.prompt.trim() || form.options.some(option => !option.trim())) {
      setError('Nhập câu hỏi và đủ bốn đáp án.'); return;
    }
    void send({ rpc: 'fn_save_visual_quiz_question', args: {
      p_key: crypto.randomUUID(), p_id: form.id, p_revision: form.revision,
      p_prompt: form.prompt, p_options: form.options, p_correct: Number(form.correct), p_archive: archive,
    } });
  };
  const active = questions.filter(question => !question.archived_at);
  const quiz = active.slice(0, 10);
  const submit = event => {
    event.preventDefault();
    if (pending) return;
    if (!staffCode || quiz.length !== 10 || quiz.some(question => answers[question.id] === undefined)) {
      setError('Chọn nhân sự và trả lời đủ 10 câu đang hoạt động.'); return;
    }
    void send({ rpc: 'fn_submit_visual_quiz', args: {
      p_key: crypto.randomUUID(), p_staff: staffCode,
      p_answers: quiz.map(question => ({ id: question.id, revision: question.revision, answer: Number(answers[question.id]) })),
    } });
  };

  if (isMockDataEnabled) return <section className="rounded border bg-amber-50 p-4">Đề Visual A1 trực tuyến yêu cầu kết nối cơ sở dữ liệu; không sử dụng dữ liệu Mock.</section>;
  return <section className="space-y-4 rounded border bg-white p-4">
    <h2 className="font-bold">Ngân hàng câu hỏi Visual A1</h2>
    <p className="text-sm">ADMIN/QA nhập đề và ghi bài đánh giá trực tiếp; đáp án hiển thị cho người đánh giá, chưa phải cổng thi độc lập cho nhân viên. Chọn 10 câu hoạt động đầu tiên.</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {message && <p role="status" className="text-green-700">{message}</p>}
    {pending && <div role="alert" className="rounded bg-amber-50 p-3">Yêu cầu chưa xác nhận; giữ tab và đối soát trước khi tạo yêu cầu khác. {pending.invalid ? 'Dữ liệu khôi phục không hợp lệ, liên hệ quản trị viên.' : <button type="button" disabled={busy} className="rounded border px-2" onClick={() => send(pending, true)}>Gửi lại cùng yêu cầu</button>}</div>}
    <form onSubmit={save} className="space-y-2 border-t pt-3">
      <label className="block">Câu hỏi<textarea required maxLength={2000} disabled={busy || Boolean(pending)} className="block w-full rounded border p-2" value={form.prompt} onChange={event => setForm(current => ({ ...current, prompt: event.target.value }))} /></label>
      {form.options.map((option, index) => <label key={index} className="block">Đáp án {index + 1}<input required maxLength={500} disabled={busy || Boolean(pending)} className="block w-full rounded border p-2" value={option} onChange={event => setForm(current => ({ ...current, options: current.options.map((value, i) => i === index ? event.target.value : value) }))} /></label>)}
      <label className="block">Đáp án đúng<select disabled={busy || Boolean(pending)} className="ml-2 rounded border p-2" value={form.correct} onChange={event => setForm(current => ({ ...current, correct: event.target.value }))}>{[0, 1, 2, 3].map(index => <option key={index} value={index}>{index + 1}</option>)}</select></label>
      <button disabled={busy || Boolean(pending)} className="rounded bg-blue-700 px-3 py-2 text-white">{form.revision ? 'Lưu sửa' : 'Thêm câu hỏi'}</button>
      {form.revision > 0 && <button type="button" disabled={busy || Boolean(pending)} className="ml-2 rounded border px-3 py-2" onClick={event => save(event, true)}>Lưu trữ mềm</button>}
      {form.revision > 0 && <button type="button" disabled={busy || Boolean(pending)} className="ml-2 rounded border px-3 py-2" onClick={() => setForm(emptyForm())}>Hủy sửa</button>}
    </form>
    <ul>{questions.map(question => <li key={question.id} className="border-t py-2">{question.prompt} {question.archived_at ? '— Đã lưu trữ' : <button type="button" disabled={busy || Boolean(pending)} className="ml-2 rounded border px-2" onClick={() => setForm({ id: question.id, revision: question.revision, prompt: question.prompt, options: question.options, correct: String(question.correct_index) })}>Sửa</button>}</li>)}</ul>
    <form onSubmit={submit} className="space-y-3 border-t pt-3">
      <h3 className="font-bold">Ghi bài đánh giá 10 câu</h3>
      <label>Nhân sự<select disabled={busy || Boolean(pending)} value={staffCode} onChange={event => setStaffCode(event.target.value)} className="ml-2 rounded border p-2"><option value="">Chọn nhân sự</option>{staff.map(person => <option key={person.staff_code} value={person.staff_code}>{person.staff_code} — {person.full_name}</option>)}</select></label>
      {quiz.map((question, index) => <label key={question.id} className="block">{index + 1}. {question.prompt}<select required disabled={busy || Boolean(pending)} className="block w-full rounded border p-2" value={answers[question.id] ?? ''} onChange={event => setAnswers(current => ({ ...current, [question.id]: event.target.value }))}><option value="">Chọn đáp án</option>{question.options.map((option, i) => <option key={i} value={i}>{option}</option>)}</select></label>)}
      <button disabled={busy || Boolean(pending) || quiz.length !== 10} className="rounded bg-blue-700 px-3 py-2 text-white">Chấm bài trên máy chủ</button>
    </form>
  </section>;
}
