-- ⚠️ SCRIPT THỦ CÔNG — KHÔNG PHẢI MIGRATION. Đã tách khỏi supabase/migrations để `supabase db push` không tự chạy.
-- Script XÓA VẬT LÝ y lệnh SABL, giao nhận và lưu mẫu (trái chính sách lưu trữ ≥ 12 tháng), tắt trigger bảo vệ
-- trên hnm_therapeutic_orders và bỏ qua lỗi theo từng bảng. Chỉ chạy khi đã sao lưu, thử khôi phục và có phê duyệt.
-- Dọn dữ liệu y lệnh suất ăn bệnh lý, giao nhận 6 khung giờ & các bảng giao dịch liên quan
-- (giữ nguyên tài khoản & danh mục chế độ ăn / khoa phòng / tầng).
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.hnm_therapeutic_orders') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.hnm_therapeutic_orders DISABLE TRIGGER USER;';
  END IF;
END $$;

DO $$
DECLARE
  v_tables text[] := ARRAY[
    'hnm_delivery_batch_lines',
    'hnm_delivery_batches',
    'hnm_delivery_couriers',
    'hnm_handover_slips',
    'hnm_distribution_history',
    'hnm_distribution_logs',
    'hnm_meal_distributions',
    'hnm_meal_adjustments',
    'hnm_meal_samples',
    'hnm_leftover_meals',
    'hnm_therapeutic_orders',
    'hnm_patient_allergies',
    'hnm_pos_orders',
    'hnm_sample_retention'
  ];
  v_tbl text;
BEGIN
  FOREACH v_tbl IN ARRAY v_tables
  LOOP
    IF to_regclass(format('public.%I', v_tbl)) IS NOT NULL THEN
      BEGIN
        EXECUTE format('DELETE FROM public.%I;', v_tbl);
      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Bo qua bang % do rang buoc: %', v_tbl, SQLERRM;
      END;
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF to_regclass('public.hnm_therapeutic_orders') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.hnm_therapeutic_orders ENABLE TRIGGER USER;';
  END IF;
END $$;

COMMIT;