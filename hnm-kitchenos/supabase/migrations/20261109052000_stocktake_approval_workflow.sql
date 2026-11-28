-- 1. Nới lỏng constraint trạng thái của phiếu kiểm kê
ALTER TABLE public.hnm_stocktake_sessions DROP CONSTRAINT IF EXISTS hnm_stocktake_sessions_status_check;
ALTER TABLE public.hnm_stocktake_sessions ADD CONSTRAINT hnm_stocktake_sessions_status_check CHECK (status IN ('DRAFT', 'SUBMITTED', 'APPROVED'));

-- 2. Thêm các cột lưu vết người duyệt và thời gian
ALTER TABLE public.hnm_stocktake_sessions ADD COLUMN IF NOT EXISTS submitted_by uuid REFERENCES auth.users(id);
ALTER TABLE public.hnm_stocktake_sessions ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE public.hnm_stocktake_sessions ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES auth.users(id);
ALTER TABLE public.hnm_stocktake_sessions ADD COLUMN IF NOT EXISTS approved_at timestamptz;

-- 3. Hàm RPC: Gửi duyệt (DRAFT -> SUBMITTED)
CREATE OR REPLACE FUNCTION public.fn_submit_stocktake(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_status text;
BEGIN
    IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'WAREHOUSE') THEN
        RAISE EXCEPTION 'Chỉ ADMIN hoặc WAREHOUSE mới được gửi duyệt phiếu kiểm kê';
    END IF;

    SELECT status INTO v_status FROM public.hnm_stocktake_sessions WHERE id = p_session_id FOR UPDATE;
    IF v_status != 'DRAFT' THEN
        RAISE EXCEPTION 'Chỉ phiếu nháp mới được gửi duyệt';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.hnm_stocktake_lines WHERE session_id = p_session_id AND actual_qty IS NOT NULL) THEN
        RAISE EXCEPTION 'Phải nhập ít nhất một số đếm thực tế trước khi gửi duyệt';
    END IF;

    UPDATE public.hnm_stocktake_sessions
    SET status = 'SUBMITTED', submitted_by = auth.uid(), submitted_at = now()
    WHERE id = p_session_id;
END; $$;

-- 4. Hàm RPC: Phê duyệt và điều chỉnh tồn kho (SUBMITTED -> APPROVED)
CREATE OR REPLACE FUNCTION public.fn_approve_stocktake(p_session_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_status text;
    v_line record;
    v_variance numeric;
BEGIN
    -- Chỉ ADMIN (Quản lý) mới được duyệt
    IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN') THEN
        RAISE EXCEPTION 'Chỉ ADMIN mới được phê duyệt phiếu kiểm kê';
    END IF;

    SELECT status INTO v_status FROM public.hnm_stocktake_sessions WHERE id = p_session_id FOR UPDATE;
    IF v_status != 'SUBMITTED' THEN
        RAISE EXCEPTION 'Chỉ phiếu đã gửi duyệt mới được phê duyệt';
    END IF;

    -- Quét từng dòng để điều chỉnh tồn kho
    FOR v_line IN SELECT batch_id, system_qty, actual_qty FROM public.hnm_stocktake_lines WHERE session_id = p_session_id AND actual_qty IS NOT NULL LOOP
        v_variance := v_line.actual_qty - v_line.system_qty;

        IF v_variance != 0 THEN
            -- Cập nhật lại số lượng tồn kho của Lô
            UPDATE public.inventory_batches SET qty = v_line.actual_qty WHERE id = v_line.batch_id;

            -- Cập nhật tồn kho tổng của Nguyên liệu
            UPDATE public.ingredients i
            SET stock_quantity = stock_quantity + v_variance, updated_at = now()
            FROM public.inventory_batches b
            WHERE b.id = v_line.batch_id AND i.ingredient_id = b.ingredient_id;
        END IF;
    END LOOP;

    -- Chuyển trạng thái phiếu
    UPDATE public.hnm_stocktake_sessions
    SET status = 'APPROVED', approved_by = auth.uid(), approved_at = now()
    WHERE id = p_session_id;
END; $$;

-- 5. Cấp quyền gọi RPC
GRANT EXECUTE ON FUNCTION public.fn_submit_stocktake(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fn_approve_stocktake(uuid) TO authenticated;