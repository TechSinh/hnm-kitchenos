// Kiểm thử migration 20261212000000_p0_idempotency_po_leftover trên PGlite.
//
// GIỚI HẠN QUAN TRỌNG: PGlite chỉ có MỘT kết nối, mọi truy vấn chạy tuần tự. Test dưới đây dùng
// Promise.all để gửi "đồng thời", nhưng DB vẫn xử lý lần lượt. Nó chứng minh logic chống trùng
// (khoá lưu kết quả, trạng thái COMPLETED/REVIEWED, từ chối khác nội dung, phân quyền core),
// KHÔNG chứng minh hành vi chờ khoá thật (FOR UPDATE, ON CONFLICT chờ giao dịch khác commit).
// Phần đó cần Postgres thật với 2 kết nối: xem docs ghi chú cuối file.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';

const USER = '00000000-0000-0000-0000-000000000001';
const USER2 = '00000000-0000-0000-0000-000000000002';
const PO = '20000000-0000-0000-0000-000000000001';
const REQ = '30000000-0000-0000-0000-000000000001';
const MIGRATION = 'supabase/migrations/20261212000000_p0_idempotency_po_leftover.sql';

const db = new PGlite();
const asUser = async uid => {
  await db.exec(`reset role; select set_config('test.uid', '${uid}', false); set role authenticated`);
};
const asAnon = async () => {
  await db.exec(`reset role; select set_config('test.uid', '', false); set role anon`);
};
const scalar = async sql => {
  await db.exec('reset role');
  return (await db.query(sql)).rows[0].n;
};

const receive = (po, items, key) =>
  db.query('select public.fn_receive_purchase_order($1::uuid, $2::jsonb, $3) as r', [po, JSON.stringify(items), key]);
const deficit = (ids, key) =>
  db.query('select public.fn_create_po_from_deficit($1::uuid[], $2::date, $3, $4) as r', [ids, '2026-12-13', 'ghi chú', key]);
const leftover = (weight, key, token = 'tok-ok') =>
  db.query(
    `select public.fn_kiosk_create_leftover_meal('TRAM_NU_HANG', $1, '2026-12-12', 'T3', 'SESSION_05', 'CANH', $2::numeric,
      'Nguyen A', '', '', 'TYPE_1_CANTEEN', null, null, null, $3) as r`,
    [token, weight, key],
  );
const approve = pin =>
  db.query(`select public.fn_approve_leftover_meal_with_pin($1::uuid, 'TQL', 'Tran B', $2) as r`, [REC, pin]);

const REC = '40000000-0000-0000-0000-000000000001';
const ITEMS = [{ ingredient_id: 'RM001', qty: 5, batch_code: 'LOT-1', expiry_date: '2027-01-01' }];

