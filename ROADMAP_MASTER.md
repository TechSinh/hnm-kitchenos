# ROADMAP MASTER — HNM KITCHENOS (HỢP NHẤT)

**Phiên bản:** V1.0 — ban hành 10/12/2026
**Mốc code tham chiếu:** `57a381b1` (branch `main`)
**Thay thế cách đọc cũ:** file này là **nguồn duy nhất** về tiến độ. Hai file cũ giữ lại làm lịch sử, KHÔNG dùng để báo cáo tiến độ nữa:
- `ROADMAP_OPERATION.md` — lịch sử chiến dịch GĐ1–GĐ4 (24 mục đã đánh dấu `[x]`).
- `PROJECT_ROADMAP.md` — đặc tả kỹ thuật 9 module (luật nghiệp vụ, lằn ranh đỏ). Vẫn là **chuẩn tham chiếu nghiệp vụ**, không phải bảng tiến độ.

**URL Production:** https://hnm-kitchenos-mbis-pham-tuan-sinh.vercel.app/
**Supabase:** `kbdiptqwriexfdmepofr`

---

## QUY ƯỚC NHÃN TRẠNG THÁI

| Nhãn | Ý nghĩa |
| :--- | :--- |
| `[x]` | Đã có code trong repo **và** đã đọc xác nhận |
| `[~]` | Có code nhưng chưa xác minh chạy đúng trên môi trường thật |
| `[ ]` | Chưa làm |
| `[CHƯA XÁC MINH]` | Không kết luận được từ repo — cần kiểm tra DB/runtime/hợp đồng |

---

## GIAI ĐOẠN 1 — POS & GIAO DIỆN (ĐÓNG)

Trạng thái: hoàn tất phần code, chỉ còn nợ kỹ thuật.

- [x] Build production ổn định, xử lý xung đột `xlsx`.
- [x] POS Căng tin T2/T4: tab nhóm món động, big touch target, badge số lượng.
- [x] Phím tiền nhanh (10k–500k + "Vừa đủ tiền").
- [x] VietQR động Napas247 — ổn định mã khi giỏ đổi (commit `57a381b1`).
- [x] Loa Web Audio "Ting ting" + SpeechSynthesis đọc số tiền.
- [x] In bill nhiệt 80mm & 58mm, 1 chạm.
- [x] Offline IndexedDB Outbox + `PosOutboxStatus` + chống trùng Idempotency.
- [~] Menu tinh gọn 83→45 mục / 8 nhóm + Trung tâm điều hành (commit `b8ea690b`).

**Nợ kỹ thuật ghi nhận (chưa xử lý):**
- `[CHƯA XÁC MINH]` Số lỗi/warning ESLint hiện tại — lần đo trước ghi 149 warning, 0 error; cần đo lại trên `main`.
- `[CHƯA XÁC MINH]` Số lỗi TypeScript — đặc tả cũ ghi 228 lỗi, chưa kiểm lại trên `main`.

---

## GIAI ĐOẠN 2 — KHO & QUY TRÌNH QT.39.HNM (ĐÓNG PHẦN MỀM)

- [x] Auto PO từ BOM vs tồn kho (`AutoPOManager` tại `/po-auto`).
- [x] FEFO + cảnh báo hạn dùng 3 mức màu (`/expiry`).
- [x] Phân luồng hầm B1: Ô VÀNG 05h–07h (tươi sống), Ô XANH 07h30–08h30 (khô/hóa chất).
- [x] Bảng tra SKU Master V1.2 + 15 mã đạm `RM-PR-001-KG`…`RM-PR-015-KG`.
- [x] White-list auto-approval 15 mặt hàng đạm cốt lõi.
- [x] Local-first gateway SQLite cho giờ cao điểm hầm B1.
- [x] Smart Gate Service: máy chấm công khuôn mặt + Camera Imou → Supabase (chu kỳ 15 phút).

**Tồn đọng nghiệp vụ:**
- [ ] **Barem hao hụt rã đông** — biểu mẫu đã ban hành, **chưa có số liệu thực tế** `[CHƯA CÓ DỮ LIỆU]`. Cần TQL Loan chạy mẫu ngẫu nhiên rồi nhập lại.
- `[CHƯA XÁC MINH]` View tồn kho theo ngày / theo lô — phiên rà soát trước có nêu nghi vấn cột ngày và trạng thái `ACTIVE`, nhưng **không tìm thấy** `v_ton_kho_hien_tai` / `ton_kho_cuoi` trong repo hiện tại. Phải xác định lại DB thật trước khi kết luận.

