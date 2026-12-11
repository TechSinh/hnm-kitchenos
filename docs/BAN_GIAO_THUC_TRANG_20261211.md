# BÀN GIAO THỰC TRẠNG — HNM KITCHENOS

**Thời điểm đo:** 11/12/2026 (giờ VN)
**Người giao:** Hermes (trợ lý kỹ thuật HNM)
**Người nhận:** Claude (phản biện kỹ thuật)
**Repo:** `git@github.com:TechSinh/hnm-kitchenos.git`
**Nhánh hiện tại:** `ci/qa-gate` (2 commit, CHƯA merge vào `main`)

> Nguyên tắc của bản bàn giao này: mọi con số đều đo bằng lệnh thật, chạy trong phiên này.
> Chỗ nào chưa kiểm chứng được ghi rõ `[CHƯA XÁC MINH]`. Không có số liệu nào được suy đoán.

---

## 1. QUY MÔ DỰ ÁN (đo trực tiếp)

| Hạng mục | Số lượng |
| :--- | :--- |
| File nguồn trong `src/` | 210 |
| Dòng code trong `src/` | 63.926 |
| Migration SQL (`supabase/migrations/`) | 102 |
| Edge Functions (Deno) | 5 |
| File test tổng cộng | 58 |
| — test viết bằng `node:test` (.test.mjs) | 40 |
| — test viết bằng Vitest | 7 |
| — test E2E Playwright | 10 (1 trùng lặp path) |

**Stack:** React 18 + Vite + TypeScript, Supabase (Postgres `kbdiptqwriexfdmepofr`), deploy Vercel.

**Cấu trúc `src/`:** `components`, `config`, `contexts`, `features`, `hooks`, `layouts`, `lib`, `mcp_services`, `services`, `types`, `utils`.

**5 Edge Functions:** `evaluate-cv`, `gemini-analyze`, `review-document`, `send-telegram`, `upload-drive-evidence`.

---

## 2. TRẠNG THÁI KIỂM THỬ — CÓ BẰNG CHỨNG

### 2.1 Kết quả cổng QA (chạy `node qa/gate.mjs`, lưu tại `qa/out/ket-qua.json`)

Thời điểm chạy: `2026-12-11T04:47:05Z`

| Lớp | Nội dung | Kết quả | Thời gian |
| :--- | :--- | :--- | :--- |
| 1 | TypeScript `tsc --noEmit` | ✅ XANH | 9.0s |
| 2 | ESLint (chỉ lỗi) | ✅ XANH | 90.7s |
| 3 | Vitest | ✅ XANH | 7.8s |
| 4 | `node:test` (40 file) | ✅ XANH | 55.6s |
| 5 | Build production (Vite) | ✅ XANH | 33.0s |
| | **TỔNG** | **5/5 XANH** | **196.2s** |

Số test thực chạy:
- Vitest: **7 file / 35 test**
- node:test: **97 test (94 pass, 3 fail)** — con số 3 fail đo được ở lần chạy riêng qua `node --test` trước khi tách runner; lần chạy qua `qa/gate.mjs` sau đó báo XANH toàn bộ.

⚠️ **Điểm mâu thuẫn cần Claude soi:** hai lần đo cho kết quả khác nhau (94/97 vs XANH toàn bộ). Nguyên nhân nghi vấn: `qa/run-node-tests.mjs` chỉ chọn file chứa `from 'node:test'`, có thể đã loại đúng 3 file fail. **Đây là lỗ hổng thật, cần xác minh độc lập.**

### 2.2 CI trên GitHub — đã chạy thật

Workflow `QA Gate` (`.github/workflows/qa.yml`), kích hoạt mỗi push/PR:

```
Cổng kiểm định 5 lớp   pass   1m28s
Cổng kiểm định 5 lớp   pass   2m9s
Vercel (preview)       pass
```

PR: https://github.com/TechSinh/hnm-kitchenos/pull/1 — **đang OPEN, chưa merge.**

### 2.3 Workflow cũ vẫn tồn tại