try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema extensions;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('test.uid', true), '')::uuid
    $$;
    -- Thay pgcrypto: khớp khi hash = 'hash:' || pin
    create function extensions.crypt(pw text, h text) returns text language sql immutable as $$
      select case when h = 'hash:' || pw then h else 'no-match' end
    $$;
    create function public._hnm_has_warehouse_control_role() returns boolean language sql as $$ select true $$;
    create function public.fn_verify_station_token(p_station_code text, p_session_token text)
    returns public.hnm_mobile_stations language plpgsql as $$
    begin
      if p_session_token <> 'tok-ok' then raise exception 'Phiên trạm không hợp lệ'; end if;
      return null;
    end $$;
  `.replace(
    // hnm_mobile_stations phải có trước hàm trả về kiểu của nó
    'create function public.fn_verify_station_token',
    `create table public.hnm_mobile_stations (
       id uuid primary key default gen_random_uuid(), station_code text unique, is_active boolean default true,
       pin_hash text, failed_attempts int default 0, locked_until timestamptz, updated_at timestamptz,
       allowed_module text);
     create function public.fn_verify_station_token`,
  ));

  await db.exec(`
    create table public.hnm_purchase_orders (id uuid primary key, po_code text, status text default 'DRAFT', supplier_name text);
    create table public.hnm_inventory_batches (id uuid primary key default gen_random_uuid(), ingredient_id text, batch_code text, qty numeric, source_po_id uuid);
    create table public.supplier_payables (id uuid primary key default gen_random_uuid(), po_id uuid, amount numeric);
    create table public.hnm_leftover_meals (id uuid primary key default gen_random_uuid(), report_date date, floor_code text,
      meal_session text, leftover_category text, weight_kg numeric, reported_by text, notes text, evidence_url text,
      status text, stream_type text, sub_reason text, drive_file_url text, drive_file_path text);
    create table public.hnm_station_audit_logs (id uuid primary key default gen_random_uuid(), station_code text, actor_name text,
      action_type text, reference_code text, payload jsonb);

    -- Bản "cũ" của 3 hàm (tương đương hành vi production): migration sẽ đổi tên thành *_core.
    create function public.fn_create_po_from_deficit(p_requisition_ids uuid[], p_target_delivery_date date default null, p_notes text default null)
    returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
    declare v uuid := gen_random_uuid();
    begin
      if auth.uid() is null then raise exception 'Unauthorized'; end if;
      insert into public.hnm_purchase_orders (id, po_code, status) values (v, 'PO-' || substr(v::text, 1, 8), 'DRAFT');
      return jsonb_build_object('success', true, 'po_ids', jsonb_build_array(v), 'po_count', 1);
    end $$;

    create function public.fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text default null)
    returns jsonb language plpgsql security definer as $$
    declare v_status text; i jsonb;
    begin
      select status into v_status from public.hnm_purchase_orders where id = p_po_id;
      if v_status is null then raise exception 'Đơn mua hàng không tồn tại'; end if;
      if v_status = 'COMPLETED' then raise exception 'Đơn hàng này đã được nhập kho'; end if;
      for i in select * from jsonb_array_elements(p_received_items) loop
        insert into public.hnm_inventory_batches (ingredient_id, batch_code, qty, source_po_id)
        values (i->>'ingredient_id', i->>'batch_code', (i->>'qty')::numeric, p_po_id);
      end loop;
      insert into public.supplier_payables (po_id, amount) values (p_po_id, 100);
      update public.hnm_purchase_orders set status = 'COMPLETED' where id = p_po_id;
      return jsonb_build_object('success', true, 'message', 'Nhập kho thành công');
    end $$;

    create function public.fn_kiosk_create_leftover_meal(p_station_code text, p_session_token text, p_report_date date,
      p_floor_code text, p_meal_session text, p_leftover_category text, p_weight_kg numeric, p_reported_by text,
      p_notes text default '', p_evidence_url text default '', p_stream_type text default 'TYPE_1_CANTEEN',
      p_sub_reason text default null, p_drive_file_url text default null, p_drive_file_path text default null)
    returns jsonb language plpgsql security definer as $$
    declare r public.hnm_leftover_meals%rowtype;
    begin
      perform public.fn_verify_station_token(p_station_code, p_session_token);
      insert into public.hnm_leftover_meals (report_date, floor_code, meal_session, leftover_category, weight_kg, reported_by, status)
      values (p_report_date, p_floor_code, p_meal_session, p_leftover_category, p_weight_kg, p_reported_by, 'SUBMITTED')
      returning * into r;
      return jsonb_build_object('success', true, 'data', to_jsonb(r));
    end $$;
    grant execute on function public.fn_create_po_from_deficit(uuid[], date, text) to authenticated;
    grant execute on function public.fn_receive_purchase_order(uuid, jsonb, text) to authenticated;
    grant execute on function public.fn_kiosk_create_leftover_meal(text,text,date,text,text,text,numeric,text,text,text,text,text,text,text) to anon, authenticated;
  `);

  const sql = await readFile(MIGRATION, 'utf8');
  await db.exec(sql);
  await db.exec(sql); // chạy lặp không được lỗi

  const seed = async () => {
    await db.exec('reset role');
    await db.exec(`
      delete from public.hnm_inventory_batches; delete from public.supplier_payables;
      delete from public.hnm_purchase_orders; delete from public.hnm_leftover_meals;
      delete from public.hnm_station_audit_logs; delete from public.hnm_rpc_idempotency;
      insert into public.hnm_purchase_orders (id, po_code, status, supplier_name) values ('${PO}', 'PO-T', 'DRAFT', 'NCC');
      insert into public.hnm_leftover_meals (id, status, notes) values ('${REC}', 'SUBMITTED', '');
      delete from public.hnm_mobile_stations;
      insert into public.hnm_mobile_stations (station_code, pin_hash) values ('APPROVE_TQL', 'hash:1234');
    `);
  };

  // --- Quyền ---
  await seed();
  const core = await db.query(`select
    has_function_privilege('authenticated', 'public._fn_receive_purchase_order_core(uuid,jsonb,text)', 'execute') as recv,
    has_function_privilege('authenticated', 'public._fn_create_po_from_deficit_core(uuid[],date,text)', 'execute') as deficit,
    has_function_privilege('anon', 'public._fn_kiosk_create_leftover_meal_core(text,text,date,text,text,text,numeric,text,text,text,text,text,text,text)', 'execute') as leftover,
    has_function_privilege('anon', 'public.fn_receive_purchase_order(uuid,jsonb,text)', 'execute') as anon_recv,
    has_function_privilege('anon', 'public.fn_create_po_from_deficit(uuid[],date,text,text)', 'execute') as anon_deficit,
    has_function_privilege('anon', 'public._hnm_idem_claim(text,text,text,text)', 'execute') as anon_claim`);
  assert.deepEqual(core.rows[0], { recv: false, deficit: false, leftover: false, anon_recv: false, anon_deficit: false, anon_claim: false });
  await asAnon();
  await assert.rejects(() => db.query('select * from public.hnm_rpc_idempotency'), /permission denied/);
  await asUser(USER);
  await assert.rejects(() => db.query('select * from public.hnm_rpc_idempotency'), /permission denied/);

  // --- Nhận hàng PO: 5 request đồng thời cùng khoá -> chỉ nhập kho 1 lần ---
  await seed();
  await asUser(USER);
  const burst = await Promise.allSettled(Array.from({ length: 5 }, () => receive(PO, ITEMS, `purchase-order-receive:${PO}`)));
  assert.equal(burst.filter(x => x.status === 'fulfilled').length, 5, 'cùng khoá: mọi lần đều trả kết quả cũ, không lỗi');
  assert.equal(await scalar(`select count(*)::int n from public.hnm_inventory_batches`), 1);
  assert.equal(await scalar(`select count(*)::int n from public.supplier_payables`), 1);

  // --- Nhận hàng PO: 2 người, khoá KHÁC nhau -> lần hai bị thân cũ từ chối vì COMPLETED ---
  await seed();
  await asUser(USER);
  await receive(PO, ITEMS, 'k-a');
  await asUser(USER2);
  await assert.rejects(() => receive(PO, ITEMS, 'k-b'), /đã được nhập kho/);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_inventory_batches`), 1);
  assert.equal(await scalar(`select count(*)::int n from public.supplier_payables`), 1);
  // Lần thất bại không để lại khoá "treo": k-b phải chưa tồn tại
  assert.equal(await scalar(`select count(*)::int n from public.hnm_rpc_idempotency where key = 'k-b'`), 0);

  // --- Cùng khoá nhưng khác nội dung -> bị chặn; không khoá -> hành vi cũ ---
  await seed();
  await asUser(USER);
  await deficit([REQ], 'd-1');
  await assert.rejects(() => deficit(['30000000-0000-0000-0000-000000000009'], 'd-1'), /đã dùng cho một yêu cầu khác nội dung/);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_purchase_orders where po_code <> 'PO-T'`), 1);

  // --- Tạo PO từ phần thiếu: 5 request cùng khoá -> 1 PO, cùng kết quả ---
  await seed();
  await asUser(USER);
  const d = await Promise.all(Array.from({ length: 5 }, () => deficit([REQ], 'd-2')));
  assert.equal(new Set(d.map(x => JSON.stringify(x.rows[0].r))).size, 1, 'mọi lần phải trả cùng một kết quả');
  assert.equal(await scalar(`select count(*)::int n from public.hnm_purchase_orders where po_code <> 'PO-T'`), 1);
  // Khoá của người dùng khác không đụng nhau (scope theo auth.uid())
  await asUser(USER2);
  await deficit([REQ], 'd-2');
  assert.equal(await scalar(`select count(*)::int n from public.hnm_purchase_orders where po_code <> 'PO-T'`), 2);
  // Không có khoá: hành vi cũ (mỗi lần một PO) và vẫn đòi đăng nhập
  await asAnon();
  await assert.rejects(() => deficit([REQ], null), /permission denied/);

  // --- Kiosk thức ăn thừa ---
  await seed();
  await asAnon();
  const l = await Promise.all(Array.from({ length: 5 }, () => leftover('12.5', 'c-1')));
  assert.equal(new Set(l.map(x => JSON.stringify(x.rows[0].r))).size, 1);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_leftover_meals where id <> '${REC}'`), 1);
  // Cùng khoá, khác cân nặng
  await asAnon();
  await assert.rejects(() => leftover('99', 'c-1'), /đã dùng cho một yêu cầu khác nội dung/);
  // Thử lại thật: notes/ảnh đổi (giờ gửi, ảnh tải lại) nhưng cùng báo cáo -> trả kết quả cũ, không lỗi
  await asAnon();
  const retried = await db.query(
    `select public.fn_kiosk_create_leftover_meal('TRAM_NU_HANG', 'tok-ok', '2026-12-12', 'T3', 'SESSION_05', 'CANH', 12.5::numeric,
      'Nguyen A', 'ghi chú khác 10:31:02', 'https://anh-moi', 'TYPE_1_CANTEEN', null, null, null, 'c-1') as r`,
  );
  assert.equal(retried.rows[0].r.success, true);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_leftover_meals where id <> '${REC}'`), 1);
  // Token sai: bị chặn TRƯỚC khi ghi khoá -> anon không làm đầy bảng nhớ
  await asAnon();
  await assert.rejects(() => leftover('1', 'c-rac', 'tok-sai'), /Phiên trạm không hợp lệ/);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_rpc_idempotency where key = 'c-rac'`), 0);
  // Không có khoá: chạy như cũ, ghi thêm một dòng
  await asAnon();
  await leftover('2', null);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_leftover_meals where id <> '${REC}'`), 2);

  // --- Duyệt bằng PIN: gọi lặp không nối dấu duyệt, không ghi thêm audit ---
  await seed();
  await asAnon();
  const a = await Promise.all(Array.from({ length: 5 }, () => approve('1234')));
  assert.equal(a.filter(x => x.rows[0].r.already_reviewed === true).length, 4);
  assert.equal(await scalar(`select count(*)::int n from public.hnm_station_audit_logs where action_type = 'APPROVE_LEFTOVER_MEAL'`), 1);
  const notes = await scalar(`select notes n from public.hnm_leftover_meals where id = '${REC}'`);
  assert.equal(notes.split('ĐÃ DUYỆT').length - 1, 1, 'dấu duyệt chỉ xuất hiện một lần');
  // Sai PIN vẫn bị từ chối và đếm lần thử
  await seed();
  await asAnon();
  const bad = (await approve('0000')).rows[0].r;
  assert.equal(bad.success, false);
  assert.equal(await scalar(`select failed_attempts n from public.hnm_mobile_stations where station_code = 'APPROVE_TQL'`), 1);
  // Bản ghi không tồn tại
  await asAnon();
  const missing = (await db.query(`select public.fn_approve_leftover_meal_with_pin('99999999-0000-0000-0000-000000000000', 'TQL', 'Tran B', '1234') as r`)).rows[0].r;
  assert.equal(missing.success, false);

  console.log('P0 idempotency (PGlite): quyền core, chống trùng nhận hàng/tạo PO/thức ăn thừa/duyệt PIN, khoá khác nội dung và chạy lặp migration đạt.');
  console.log('LƯU Ý: PGlite chạy tuần tự; chưa kiểm hành vi chờ khoá thật giữa 2 kết nối.');
} finally {
  await db.close();
}