---

## GIAI ĐOẠN 3 — SABL & ATTP (ĐÓNG PHẦN MỀM, MỞ NGHIỆM THU)

### 3.1. Đã xác minh bằng đọc code

- [x] **Danh mục y lệnh** `hospitalDietCatalog.mjs`: 21 khoa CSNB (có `hisCode` + alias), 6 khung giờ HIS (06/09/11/15/18/21), 11 nhóm bệnh lý (BT, DD, HP, TM, TN, GM, GO, NK, DN, EBT, UT), 82 mã suất ăn có đơn giá + chỉ số E-P-L-G + VAT 8%.
- [x] **Nhập Excel chặt** `patientImport.mjs`: sai 1 dòng → hủy toàn bộ; chặn `8h`, `Đêm`, `SESSION_99`, ngày không tồn tại; chống trùng theo `[PID, ngày, khung, mã ăn]`.
- [x] **Bóc tin Zalo** `nutritionMessageParser.mjs`: nhận diện khoa/khung giờ/mã ăn/tên BN, tách nhiều mệnh đề.
- [x] **Rule 5 bước** `sablDeliveryRules.mjs` — nhiệt độ xuất bếp ≥60°C, xe sạch XE_03–XE_06, đối chiếu 100% tên+giường+mã, xe bẩn riêng.
- [x] **DB là tầng chặn thật** `fn_record_sabl_delivery` (`20261109012000_sabl_delivery_workflow.sql`):
  - DISPATCH: chặn nếu mẻ đã có NCR, nhiệt độ <60, mã ăn lệch, `cooking_end_at` ở tương lai.
  - HANDOFF: nhiệt độ ≤50 **hoặc** quá 120 phút → ghi NCR `C.5.01-BM`, đổi **toàn mẻ** sang `RECALLED`, trả `ok:false`.
  - BEDSIDE: vắng mặt >15 phút mà không có ghi chú điều dưỡng → chặn; tự phân `DELIVERED` / `HANDOVER_TO_NURSE` / `WAITING_PATIENT`.
  - COLLECT: cấm xe sạch; quá 120 phút → cờ `tray_collection_late`.
  - Chống trùng bằng `p_idempotency_key` + advisory lock.
- [x] **Chặn NaN/Infinity** nhiệt độ (`20261109033000_sabl_finite_temperature.sql`, `NOT VALID`).
- [x] **Quản trị tổ SABL** `sablGovernance.mjs`: định biên 450 suất/ngày, ngưỡng OT +15%, kỹ năng "Chia suất bệnh lý" ≥ Cấp 2, KPI Chất lượng 20% / Tiến độ 15%.
- [x] **Rào chắn** `blocksPatientMealDelivery: false` — lỗi chứng từ chỉ cảnh báo mềm.

### 3.2. Việc phải làm (GĐ5 sẽ xử lý)

- [ ] **Lệch kiểm soát giữa client và DB:** chặn kỹ năng ≥Cấp 2 **chỉ có ở client** (`SablDeliveryDialog`); DB chỉ kiểm role ADMIN/CHEF/QA. Gọi RPC trực tiếp sẽ **bỏ qua** kiểm kỹ năng → phải đưa vào DB.
- [ ] **Lệch parser:** Excel sai thì chặn; Zalo sai thì **âm thầm mặc định `BT01` / `SESSION_05`** và vẫn ghi bảng điều chỉnh → nguồn lệch số suất.
- [ ] **Xung đột giá:** `DietsPage.tsx` có 38 mã fallback giá đồng loạt **30.700đ**, trong khi `hospitalDietCatalog.mjs` ghi giá riêng (BT05 20.500đ, NK01 5.000đ, HP02A 12.300đ…). Bấm "Lưu đủ 38 mã 19/11" sẽ **ghi đè giá vào DB**.
- `[CHƯA XÁC MINH]` Giá đúng theo hợp đồng `01/02/2026/PLHĐDV/BVBM-HNM` — **cần Mr Sinh cung cấp bảng giá gốc**. Không tự chọn.
- `[CHƯA XÁC MINH]` 2 migration SABL đã apply trên `kbdiptqwriexfdmepofr` hay chưa.