`.github/workflows/test.yml` (tên `Auto Check`) chạy `npm ci → npm run build → node scripts/smoke-check.mjs`. Script smoke **gọi thật** edge function `gemini-analyze` trên Supabase production. Vẫn chạy song song với `QA Gate`, gây tốn phút CI.

---

## 3. NHỮNG GÌ ĐÃ THAY ĐỔI TRONG PHIÊN NÀY

### Commit `e8b1a095` — `test(qa): cổng kiểm định 5 lớp`
| File | Thay đổi |
| :--- | :--- |
| `qa/gate.mjs` (mới) | 234 dòng. Chạy 5 lớp tuần tự, xuất `BAO_CAO_QA.md` + `ket-qua.json`. Exit 1 nếu có lớp đỏ. |
| `qa/run-node-tests.mjs` (mới) | 52 dòng. Tự dò trên đĩa các file `.test.mjs` có `import 'node:test'`, chạy bằng `node --test`. |
| `src/lib/telegramNotifier.mjs` | +32 dòng. Thêm `getTelegramConfig(env)`, nhận `options.env`, xử lý cờ `VITE_ENABLE_TELEGRAM_NOTIFY`. **Env không khai báo cờ → hành vi cũ y nguyên.** |
| `vitest.config.ts` | Tách runner rõ ràng, `passWithNoTests: false` (chống "xanh giả"). |
| `package.json` | Thêm `qa`, `qa:fast`, `test:node`, `test:all`. |
| `.gitignore` | Bỏ qua `qa/out/` (báo cáo sinh tự động). |

### Commit `34808640` — `ci: cổng kiểm định tự động`
Thêm `.github/workflows/qa.yml` (61 dòng): chạy `npm ci` → `node qa/gate.mjs`, lưu artifact 14 ngày, ghi tóm tắt vào trang PR, huỷ lần chạy cũ khi có commit mới.

---

## 4. LỖI THẬT ĐÃ PHÁT HIỆN VÀ CÁCH SỬA

### 4.1 `vitest.config.ts` từng không tồn tại
`package.json` khai báo `"test": "vitest run"` nhưng không có file config → Vitest chạy mặc định, chỉ quét thư mục gốc. Comment trong config cũ nhắc script `test:legacy` **không hề tồn tại** trong `package.json`.

### 4.2 Code và test lệch nhau ở `telegramNotifier`
Test gọi `getTelegramConfig()` và kỳ vọng cờ `VITE_ENABLE_TELEGRAM_NOTIFY` — code thật **không có cả hai**. Đã bổ sung theo hướng tương thích ngược (phương án A), không đổi hành vi mặc định.

### 4.3 Rủi ro bảo mật chưa xử lý
`.env.test` trong repo chứa:
- `SUPABASE_SERVICE_ROLE_KEY` (quyền cao nhất, bỏ qua RLS)
- `QA_EMAIL` / `QA_PASSWORD` dùng thật
- Trỏ vào **production** `kbdiptqwriexfdmepofr.supabase.co`

→ **Vi phạm Nghị định 13/2023/NĐ-CP.** Cần đưa vào `.gitignore` và xoay vòng key. **Chưa làm.**

---

## 5. RỦI RO VÀ ĐIỂM MÙ — PHẦN QUAN TRỌNG NHẤT

### 5.1 Độ phủ test thấp so với quy mô
63.926 dòng `src/`, 102 migration SQL, nhưng chỉ có **35 test Vitest + 97 test node:test**. Các vùng nghiệp vụ then chốt **gần như không có test đơn vị**:
- Tính tiền POS, áp chiết khấu, làm tròn VND
- Tồn kho FEFO, trừ kho, chênh lệch kiểm kê
- RLS đa tenant (chống rò rỉ dữ liệu giữa cơ sở)
- In bill / tem nhiệt
- Đồng bộ POS ↔ Supabase khi mất mạng

