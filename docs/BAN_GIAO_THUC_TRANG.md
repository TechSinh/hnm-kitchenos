# BÀN GIAO THỰC TRẠNG — HNM KITCHENOS

**Đo lúc:** 11/12/2026 · **Nhánh:** `ci/qa-gate` · **Commit:** `f49c9a27`
**Repo:** https://github.com/TechSinh/hnm-kitchenos

> Mọi số dưới đây đo bằng lệnh thật trong phiên này. Chỗ chưa kiểm được ghi `[CHƯA XÁC MINH]`.

---

## 1. QUY MÔ

| Hạng mục | Số |
| :--- | :--- |
| File nguồn `src/` | 210 |
| Dòng code `src/` | 63.926 |
| Migration SQL | 102 |
| Edge Functions | 5 |
| File test | 58 |

**Edge Functions:** `evaluate-cv`, `gemini-analyze`, `review-document`, `send-telegram`, `upload-drive-evidence`

**Phân loại 58 file test:**
- `node:test` (.test.mjs): **40**
- Vitest (.test.ts/js): **4**
- Vitest (.test.mjs): **3**
- Playwright E2E: **10**
- File rác `.bak`: 1

---

## 2. TRẠNG THÁI KIỂM THỬ — THẬT

### Cổng QA (`node qa/gate.mjs`) — nguồn: `qa/out/ket-qua.json`

| Lớp | Nội dung | Kết quả | Giây |
| :--- | :--- | :--- | :--- |
| 1 | `tsc --noEmit` | XANH | 9.0 |
| 2 | ESLint (chỉ lỗi) | XANH | 90.7 |
| 3 | Vitest | XANH | 7.8 |
| 4 | `node:test` (40 file) | XANH | 55.6 |
| 5 | Build Vite | XANH | 33.0 |
| | **TỔNG** | **5/5 XANH** | **196.2** |

### CI GitHub — đã chạy thật
```
Cổng kiểm định 5 lớp   pass   1m28s
Cổng kiểm định 5 lớp   pass   2m9s
Vercel preview         pass
```
**PR #1:** https://github.com/TechSinh/hnm-kitchenos/pull/1 — **đang OPEN, chưa merge.**

---

## 3. ĐÃ THAY ĐỔI GÌ (3 commit, chưa vào `main`)

Nhánh `ci/qa-gate` đi trước `origin/main` **3 commit**:

| Commit | Nội dung |
| :--- | :--- |
| `e8b1a095` | Thêm `qa/gate.mjs` (234 dòng), `qa/run-node-tests.mjs` (52 dòng); sửa `telegramNotifier.mjs` (+32 dòng); tách `vitest.config.ts`; thêm 4 script npm; gitignore `qa/out/` |
| `34808640` | Thêm `.github/workflows/qa.yml` (61 dòng) — chạy gate mỗi push/PR, lưu artifact 14 ngày |
| `f49c9a27` | Bản bàn giao trước (nay thay bằng file này) |

**Sửa `telegramNotifier.mjs`:** thêm `getTelegramConfig(env)`, nhận `options.env`, xử lý cờ `VITE_ENABLE_TELEGRAM_NOTIFY`. Không khai báo cờ → hành vi cũ giữ nguyên.

---

## 4. LỖI ĐÃ TÌM VÀ SỬA

1. **`vitest.config.ts` từng không tồn tại** — `npm test` chạy mặc định, chỉ quét thư mục gốc, bỏ sót toàn bộ test trong `src/`.
2. **Code lệch test ở `telegramNotifier`** — test gọi `getTelegramConfig()` và cờ env; code thật không có cả hai. Đã sửa theo hướng tương thích ngược.

---

## 5. RỦI RO THẬT — ĐỌC KỸ

