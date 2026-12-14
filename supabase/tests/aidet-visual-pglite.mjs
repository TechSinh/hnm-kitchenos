import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const { PGlite } = await import(process.env.PGLITE_MODULE ? pathToFileURL(resolve(process.env.PGLITE_MODULE)).href : '@electric-sql/pglite');
const db = new PGlite();
const run = sql => db.exec(sql);
const scalar = async sql => (await db.query(sql)).rows[0];
const rejects = async (sql, pattern) => {
  try { await run(sql); } catch (error) { assert.match(error.message, pattern); return; }
  assert.fail('Lệnh phải bị từ chối');
};
try {
  await run(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    insert into auth.users values ('00000000-0000-0000-0000-000000000001');
    create function auth.uid() returns uuid language sql as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;
    create function public.get_user_role(uuid) returns text language sql as $$ select current_setting('test.role', true) $$;
    create table public.staff(staff_code text primary key);
    insert into public.staff values ('NV01');
    select set_config('test.role','ADMIN',false);`);
  await run(await readFile(resolve('supabase', 'migrations', '20261109028000_aidet_visual_a1.sql'), 'utf8'));
  await run(await readFile(resolve('supabase', 'migrations', '20261109035000_training_catalog_management.sql'), 'utf8'));
  await run(await readFile(resolve('supabase', 'migrations', '20261109036000_visual_quiz.sql'), 'utf8'));
  await run(await readFile(resolve('supabase', 'migrations', '20261214000000_visual_quiz_list_manager_chef.sql'), 'utf8'));
  await run(await readFile(resolve('supabase', 'migrations', '20261214010000_visual_quiz_hide_answer_from_non_qa.sql'), 'utf8'));
  const catalogKey = '80000000-0000-0000-0000-000000000001';
  const catalog = `select fn_add_training_catalog('${catalogKey}','SCENARIO','S01','Tình huống','Nội dung')`;
  await run(catalog); await run(catalog);
  assert.equal((await scalar('select count(*)::int as n from hnm_training_catalog')).n, 1);
  await rejects(`select fn_add_training_catalog('${catalogKey}','POSTER','S01','Tình huống','Nội dung')`, /chống trùng/);
  await rejects(`select fn_add_training_catalog(gen_random_uuid(),'SCENARIO','S01','Tên','Nội dung')`, /đã tồn tại/);
  await run(`select fn_add_training_catalog(gen_random_uuid(),'POSTER','A1','Poster','Nội dung')`);
  const scenario = (await scalar(`select id from hnm_training_catalog where kind='SCENARIO'`)).id;
  const poster = (await scalar(`select id from hnm_training_catalog where kind='POSTER'`)).id;
  const evaluation = `select fn_record_aidet_evaluation('80000000-0000-0000-0000-000000000002','NV01','${scenario}',array[true,false,true,true,true])`;
  await run(evaluation); await run(evaluation);
  assert.equal((await scalar('select count(*)::int as n from hnm_aidet_evaluations')).n, 1);
  await rejects(`select fn_record_aidet_evaluation(gen_random_uuid(),'NV01','${poster}',array[true,true,true,true,true])`, /tình huống/i);
  await rejects(`select fn_record_aidet_evaluation(gen_random_uuid(),'NV01','${scenario}',array[true,true])`, /5 bước/);
  await rejects(`select fn_record_aidet_evaluation(gen_random_uuid(),'NV01','${scenario}',array[true,null,true,true,true])`, /5 bước/);
  await rejects(`select fn_record_visual_a1_score(gen_random_uuid(),'không có',8)`, /nhân sự/);
  for (const [score, expected] of [[0,'FAILED_RETRAIN'],[4,'FAILED_RETRAIN'],[5,'REMINDER_NEEDED'],[7,'REMINDER_NEEDED'],[8,'PASSED'],[10,'PASSED']]) {
    const result = await scalar(`select (fn_record_visual_a1_score(gen_random_uuid(),'NV01',${score})).result as value`);
    assert.equal(result.value, expected);
  }
  await rejects(`select fn_record_visual_a1_score(gen_random_uuid(),'NV01',11)`, /0 đến 10/);
  const editKey = '80000000-0000-0000-0000-000000000003';
  const edit = `select fn_manage_training_catalog('${editKey}','${scenario}',1,'Tên mới','Nội dung mới',false)`;
  await run(edit); await run(edit);
  assert.equal((await scalar(`select revision from hnm_training_catalog where id='${scenario}'`)).revision, 2);
  await rejects(`select fn_manage_training_catalog('${editKey}','${scenario}',1,'Sai','Nội dung mới',false)`, /chống trùng/);
  await rejects(`select fn_manage_training_catalog(gen_random_uuid(),'${scenario}',1,'Tên khác','Nội dung',false)`, /đã thay đổi/);
  await run(`select fn_manage_training_catalog(gen_random_uuid(),'${scenario}',2,'Tên mới','Nội dung mới',true)`);
  assert.equal((await scalar(`select count(*)::int as n from hnm_aidet_evaluations where scenario_id='${scenario}'`)).n, 1);
  await rejects(`select fn_manage_training_catalog(gen_random_uuid(),'${scenario}',3,'Tên','Nội dung',false)`, /đã lưu trữ/);
  const questionIds = [];
  for (let i = 0; i < 10; i++) {
    const id = `90000000-0000-0000-0000-${String(i + 1).padStart(12, '0')}`;
    questionIds.push(id);
    await run(`select fn_save_visual_quiz_question(gen_random_uuid(),'${id}',0,'Câu hỏi ${i}',array['A','B','C','D'],0,false)`);
  }
  const answers = questionIds.map((id, i) => ({ id, revision: 1, answer: i < 8 ? 0 : 1 }));
  const quizKey = '91000000-0000-0000-0000-000000000001';
  const submit = value => `select (fn_submit_visual_quiz('${quizKey}','NV01','${JSON.stringify(value)}'::jsonb)).result as value`;
  assert.equal((await scalar(submit(answers))).value, 'PASSED');
  assert.equal((await scalar(submit(answers))).value, 'PASSED');
  for (const [numberCorrect, expected] of [[4, 'FAILED_RETRAIN'], [5, 'REMINDER_NEEDED'], [7, 'REMINDER_NEEDED']]) {
    const data = answers.map((answer, i) => ({ ...answer, answer: i < numberCorrect ? 0 : 1 }));
    assert.equal((await scalar(`select (fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(data)}'::jsonb)).result as value`)).value, expected);
  }
  const duplicates = answers.map((answer, i) => i === 9 ? answers[0] : answer);
  await rejects(`select fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(duplicates)}'::jsonb)`, /10 câu khác nhau/);
  await rejects(submit(answers.map((answer, i) => i ? answer : { ...answer, answer: 1 })), /chống trùng/);
  await rejects(`select fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(answers.slice(0, 9))}'::jsonb)`, /đúng 10 câu/);
  await run(`select fn_save_visual_quiz_question(gen_random_uuid(),'${questionIds[0]}',1,'Câu sửa',array['A','B','C','D'],1,false)`);
  await rejects(`select fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(answers)}'::jsonb)`, /đã thay đổi/);
  assert.equal((await scalar(`select (snapshot->0->>'correct')::integer as value from hnm_visual_quiz_attempts where idempotency_key='${quizKey}'`)).value, 0);
  await run(`select set_config('test.role','VIEWER',false); set role authenticated`);
  await rejects(`select fn_list_visual_quiz_questions()`, /QA, MANAGER hoặc CHEF/);
  await rejects(`select fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(answers)}'::jsonb)`, /ADMIN hoặc QA/);
  await rejects(`select * from hnm_visual_quiz_questions`, /permission denied/);
  await rejects(`select fn_manage_training_catalog(gen_random_uuid(),'${poster}',1,'Tên','Nội dung',false)`, /ADMIN hoặc QA/);
  await rejects(`select * from hnm_training_catalog_changes`, /permission denied/);
  await rejects(`select fn_record_visual_a1_score(gen_random_uuid(),'NV01',8)`, /ADMIN hoặc QA/);
  assert.equal((await scalar('select count(*)::int as n from hnm_aidet_evaluations')).n, 0);
  assert.equal((await scalar('select count(*)::int as n from hnm_visual_a1_scores')).n, 0);
  await rejects(`insert into hnm_visual_a1_scores(staff_code,correct_answers,result,assessed_by,idempotency_key) values ('NV01',8,'PASSED',auth.uid(),gen_random_uuid())`, /permission denied/);
  // MANAGER, CHEF và tên cũ BEP xem được danh sách nhưng không được ghi/nộp bài
  for (const role of ['MANAGER', 'CHEF', 'BEP']) {
    await run(`select set_config('test.role','${role}',false)`);
    const listed = (await db.query('select * from fn_list_visual_quiz_questions()')).rows;
    assert.ok(listed.length > 0, role);
    assert.ok(listed.every(row => row.correct_index === null && row.prompt), `${role} không được thấy đáp án đúng`);
    await rejects(`select fn_save_visual_quiz_question(gen_random_uuid(),'${questionIds[0]}',2,'X',array['A','B','C','D'],1,false)`, /ADMIN hoặc QA/);
    await rejects(`select fn_submit_visual_quiz(gen_random_uuid(),'NV01','${JSON.stringify(answers)}'::jsonb)`, /ADMIN hoặc QA/);
  }
  await run(`select set_config('test.role','QA',false)`);
  assert.ok((await db.query('select * from fn_list_visual_quiz_questions()')).rows.every(row => Number.isInteger(row.correct_index)), 'QA phải thấy đáp án đúng');
  assert.equal((await scalar('select count(*)::int as n from hnm_visual_a1_scores')).n, 6);
  console.log('Module 8: kiểm thử ngưỡng, checklist, chống trùng và phân quyền đạt.');
} finally {
  await db.close();
}
