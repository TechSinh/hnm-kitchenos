-- P0 Go-live: Khóa toàn bộ quyền của vai trò anon (anon key luôn công khai trong bundle trình duyệt).
-- Trước migration này: anon đọc/ghi được đơn bệnh lý (hnm_therapeutic_orders), phiếu bàn giao, suất ăn mẫu,
-- hồ sơ nhân sự; gọi được ~77 hàm SECURITY DEFINER không kiểm quyền; đọc được mọi file trong mọi bucket.
-- Sau migration: anon CHỈ còn (1) RPC trạm Kiosk có kiểm phiên PIN, (2) RPC duyệt bằng PIN bộ phận,
-- (3) gửi khảo sát CSAT công khai (/survey). Người dùng đã đăng nhập giữ nguyên quyền hiện có.

-- 1. Policy RLS: gỡ anon; policy gán cho PUBLIC chuyển về authenticated (service_role vốn bỏ qua RLS)
DO $$
DECLARE
  r record;
  v_roles text[];
BEGIN
  FOR r IN
    SELECT tablename, policyname, cmd, roles::text[] AS roles
    FROM pg_policies
    WHERE schemaname = 'public'
  LOOP
    IF r.tablename = 'hnm_surveys' AND r.cmd = 'INSERT' THEN
      CONTINUE;
    END IF;

    IF 'anon' = ANY(r.roles) THEN
      v_roles := array_remove(r.roles, 'anon');
      IF COALESCE(array_length(v_roles, 1), 0) = 0 THEN
        EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, r.tablename);
      ELSE
        EXECUTE format('ALTER POLICY %I ON public.%I TO %s', r.policyname, r.tablename,
          (SELECT string_agg(CASE WHEN x = 'public' THEN 'authenticated' ELSE quote_ident(x) END, ', ')
           FROM unnest(v_roles) AS x));
      END IF;
    ELSIF 'public' = ANY(r.roles) THEN
      EXECUTE format('ALTER POLICY %I ON public.%I TO authenticated', r.policyname, r.tablename);
    END IF;
  END LOOP;
END $$;

-- 2. Quyền bảng / view / sequence
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
GRANT INSERT ON public.hnm_surveys TO anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;

-- 3. Quyền hàm: thu hồi PUBLIC/anon trên mọi hàm của schema public (giữ nguyên quyền authenticated
--    đang có), rồi mở lại cho anon đúng danh sách trắng.
DO $$
DECLARE
  r record;
  v_auth boolean;
BEGIN
  FOR r IN
    SELECT p.oid, p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind IN ('f', 'p')
      AND NOT EXISTS (
        SELECT 1 FROM pg_depend d
        WHERE d.classid = 'pg_proc'::regclass AND d.objid = p.oid AND d.deptype = 'e'
      )
  LOOP
    v_auth := has_function_privilege('authenticated', r.oid, 'EXECUTE');
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', r.sig);
    IF v_auth THEN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig);
    END IF;
    BEGIN
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', r.sig);
    EXCEPTION WHEN undefined_object THEN
      NULL;
    END;
  END LOOP;

  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prokind = 'f'
      AND (
        p.proname IN (
          'fn_station_login_pin', 'fn_station_logout', 'fn_station_get_tasks', 'fn_station_submit_action',
          'fn_dept_confirm_receipt', 'fn_verify_meal_sample_stage', 'fn_approve_leftover_meal_with_pin'
        )
        OR (p.proname LIKE 'fn\_kiosk\_%' AND p.prosecdef
            AND p.proname NOT IN ('fn_kiosk_gateway_condition', 'fn_kiosk_gateway_where'))
      )
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon', r.sig);
  END LOOP;
END $$;

-- 4. Storage: bỏ policy cho anon đọc/ghi MỌI bucket; chỉ giữ đường tải minh chứng QA và ảnh khảo sát
DO $$
BEGIN
  IF to_regclass('storage.objects') IS NULL THEN
    RETURN;
  END IF;

  EXECUTE 'DROP POLICY IF EXISTS kiosk_anon_read_objects ON storage.objects';
  EXECUTE 'DROP POLICY IF EXISTS kiosk_anon_upload_objects ON storage.objects';
  EXECUTE 'DROP POLICY IF EXISTS hnm_anon_survey_upload ON storage.objects';
  EXECUTE $p$
    CREATE POLICY hnm_anon_survey_upload ON storage.objects
    FOR INSERT TO anon
    WITH CHECK (bucket_id = 'documents' AND name LIKE 'surveys/%')
  $p$;
END $$;