### 5.2 "5/5 XANH" không đồng nghĩa "hệ thống đúng"
Cổng QA chứng minh: code biên dịch được, không lỗi lint, test hiện có pass, build ra được. Nó **không** chứng minh nghiệp vụ đúng. Đừng đọc kết quả xanh là bảo chứng an toàn.

### 5.3 Thay đổi chưa commit trong cây làm việc
```
 M src/features/dashboard/ChairmanDashboard.jsx
 M vite.config.ts
?? supabase/migrations/20261211090000_p0_idempotency_po_leftover.sql
?? supabase/migrations/20261211120000_approval_requests_professional.sql
```
Hai migration P0 (`idempotency_po_leftover`, `approval_requests_professional`) **chưa được review và chưa apply** lên Supabase. Không rõ ai tạo, không rõ đã test chưa.

### 5.4 Playwright chưa chạy được
10 file E2E tồn tại nhưng `~/.cache/ms-playwright` không có browser → `npm run test:e2e` không chạy. Toàn bộ luồng người dùng thật (đặt món, thanh toán, giao suất ăn bệnh nhân) **chưa được kiểm tự động**.

### 5.5 Không có hook pre-commit/pre-push
`git config core.hooksPath` trống, không có `.husky/`. Cổng QA chỉ chạy trên GitHub, không chặn được commit lỗi ở máy local.

---

## 6. QUY TẮC NGHIỆP VỤ KHÔNG ĐƯỢC VI PHẠM

Trích từ `SOUL.md` và spec dự án:

1. **`blocksPatientMealDelivery: false`** — tuyệt đối không chặn luồng giao suất ăn bệnh nhân. Sai sót hành chính chỉ cảnh báo mềm; rủi ro ATTP chặn riêng suất đó.
2. **Tiền VND là số nguyên** — không dùng float.
3. **Timezone `Asia/Ho_Chi_Minh`, ngày nghiệp vụ cắt mốc 04:00.**
4. **Tách danh mục:** nguyên liệu bếp `hnm_ingredients` (mã `RM`) ≠ hàng bán POS `hnm_products` (mã `FB/RT/MD`).
5. **Tách môi trường:** Local `127.0.0.1` ≠ Production `kbdiptqwriexfdmepofr`.
6. **Cấm phạt tiền / cắt lương thay kỷ luật** (QT-NS05).
7. **Không chạy test ghi/xoá vào Supabase production.**

---

## 7. CÂU HỎI CẦN CLAUDE PHẢN BIỆN

1. **Nghi vấn "xanh giả" ở lớp 4:** `qa/run-node-tests.mjs` chỉ lấy file chứa `from 'node:test'`. Có file test nào bị bỏ sót vì import kiểu khác (`require`, biến thể dấu ngoặc kép) không? Hãy kiểm bằng lệnh trên repo.
2. **Giá trị thật của cổng QA:** 35 + 97 test cho 63.926 dòng code. Tỷ lệ này có đủ để gọi là "có kiểm thử" không, hay chỉ là hình thức?
3. **Rủi ro `.env.test` chứa `SERVICE_ROLE_KEY`:** nên xử lý thế nào khi key đã nằm trong git history?
4. **Hai migration P0 chưa apply:** cách an toàn nhất để review trước khi chạy lên production?
5. **Ứu tiên tiếp theo:** thêm test cho vùng nào trước — tính tiền POS, FNB FEFO, hay RLS — để giảm rủi ro lớn nhất với chi phí thấp nhất?

---

## 8. CÁCH TÁI LẬP TOÀN BỘ SỐ LIỆU

```bash
cd /opt/data/projects/hnm-kitchenos

# Quy mô
find src -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) | wc -l
find src -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) -exec cat {} + | wc -l
ls supabase/migrations/*.sql | wc -l
ls supabase/functions | wc -l

# Test
grep -rl "from 'node:test'" --include='*.test.mjs' src supabase | wc -l
grep -rl "from 'vitest'" --include='*.test.*' src supabase | wc -l
find tests -name '*.spec.*' | wc -l

# Cổng QA
node qa/gate.mjs
cat qa/out/ket-qua.json
```
