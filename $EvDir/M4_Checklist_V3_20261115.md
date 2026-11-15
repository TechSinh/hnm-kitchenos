# CHECKLIST NGHIỆM THU ĐÓNG GÓI MODULE 4 — FORMAT V3

**Module:** An toàn thực phẩm & Truy xuất nguồn gốc (M4)
**Căn cứ:** Handbook B.9.1 V1.7 · Hợp đồng 02/HĐDV/2025/BVBM-HNM
**Phiên bản đóng gói:** PROD-2026.11.15
**Ngày nghiệm thu:** 15/11/2026
**Người lập:** TQL Trần Thị Loan — Project Director

## A. PHẠM VI & CẤU HÌNH

| STT | Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|---|
| A1 | Đúng phạm vi Module 4 theo Handbook B.9.1 V1.7 | Danh mục 10 chunk M4 | ĐẠT |
| A2 | Không vượt Hợp đồng 02/HĐDV/2025/BVBM-HNM | Đối chiếu phạm vi dịch vụ | ĐẠT |
| A3 | `VITE_ENABLE_MOCK_DATA=false` | `src/lib/supabase.js:4` | ĐẠT |
| A4 | `VITE_SUPABASE_URL=https://kjesaymkfykdqbkvgptp.supabase.co` | `.env` dự án | ĐẠT |
| A5 | Backup CSDL trước Go-live | `HNM_Backup_PreGoLive_20261115.json` — 4516.33 KB | ĐẠT |

## B. ATTP & TRUY XUẤT NGUỒN GỐC

| STT | Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|---|
| B1 | Truy xuất 3 bước qua `trace_batch_origin` | SQL test PASS | ĐẠT |
| B2 | UAT E2E giao diện Web | Playwright 10/10 PASS — 40.4s | ĐẠT |
| B3 | SOP C.2.04 & C.2.05 | `FoodPreparationLog-8ntwWhve.js` | ĐẠT |
| B4 | Sát hạch SOP | `SopAssessmentPreview-DrQ0gUyx.js` | ĐẠT |
| B5 | Bảng + RPC ATTP | `hnm_food_safety_logs`, `fn_record_food_safety_log` | ĐẠT |
| B6 | Bảng + RPC sát hạch | `hnm_sop_assessments`, `fn_record_sop_assessment`, `fn_approve_sop_provisional`, `fn_archive_sop_assessment` | ĐẠT |
| B7 | Bảng + RPC NCC | `suppliers`, `hnm_supplier_assessments`, `fn_supplier_current_score` | ĐẠT |
| B8 | CCP | `hnm_temperature_logs`, `hnm_cooking_ccp_logs`, `ccp_soft_gate_overrides` | ĐẠT |

## C. BUILD & ĐÓNG GÓI

| STT | Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|---|
| C1 | `npm run build` PASS | 3034 modules — `✓ built in 11.58s` | ĐẠT |
| C2 | `dist/index.html` tồn tại | 0.70 kB | ĐẠT |
| C3 | Zero lỗi resolve/parse | Log cuối 15/11/2026 | ĐẠT |
| C4 | Cảnh báo chunk > 500 kB | `ClinicalMealsManager 549.99 kB` — ngoài M4 | ĐẠT có điều kiện (backlog Van 3) |
| C5 | Artifact đóng băng | `dist_PROD-2026.11.15.zip` + SHA256 | ĐẠT |

## D. BẢO MẬT & DỮ LIỆU

| STT | Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|---|
| D1 | RLS hoạt động | Playwright UI thật PASS | ĐẠT |
| D2 | KHÔNG #1 — Không Fake Data | `isMockDataEnabled=false` | ĐẠT |
| D3 | Dư lượng Mock trong bundle | Chưa xóa | ĐIỀU KIỆN — hạn 22/11/2026 |
| D4 | Dead-code `isMockDataEnabled` | 3 file | ĐIỀU KIỆN — hạn 22/11/2026 |

## E. CHỨNG TỪ

| STT | Tiêu chí | Bằng chứng | Kết quả |
|---|---|---|---|
| E1 | KHÔNG #2 — Không ký tên đối tác/bệnh viện trên chứng từ HNM | Chỉ TQL ký | ĐẠT |
| E2 | KHÔNG #3 — Không vượt Hợp đồng 02 | Phạm vi khớp | ĐẠT |
| E3 | Ủy quyền Chủ tịch phê duyệt M4 | Văn bản ủy quyền kèm hồ sơ | ĐẠT |

## F. KÝ NGHIỆM THU

| Vai trò | Họ tên | Chức danh | Ký / Ngày |
|---|---|---|---|
| Người lập & Ký chính | Trần Thị Loan | TQL — Project Director | ____________ / 15/11/2026 |
| Chứng kiến chất lượng | _____________________ | QA/ATTP | ____________ / ____/2026 |
| Phê duyệt | _____________________ | Chủ tịch | ____________ / ____/2026 |

**KẾT LUẬN:** Module 4 ĐẠT đóng gói Production, có 02 điều kiện D3/D4 phải hoàn tất trước 22/11/2026.