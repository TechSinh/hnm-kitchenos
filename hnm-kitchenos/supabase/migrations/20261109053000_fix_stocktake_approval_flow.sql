-- Migration: 20261109053000_fix_stocktake_approval_flow.sql
-- Mục đích: Vá luồng phê duyệt kiểm kê (QLC -> TQL_DU_AN/ADMIN), thêm idempotency và audit log.
-- Lưu ý: Không sửa migration 520 đã áp dụng.

BEGIN;

-- 1. Bổ sung cột vào bảng sessions để lưu vết phê duyệt
ALTER TABLE public.hnm_stocktake_sessions
  ADD COLUMN IF NOT EXISTS approval_idempotency_key uuid UNIQUE,
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- 2. Tạo bảng Audit Log riêng cho Kiểm kê
CREATE TABLE IF NOT EXISTS public.hnm_stocktake_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.hnm_stocktake_sessions(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('SUBMIT', 'APPROVE', 'REJECT')),
  actor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

ALTER TABLE public.hnm_stocktake_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hnm_stocktake_audit_logs FROM public, anon, authenticated;
GRANT SELECT ON public.hnm_stocktake_audit_logs TO authenticated;

CREATE POLICY stocktake_audit_logs_read ON public.hnm_stocktake_audit_logs
  FOR SELECT TO authenticated
  USING (coalesce(public.get_user_role(auth.uid()), '') IN ('ADMIN', 'TQL_DU_AN', 'QLC'));

-- 3. Viết lại RPC Phê duyệt (Đảm bảo đúng quyền và Idempotency)
-- Lưu ý: Giả định bảng session có cột `status` (DRAFT, PENDING_APPROVAL, APPROVED)
CREATE OR REPLACE FUNCTION public.fn_approve_stocktake_session(
  p_session_id uuid,
  p_idempotency_key uuid,
  p_reason text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_role text;
  v_status text;
  v_existing_key uuid;
  v_line record;
  v_diff numeric;
BEGIN
  -- 3.1 Kiểm tra quyền: Chỉ TQL_DU_AN hoặc ADMIN
  v_role := public.get_user_role(auth.uid());
  IF v_role NOT IN ('TQL_DU_AN', 'ADMIN') THEN
    RAISE EXCEPTION 'Chỉ TQL_DU_AN hoặc ADMIN được phê duyệt kiểm kê. Quyền hiện tại: %', v_role;
  END IF;

  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Bắt buộc phải có idempotency_key để phê duyệt.';
  END IF;

  -- 3.2 Khóa dòng và kiểm tra trạng thái / Idempotency
  SELECT status, approval_idempotency_key INTO v_status, v_existing_key
  FROM public.hnm_stocktake_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu kiểm kê: %', p_session_id;
  END IF;

  -- Nếu đã duyệt rồi, kiểm tra xem có đúng key cũ không (Idempotency)
  IF v_status = 'APPROVED' THEN
    IF v_existing_key = p_idempotency_key THEN
      RETURN; -- Thành công (Retry an toàn)
    ELSE
      RAISE EXCEPTION 'Phiếu đã được duyệt bởi một yêu cầu khác.';
    END IF;
  END IF;

  IF v_status != 'PENDING_APPROVAL' THEN
    RAISE EXCEPTION 'Phiếu không ở trạng thái chờ duyệt (Hiện tại: %).', v_status;
  END IF;

  -- 3.3 Thực hiện chốt kho (Cập nhật tồn kho thực tế)
  -- Duyệt qua các dòng kiểm kê để tạo bút toán điều chỉnh tồn kho
  FOR v_line IN
    SELECT batch_id, system_qty, actual_qty FROM public.hnm_stocktake_lines WHERE session_id = p_session_id
  LOOP
    v_diff := coalesce(v_line.actual_qty, 0) - v_line.system_qty;

    IF v_diff != 0 THEN
      -- Cập nhật lại số lượng tồn kho trong bảng inventory_batches
      UPDATE public.inventory_batches
      SET qty = qty + v_diff
      WHERE id = v_line.batch_id;

      -- Ghi log điều chỉnh (nếu cần thiết, hoặc ghi vào audit_logs chung)
    END IF;
  END LOOP;

  -- 3.4 Cập nhật trạng thái phiếu
  UPDATE public.hnm_stocktake_sessions
  SET status = 'APPROVED',
      approval_idempotency_key = p_idempotency_key,
      approved_by = auth.uid(),
      approved_at = clock_timestamp()
  WHERE id = p_session_id;

  -- 3.5 Ghi Audit Log
  INSERT INTO public.hnm_stocktake_audit_logs (session_id, action, actor_id, details)
  VALUES (
    p_session_id,
    'APPROVE',
    auth.uid(),
    jsonb_build_object(
      'idempotency_key', p_idempotency_key,
      'reason', p_reason,
      'role', v_role
    )
  );

END;
$$;

-- Cấp quyền thực thi cho Authenticated
REVOKE ALL ON FUNCTION public.fn_approve_stocktake_session(uuid, uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fn_approve_stocktake_session(uuid, uuid, text) TO authenticated;

COMMIT;