---

## GIAI ĐOẠN 4 — MCP & TELEGRAM (ĐÓNG, CHUYỂN VẬN HÀNH)

- [x] MCP servers `/opt/data/mcp-lab/`: `hnm_ops_server.py`, `hnm_core_server.py`, `hnm_dot2/3/4_server.py`.
- [x] Hàng đợi cảnh báo `alert_queue.json` + phát hiện lệch ca.
- [x] Giao thức Hybrid Max 3 lớp phản biện.
- [x] Cổng chặn PO + van an toàn 15 phút + 3 nút Telegram.
- [~] Dual-AI Council (Hermes × Gemini) — quy trình có, chưa có log vận hành định kỳ.

---

## GIAI ĐOẠN 5 — ỔN ĐỊNH HÓA & GO-LIVE BẠCH MAI NINH BÌNH (MỚI — ĐANG MỞ)

Mục tiêu: đưa hệ thống từ "code xong" sang "chạy thật, số khớp, người dùng làm được".

### 5.1. Chất lượng mã
- [ ] Đo lại ESLint + TypeScript trên `main`, chốt con số thật (cấm dùng số cũ).
- [ ] Dọn về 0 error; warning giảm theo ngưỡng đặt ra.

### 5.2. CSDL & RPC
- [ ] Xác minh danh sách migration đã apply trên `kbdiptqwriexfdmepofr`.
- [ ] Xác minh `fn_record_sabl_delivery` tồn tại và đúng phiên bản.
- [ ] Chuyển kiểm tra kỹ năng ≥Cấp 2 từ client xuống DB.
- [ ] Xác định lại view tồn kho theo ngày/lô (nếu tồn tại) trước khi sửa.

### 5.3. Dữ liệu & giá
- [ ] Chốt bảng giá hợp đồng với Mr Sinh → sửa `DietsPage.tsx` và `hospitalDietCatalog.mjs` về **một nguồn**.
- [ ] Chặn nút "Lưu đủ 38 mã" ghi đè giá khi chưa đối chiếu.
- [ ] Siết parser Zalo: không mặc định `BT01`/`SESSION_05` khi thiếu căn cứ — chuyển sang trạng thái cần xác nhận.

### 5.4. Nghiệm thu hiện trường
- [ ] Chạy 1 ca trưa thật theo 13 mốc tiến độ (05:30 → 13:40), ghi giờ thực tế từng mốc chặn.
- [ ] Đo nhiệt độ xuất bếp / bàn giao thực tế, đối chiếu ngưỡng 60°C / 50°C.
- [ ] Kiểm tra luồng vắng mặt bệnh nhân >15 phút trên thực địa.
- [ ] Thu hồi khay bẩn: đo SLA 120 phút.

### 5.5. Đào tạo & bàn giao
- [ ] Đào tạo thu ngân POS: VietQR, in bill, offline sync.
- [ ] Đào tạo điều dưỡng: ký nhận mobile 1 chạm.
- [ ] Đào tạo tổ SABL: 5 bước giao nhận + ghi NCR.
- [ ] Bộ tài liệu QT/HD nạp vào `hnm_documents_repository` (hiện `SopQuickReference` chỉ hiển thị bản đã duyệt).

### 5.6. Chốt sổ ca
- [ ] Đối soát doanh thu POS: tiền mặt thực đếm vs hệ thống.
- [ ] Kiểm soát hủy hóa đơn: bắt buộc mã duyệt của QLC/Kế toán.
- `[CHƯA XÁC MINH]` Có cơ chế xác nhận **tất cả thiết bị POS đã đồng bộ** trước khi chốt sổ hay chưa.

---

## NGUYÊN TẮC KHÔNG ĐƯỢC VI PHẠM

1. `blocksPatientMealDelivery: false` — không chặn luồng suất ăn bệnh nhân.
2. Không mở quyền `anon` trên Supabase.
3. Không bịa số liệu — thiếu thì ghi `[CHƯA XÁC MINH]` / `[CHƯA CÓ DỮ LIỆU]` / `[0 THỰC TẾ]`.
4. Không tự chọn giá — chờ hợp đồng.
5. Sai sót hành chính chỉ cảnh báo mềm; rủi ro ATTP chặn riêng suất đó.