### 5.1 Độ phủ test quá thấp so với quy mô
63.926 dòng `src/` + 102 migration nhưng chỉ **39 test Vitest** và **97 test node:test**.
Không có test đơn vị cho: tính tiền POS, làm tròn VND, tồn kho FEFO, RLS đa tenant, in bill, đồng bộ khi mất mạng.
→ **"5/5 XANH" chỉ chứng minh code biên dịch được và build ra được. Không chứng minh nghiệp vụ đúng.**

### 5.2 `qa/run-node-tests.mjs` có thể bỏ sót test
Script chỉ lấy file chứa chuỗi `from 'node:test'`. File dùng `require('node:test')` hoặc ngoặc kép sẽ bị bỏ qua im lặng. `[CHƯA XÁC MINH]` có file nào như vậy không.

### 5.3 `.env.test` chứa `SERVICE_ROLE_KEY`
**Đã kiểm:** file này **KHÔNG bị git track** (chỉ `.env.example` được track). Rủi ro chỉ ở máy local, không lộ qua GitHub. Vẫn nên đổi key định kỳ.

### 5.4 Playwright chưa chạy được
10 file E2E tồn tại, `~/.cache/ms-playwright` **rỗng** → `npm run test:e2e` không chạy. Toàn bộ luồng người dùng thật chưa được kiểm tự động.

### 5.5 Không có hook local
`git config core.hooksPath` trống, không có `.husky/`. Gate chỉ chạy trên GitHub.

### 5.6 Thay đổi chưa commit trong cây làm việc
```
 M src/features/dashboard/ChairmanDashboard.jsx
 M vite.config.ts
?? supabase/migrations/20261211090000_p0_idempotency_po_leftover.sql
?? supabase/migrations/20261211120000_approval_requests_professional.sql
```
2 migration P0 **chưa review, chưa apply** lên Supabase. Không rõ ai tạo. `[CHƯA XÁC MINH]` nội dung.

### 5.7 Workflow cũ vẫn chạy song song
`.github/workflows/test.yml` (`Auto Check`) gọi thật edge function `gemini-analyze` trên production mỗi ngày lúc 07:30. Tốn phí + phụ thuộc mạng.

---

## 6. QUY TẮC KHÔNG ĐƯỢC VI PHẠM

1. `blocksPatientMealDelivery: false` — không chặn luồng giao suất ăn bệnh nhân.
2. Tiền VND là số nguyên (không float).
3. Timezone `Asia/Ho_Chi_Minh`, ngày nghiệp vụ cắt mốc **04:00**.
4. Tách `hnm_ingredients` (RM) khỏi `hnm_products` (FB/RT/MD).
5. Tách Local `127.0.0.1` khỏi Prod `kbdiptqwriexfdmepofr`.
6. Cấm phạt tiền / cắt lương thay kỷ luật (QT-NS05).
7. Không chạy test ghi/xoá vào Supabase production.

---

## 7. VIỆC TIẾP THEO — ƯU TIÊN

| # | Việc | Vì sao |
| :--- | :--- | :--- |
| 1 | Merge PR #1 | Gate chưa vào `main` thì không bảo vệ được gì |
| 2 | Review + apply 2 migration P0 | Đang treo, không rõ nội dung |
| 3 | Cài Playwright browser, chạy 10 E2E | Luồng người dùng thật chưa kiểm lần nào |
| 4 | Viết test tính tiền POS + FEFO | Vùng rủi ro tiền/kho cao nhất |
| 5 | Cài hook pre-push local | Chặn lỗi trước khi lên GitHub |
| 6 | Gộp/xoá workflow `test.yml` cũ | Tránh tốn phí gọi production mỗi ngày |

---

## 8. LỆNH TÁI LẬP

```bash
cd /opt/data/projects/hnm-kitchenos

find src -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) | wc -l
find src -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.js" -o -name "*.jsx" \) -exec cat {} + | wc -l
ls supabase/migrations/*.sql | wc -l
grep -rl "from 'node:test'" --include='*.test.mjs' src supabase | wc -l
find tests -name '*.spec.*' | wc -l

node qa/gate.mjs && cat qa/out/ket-qua.json
```
