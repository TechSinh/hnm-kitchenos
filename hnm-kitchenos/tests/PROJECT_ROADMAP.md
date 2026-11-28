# HNM-KitchenOS — Master Technical Roadmap & Business Rules Specification

* **Phiên bản tài liệu**: V3.1 (Bản Đặc tả Kỹ thuật tối ưu hóa cho GitHub Copilot / Cursor / AI Agent)
* **Dự án**: Hệ điều hành Quản trị Bếp ăn Công nghiệp, Căng tin & Suất ăn Bệnh lý (HNM-KitchenOS)
* **Công nghệ cốt lõi**: Node.js / TypeScript / PostgreSQL (Prisma ORM) / React 18 / Vite / TailwindCSS

---

## 🤖 CHỈ THỊ TỰ ĐỘNG RÀ SOÁT TIẾN ĐỘ DÀNH CHO AI COPILOT (AUTO-DISCOVERY PROTOCOL)

> **LƯU Ý BẮT BUỘC TRƯỚC KHI SINH MÃ NGUỒN (CRITICAL INSTRUCTION FOR COPILOT):**
> Dự án **HNM-KitchenOS** đang trong quá trình phát triển dở dang và có quy mô lớn. Trước khi thực hiện bất kỳ yêu cầu code nào, AI Copilot **BẮT BUỘC** phải thực hiện quy trình 3 bước sau:
>
> 1. **Tự động quét Workspace hiện tại (Self-Audit)**:
>    * Đọc tệp `prisma/schema.prisma` (hoặc thư mục database hiện hành) để xác định các bảng (Models) và Enums nào đã được khởi tạo.
>    * Quét cây thư mục Backend (`src/modules/`, `src/controllers/`, `src/services/`, `src/routes/`) và Frontend (`src/pages/`, `src/components/`) để nhận diện các tính năng đã code xong, đang làm dở (TODO/Stub) hoặc chưa có.
> 2. **Kế thừa 100% — Tuyệt đối không viết lại từ đầu (Inherit & Extend Only)**:
>    * **CẤM** xóa bỏ hoặc viết đè lại từ đầu các bảng CSDL, API hoặc giao diện đã hoạt động.
>    * Nếu một Module đã có khung sườn, hãy nối tiếp (extend) các hàm còn thiếu và bổ sung đầy đủ các **Validation Rules (Lằn ranh đỏ)** được quy định dưới đây.
> 3. **Triển khai theo Khối hoàn chỉnh (Cohesive Module Implementation)**:
>    * Không bóc tách file quá nhỏ lẻ. Khi hoàn thiện một Module hoặc tính năng còn thiếu, hãy viết trọn vẹn luồng `Schema -> Service (kèm Validation) -> Controller/Route -> UI Component` và thông báo ngắn gọn cho lập trình viên biết những phần nào vừa được quét thấy và bổ sung.

---

## MỐC KỸ THUẬT VÀ CHUẨN BỊ VẬN HÀNH

- **[x] Chặng 1 — hoàn thành mốc kiểm thử cục bộ (Local Test):** theo yêu cầu ghi nhận; lần kiểm tra gần nhất đạt 55/55 test Node, 54/54 migration trên PGlite với fixture và build thành công. Đây không phải nghiệm thu đầy đủ: còn 65 lỗi và 9 cảnh báo lint, 228 lỗi TypeScript, các API kho cũ và staging chưa được xác minh; fixture WIP không cung cấp RPC cho Supabase Local/Staging.
- **[~] Chặng 2 — chuẩn bị khóa nghiệp vụ POS T2/T4:** đã bổ sung liên kết thiết bị và RPC kiểm tra tầng cho cả POS tổng; migration chưa được áp dụng trên Supabase. Chưa có cơ chế xác nhận tất cả thiết bị đã đồng bộ hoặc chốt sổ an toàn; ảnh chụp đối soát hiện tại không phải chốt sổ.

---

## BẢNG ĐỊNH TUYẾN & ĐỐI CHIẾU TIẾN ĐỘ 9 MODULE

*(Copilot tự động đối chiếu cây thư mục thực tế với bảng này để xác định điểm làm tiếp)*

| Mã Module | Tên Phân hệ Nghiệp vụ | Thư mục / Model trọng tâm cần quét | Quy chuẩn / Biểu mẫu áp dụng |
| :--- | :--- | :--- | :--- |
| **MODULE 1** | Quản trị Tổ chức, RBAC & Ma trận 32 MTCV | `User`, `Role`, `Department`, `Permission` | `32 MTCV V1.0`, `43 Vị trí V1.3` |
| **MODULE 2** | Quản lý Suất ăn Bệnh lý (SABL) & Giao nhận 2 Chiều | `MedicalDiet`, `MealOrder`, `SablDelivery`, `DirtyTrayLog` | `SOP C.2.BV11`, `E.01`, `C_5.BV08-BM`, `C_5.BV09-BM` |
| **MODULE 3** | Công thức PO Nguyên liệu, Rã đông, Sơ chế & Kiểm thực | `Ingredient`, `PurchaseOrder`, `ThawingLog`, `PrepLog`, `FoodInspection` | `Master 02`, `SOP C.2.04`, `SOP C.2.05`, `C.5.05-BM` |
| **MODULE 4** | Kiểm soát Chi phí (Food Cost), Kho & Nhà cung cấp | `FoodCostLog`, `WarehouseStorageLog`, `Supplier`, `NonConformanceReport` | `SOP Lưu Kho`, `C.5.04-BM`, `C.5.02-BM`, `C.5.01-BM` |
| **MODULE 5** | Vệ sinh ATTP, Xử lý Khẩn cấp & Sát hạch SOP | `FoodSafetyIncident`, `SopAssessment`, `OperatorCertification` | `SOP C.2.04`, `SOP C.2.05`, `RCA/CAPA` |
| **MODULE 6** | Tiến độ Ca Căng tin T2 & T4, Phục vụ & Đối soát POS | `CanteenShiftTimeline`, `PosReconciliation`, `MisaSyncLog` | `Ca trưa 1.400 suất`, `MISA AMIS POS` |
| **MODULE 7** | Đo lường Sự hài lòng Khách hàng (CSAT) & KPI Dịch vụ | `CustomerSurvey`, `CsatImprovementCycle` | `6 Tiêu chí lõi`, `4 Luồng khảo sát` |
| **MODULE 8** | Đào tạo Giao tiếp Y tế AIDET & Quy chuẩn Visual A1 | `AidetScenario`, `AidetAssessment`, `VisualA1Quiz` | `AIDET 5 Bước`, `15 Chuẩn Visual A1` |
| **MODULE 9** | Báo cáo Quản trị Liên thông & Đánh giá Ứng dụng AI | `WeeklyExecutiveReport`, `FoodWasteLog`, `AiAdoptionEvaluation` | `Bộ 09 Checklist`, `Thang AI 100 điểm` |

---

## MODULE 1: QUẢN TRỊ TỔ CHỨC, PHÂN QUYỀN RBAC & MA TRẬN 32 MTCV

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét bảng User, Role, Department và middleware phân quyền RBAC]`

### 1.1. Chuẩn hóa Enum Chức danh (`Role`) & Phòng ban (`DepartmentCode`)
* **Quy tắc thiết kế CSDL**: Tuyệt đối **KHÔNG** gán cứng (hardcode) tên cá nhân vào mã nguồn hoặc Enum. Sử dụng mã chức danh chuẩn hóa:
  * **Cụm Điều hành Dự án**: `TQL_DU_AN` (Tổng Quản lý Dự án), `QLVH` (Quản lý Vận hành), `QLC` (Quản lý Ca).
  * **Khối Sản xuất (Bếp)**: `BEP_TRUONG`, `BEP_CHINH_SABL`, `BEP_CHINH_SUAT_THUONG`, `NV_SO_CHE` (SOP C.2.05), `NV_CHE_BIEN`, `NV_CHIA_SUAT`, `NV_DONG_KHAY_DAN_NHAN_SABL`.
  * **Khối Kinh doanh & Dịch vụ (Căng tin)**:
    * Căng tin Tầng 2: `JD_BVBM_KDD_T2_COM_01` (Nhóm Cơm), `JD_BVBM_KDD_T2_CP_01` (Nhóm Cháo-Phở), `JD_BVBM_KDD_T2_PC_01` (Nhóm Pha chế).
    * Căng tin Tầng 4: `JD_BVBM_KDD_T4_COM_01` (Nhóm Cơm), `DICH_VU_TIEN_ICH_T4`.
    * Dịch vụ khác: `JD_BVBM_KDD_TB_01` (Nhóm Tea Break), `SIEU_THI_MINI_MART`.
  * **Khối Kho & Hậu cần**: `PHU_TRACH_KHO` (`HNM_MTCV_PhuTrachKho`), `NV_KHO`, `MUA_HANG_DU_AN`, `TO_VC_GN_LUONG_SACH` (Vận chuyển & Giao nhận luồng sạch).
  * **Khối Quản lý Chất lượng (QLCL)**: `PHU_TRACH_QAQC` (`HNM_MTCV_PhuTrach_QAQC`), `NV_QAQC`, `NV_ISO`, `DINH_DUONG_VIEN`, `TO_VE_SINH_THU_HOI_LUONG_BAN` (Thu hồi dụng cụ luồng bẩn).
  * **Khối Hành chính - Tài chính - Hệ thống**: `HC_NS_TONG_HOP`, `KE_TOAN_DU_AN`, `THU_NGAN_POS`, `IT_HE_THONG`, `KY_THUAT`, `CSKH`, `DIEU_DUONG_KHOA` (Đầu mối đối soát tại bệnh viện).

### 1.2. Ma trận Phân quyền RBAC
* Ánh xạ quyền hạn (Read / Create / Approve / Override) dựa trên danh mục **32 Mô tả công việc** (`HNM_DanhMuc_PhatHanh_32MTCV_BVBM_V1.0`) và **Bảng nhiệm vụ 43 vị trí/chức danh** (`HNM_BangNhiemVu_TheoViTri_Nhom_BVBM_V1.3`).
* Mỗi bản ghi `User` bắt buộc liên kết với `mtcvCode` (Mã MTCV) và `positionCode` (Mã vị trí trong 43 chức danh).

---

## MODULE 2: QUẢN LÝ SUẤT ĂN BỆNH LÝ (SABL) & CHUỖI GIAO NHẬN 2 CHIỀU

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module SABL, bảng MedicalDiet, MealOrder, SablDelivery, DirtyTrayCollection]`

### 2.1. Khung Bữa ăn (`MealSession`) & Mã Chế độ Bệnh lý (`MedicalDiet`)
* **6 Khung bữa ăn chuẩn trong ngày**:
  * `SESSION_01`: Bữa sáng chính ($\sim 06\text{h}00$)
  * `SESSION_02`: Bữa phụ sáng ($\sim 09\text{h}00$)
  * `SESSION_03`: Bữa trưa chính ($\sim 11\text{h}00$)
  * `SESSION_04`: Bữa phụ chiều ($\sim 14\text{h}30$)
  * `SESSION_05`: Bữa tối chính ($\sim 17\text{h}00$)
  * `SESSION_06`: Bữa phụ tối / $21\text{h}$ ($\sim 21\text{h}00$, hỗ trợ gắn hậu tố khung giờ như mã `HP01A-21` trên Phiếu báo ăn GMHS `#423029`).
* **Danh mục Mã chế độ ăn tiêu chuẩn**: `BT01-06`, `BT05-06`, `DD01-06`, `DD05-06`, `DD06A-06`, `HP01A-06`, `NK01-06`, `TM01-06`, `TN02-06`, `TN05A-06`... (Hỗ trợ quy mô $\ge 659\text{ suất/ngày}$, riêng ca sáng $\ge 201\text{ suất}$).

### 2.2. Máy trạng thái (State Machine) Giao nhận SABL 5 Bước (SOP C.2.BV11 & E.01)
1. `STEP_1_DISPATCH`: Chọn xe định danh luồng sạch $\rightarrow$ Đo `dispatchTemp` ($\ge 60^\circ\text{C}$) $\rightarrow$ Khớp `dietCode` với phiếu báo ăn.
2. `STEP_2_IN_TRANSIT`: Phân tuyến vận chuyển theo khung giờ & danh bạ hotline đến đúng tầng/khoa định danh.
3. `STEP_3_DEPT_HANDOFF`: Đo `handoffTemp` tại xe ($> 50^\circ\text{C}$) $\rightarrow$ Kiểm đếm số lượng $\rightarrow$ Lưu chữ ký số/xác nhận của Điều dưỡng trực ca vào Sổ giao nhận `C_5.BV08-BM`.
4. `STEP_4_BEDSIDE_DELIVERY`: Phát suất tại giường theo hướng dẫn của Điều dưỡng $\rightarrow$ Bắt buộc tích chọn đối chiếu chéo $100\%$ 3 trường: `patientName` (Tên người bệnh) - `roomBedNumber` (Số buồng/giường) - `dietCode` (Mã chế độ ăn).
5. `STEP_5_TRAY_COLLECTION`: Thu gom khay bẩn bằng xe chuyên dụng luồng bẩn trong thời gian $\le 120\text{ phút}$ kể từ `handoffTime` $\rightarrow$ Ghi Sổ Nhật ký thu khay `C_5.BV09-BM`.

### 2.3. LẰN RANH ĐỎ & LOGIC CHẶN KỸ THUẬT (STRICT VALIDATION RULES)
* **Rule 2.1 (Nhiệt độ xuất bếp)**:
  * `IF dispatchTemp < 60` ($^\circ\text{C}$) $\rightarrow$ **BLOCK** không cho xe xuất phát (`ACTION: BLOCK_DISPATCH`).
* **Rule 2.2 (Nhiệt độ bàn giao & SLA 2 giờ)**:
  * `IF handoffTemp <= 50` ($^\circ\text{C}$) `OR (handoffTime - cookingEndTime) > 120` (phút) $\rightarrow$ **BLOCK** bàn giao tại khoa; tự động chuyển trạng thái lô hàng sang `RECALLED` (Thu hồi toàn bộ); tự động khởi tạo Biên bản sự không phù hợp NCR (Mã `C.5.01-BM`) và bắn cảnh báo khẩn cấp cho `BEP_TRUONG` nấu bù.
* **Rule 2.3 (Bệnh nhân vắng mặt tại giường)**:
  * `IF isPatientPresent == false AND waitingMinutes > 15` (phút) $\rightarrow$ Chuyển trạng thái suất ăn sang `HANDOVER_TO_NURSE` (Bàn giao lại cho Điều dưỡng/Hộ lý tại khoa bảo quản) và bắt buộc ghi chú vào Sổ `C_5.BV08-BM`.
* **Rule 2.4 (SLA Thu hồi khay bẩn)**:
  * `IF (trayCollectionTime - handoffTime) > 120` (phút) $\rightarrow$ Phát cảnh báo vi phạm SLA tồn đọng khay bẩn tại khoa trên Dashboard & Sổ `C_5.BV09-BM`.
* **Rule 2.5 (Phân tách tuyệt đối luồng xe Sạch / Bẩn)**:
  * Xe giao suất sạch (`XE_03`, `XE_04`, `XE_05`, `XE_06` - Thùng TÍM / nhãn SABL, `vehicleType = CLEAN_SABL`) **CẤM** gán vào tác vụ thu hồi khay bẩn (`vehicleType = DIRTY_TRAY`). Nếu chọn sai loại xe $\rightarrow$ Throw Validation Error.
* **Rule 2.6 (Xác nhận 2 chiều)**:
  * Trường `nurseSignature` trên biểu mẫu `C_5.BV08-BM` là `REQUIRED`. Không cho phép hoàn tất bước bàn giao (`STEP_3_DEPT_HANDOFF`) nếu thiếu chữ ký Điều dưỡng trực ca.

---

## MODULE 3: QUẢN LÝ CHẾ BIẾN, CÔNG THỨC PO NGUYÊN LIỆU & SOP RÃ ĐÔNG / SƠ CHẾ

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Procurement/Kitchen, bảng Ingredient, PurchaseOrder, ThawingLog, PrepLog, FoodInspectionLog]`

### 3.1. Thuật toán Tính PO Nguyên liệu & Rào cản Phát hành (Master 02)
* **Công thức tính toán**:
  $$\text{cleanTotal} = \text{cleanNormPerServing} \times \text{estimatedServings}$$
  $$\text{rawQuantity} = \frac{\text{cleanTotal}}{\text{recoveryRate}}$$
  $$\text{bufferedQuantity} = \text{rawQuantity} \times (1 + \text{approvedBufferRate})$$
  $$\text{finalPoQuantity} = \left\lceil \frac{\text{bufferedQuantity}}{\text{packageSize}} \right\rceil \times \text{packageSize}$$
* **QUY TẮC RÀO CẢN (PO GUARDRAIL)**:
  * `IF (!cleanNormPerServing || !estimatedServings || !recoveryRate || recoveryRate <= 0)` $\rightarrow$ Hệ thống **CHẶN** không cho phép chuyển trạng thái PO sang `ISSUED` (Phát hành chính thức), chỉ trả về cảnh báo `MISSING_CORE_PO_DATA`.

### 3.2. SOP C.2.04 — Kiểm soát Rã đông Thực phẩm (`ThawingLog`)
* **3 Phương pháp rã đông (`ThawMethod` Enum)**:
  1. `REFRIGERATOR_0_5C` (Tủ mát - Ưu tiên 1): Nhiệt độ $0^\circ\text{C} \le T \le 5^\circ\text{C}$, thời gian $12\text{h} \le t \le 24\text{h}$, checklist `isBottomShelf = true`, `isSealedContainer = true`.
  2. `RUNNING_WATER_UNDER_21C` (Vòi nước chảy - Khi cần gấp): Nhiệt độ nước $< 21^\circ\text{C}$, thời gian $\le 120\text{ phút}$ ($2\text{ giờ}$), `isSealedBag = true`, `cookImmediatelyAfter = true`.
  3. `MICROWAVE_IMMEDIATE_COOK` (Lò vi sóng - Hạn chế): Nấu chín ngay lập tức (`cookImmediatelyAfter = true`), cấm áp dụng cho lô khối lượng lớn (`isBulkBatch = false`).
* **5 LỆNH CẤM TUYỆT ĐỐI C.2.04 (Validation Flags)**:
  * Hệ thống phải kiểm tra 5 cờ boolean:
    1. `isRoomTempThawed == false` (Cấm rã đông ở nhiệt độ phòng).
    2. `isUnsealedWaterSubmerged == false` (Cấm ngâm trực tiếp trong nước không bọc kín).
    3. `isMixedWithCookedFood == false` (Cấm để lẫn thực phẩm rã đông với thực phẩm chín).
    4. `isRefrozen == false` (Cấm cấp đông lại thực phẩm đã rã đông).
    5. `isLeftWaitingIndefinitely == false` (Cấm rã đông xong để chờ vô thời hạn).
  * Nếu bất kỳ cờ nào vi phạm $\rightarrow$ Chặn lưu hoàn tất, bật cảnh báo vi phạm SOP C.2.04.
* **Định dạng xuất chuỗi tự động vào Mẫu số 2 Sổ `C.5.05-BM`** (Cột *Biện pháp xử lý / Ghi chú*):
  * Cú pháp bắt buộc: `"Rã đông [Phương pháp]: [Giờ bắt đầu] - [Giờ kết thúc]"` (Ví dụ: `"Rã đông Tủ mát: 18:00 - 06:00"`).

### 3.3. SOP C.2.05 — Sơ chế Thực phẩm & 6 Mã màu Dụng cụ (`PrepLog`)
* **Enum `ToolColorCode` & Quy tắc kiểm tra**:
  * `XANH_LA`: Rau, củ, quả (Bắt buộc hoàn thành checklist rửa 3 bước: `step1RoughWash`, `step2DisinfectSoak`, `step3CleanRinse`).
  * `VANG`: Thịt gia súc, gia cầm sống (`isRunningWaterWash = true`, cấm ngâm chậu nước đọng `isStagnantWaterSoak = false`).
  * `XANH_BIEN`: Cá, hải sản sống (`isSeparateSeafoodZone = true`, để ráo nước).
  * `DO`: Hoa quả tráng miệng đã gọt/cắt (Chỉ cho phép ghi nhận tại khu vực `ZONE_CHIA_SUAT`).
  * `TRANG` hoặc `GHI`: Thực phẩm đã qua chế biến nhiệt (Chỉ cho phép tại `ZONE_NAU` & `ZONE_CHIA_SUAT`; **CẤM** sử dụng tại `ZONE_SO_CHE`).
* **Ngưỡng thời gian SLA C.2.05**:
  * Thời gian tồn đọng thực phẩm đã sơ chế trước khi chuyển sang khu nấu: $\le 30\text{ phút}$ (`prepToCookMinutes <= 30`).
  * Hoa quả đã cắt để ở nhiệt độ phòng: $\le 30\text{ phút}$; bảo quản tủ mát ở $0^\circ\text{C} - 5^\circ\text{C}$.
  * Bắt buộc tích xác nhận `isHandwashed6Steps = true` và `isGlovesChangedOnGroupSwitch = true` mỗi khi đổi nhóm thực phẩm.

### 3.4. Bếp 1 Chiều, Kiểm thực 3 Bước & Lưu mẫu (`C.5.05-BM`)
* **Bước 1 (Tiếp nhận)**: Kiểm tra cảm quan, nhiệt độ hàng lạnh, hồ sơ pháp lý & hạn sử dụng.
* **Bước 2 (Chế biến)**: Kiểm tra nhiệt độ tâm món ăn chín:
  * Nhóm Thịt / Cá: `coreTemp >= 75` ($^\circ\text{C}$).
  * Nhóm Canh / Súp: `coreTemp == 100` ($^\circ\text{C}$).
* **Bước 3 (Trước phục vụ)**: Nhiệt độ giữ nóng trước khi chia suất: `holdingTemp >= 60` ($^\circ\text{C}$).
* **Quy trình Lưu mẫu thực phẩm**:
  * Mẫu đặc: `sampleWeightGrams >= 100` ($\text{g}$).
  * Mẫu lỏng: `sampleVolumeMl >= 150` ($\text{ml}$).
  * Bảo quản niêm phong tại tủ mát chuyên dụng nhiệt độ $2^\circ\text{C} \le T \le 8^\circ\text{C}$, thời gian lưu đủ $\ge 24\text{ giờ}$ trước khi cho phép hủy mẫu.

---

## MODULE 4: KIỂM SOÁT CHI PHÍ, FOOD COST, QUẢN LÝ KHO & NHÀ CUNG CẤP (NCC)

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Finance/Warehouse/Supplier, bảng FoodCostReport, StorageTempLog, Supplier, NonConformanceReport]`

### 4.1. Ngưỡng Cảnh báo Chi phí Thực phẩm (`FoodCost %`) & Phân nhóm Điểm Bếp
* **Công thức**: $\text{foodCostPercent} = \left(\frac{\text{actualFoodCost}}{\text{totalRevenue}}\right) \times 100\%$
  * $\text{foodCostPercent} \le 67\%$: Trạng thái `SAFE` (Đạt yêu cầu - An toàn).
  * $68\% \le \text{foodCostPercent} \le 72\%$: Trạng thái `WARNING` (Mức cảnh báo).
  * $\text{foodCostPercent} \ge 73\%$: Trạng thái `CRITICAL_VIOLATION` (Không đạt $\rightarrow$ Bắt buộc hệ thống tự động tạo yêu cầu lập báo cáo rà soát & RCA/CAPA trình CEO).
* **Phân loại Điểm Bếp (`KitchenPerformanceTier`)**:
  * `GROUP_A` (Lãi ổn định, đúng định mức): Giữ, bảo vệ, tiếp tục tối ưu.
  * `GROUP_B` (Lãi thấp, còn tiềm năng): Siết chi phí, cải tiến vận hành.
  * `GROUP_C` (Lỗ nhẹ, sai định mức): Yêu cầu gắn kế hoạch cải thiện có thời hạn (`improvementDeadline`).
  * `GROUP_D` (Lỗ kéo dài, không kiểm soát): Chuyển trạng thái cảnh báo đàm phán lại giá hoặc dừng vận hành.

### 4.2. SOP Quản lý Kho & Bảo quản (`GiaoAn_SOP_LuuKho_HNM`)
* **Kho khô (`DRY_STORAGE`)**:
  * Checklist điều kiện: `shelfFloorClearanceCm >= 15` ($\text{cm}$), `wallClearanceCm >= 20` ($\text{cm}$), `roomTemp < 25` ($^\circ\text{C}$), áp dụng xuất nhập theo `FIFO_FEFO`.
* **Tủ mát (`CHILLER`, Biểu mẫu `C.5.04-BM`)**:
  * Ngưỡng nhiệt độ chuẩn: $0^\circ\text{C} \le T \le 5^\circ\text{C}$ (hoặc $2^\circ\text{C} \le T \le 8^\circ\text{C}$ tùy cấu hình tủ).
  * Quy tắc xếp ngăn (`ShelfLayer` Validation): `TOP_SHELF` (Thức ăn chín) $\rightarrow$ `MIDDLE_SHELF` (Rau củ quả) $\rightarrow$ `BOTTOM_SHELF` (Thực phẩm tươi sống). Chặn nếu xếp thực phẩm sống lên ngăn trên.
* **Tủ đông (`FREEZER`, Biểu mẫu `C.5.02-BM`)**:
  * Ngưỡng nhiệt độ chuẩn: $T \le -18^\circ\text{C}$.
  * Bắt buộc kiểm tra nhãn dán đủ 3 trường: `itemName` (Tên thực phẩm) - `frozenDate` (Ngày cấp đông) - `expiryDate` (Hạn sử dụng).
* **Tần suất ghi nhật ký & SLA Sự cố kho**:
  * Bắt buộc nhập nhiệt độ $02\text{ lần/ngày}$ (`SHIFT_MORNING`, `SHIFT_AFTERNOON`) vào Sổ `C.5.04-BM` & `C.5.02-BM`.
  * Phát hiện thực phẩm biến chất tại kho: Phải báo cáo và lập biên bản NCR (`C.5.01-BM`) trong vòng $\le 30\text{ phút}$ (`reportDelayMinutes <= 30`).

### 4.3. Chấm điểm & Phân hạng Nhà cung cấp (Thang $100\text{ điểm}$)
* **Công thức chấm điểm**:
  $$\text{totalScore} = \text{qualityScore}_{\le 40} + \text{deliveryScore}_{\le 30} + \text{cooperationScore}_{\le 20} + \text{violationScore}_{\le 10}$$
  * Trong đó `violationScore` (tối đa $10\text{ điểm}$) tự động trừ dần dựa trên số lượng biên bản NCR (`C.5.01-BM`) bị lập trong kỳ.
* **Tự động Phân hạng (`SupplierRating`)**:
  * $\text{totalScore} \ge 85$: `HANG_A` (Ưu tiên hợp tác dài hạn).
  * $70 \le \text{totalScore} \le 84$: `HANG_B` (Duy trì).
  * $50 \le \text{totalScore} \le 69$: `HANG_C` (Cảnh báo giảm tỷ trọng đặt hàng).
  * $\text{totalScore} < 50$: `HANG_D` (Tự động khóa quyền tạo PO mới - Loại khỏi hệ thống).

---

## MODULE 5: VỆ SINH ATTP, QUY TRÌNH KHẨN CẤP & SÁT HẠCH SOP

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Quality/Training, bảng FoodSafetyIncident, SopAssessment]`

### 5.1. Quy trình Xử lý Khẩn cấp & Sự cố ATTP (`FoodSafetyIncident`)
* **SLA Báo cáo ban đầu**: Sự cố thực phẩm biến chất / bao bì rách phải được tạo cảnh báo gửi `BEP_TRUONG` và `NV_ISO` trong vòng $\le 15\text{ phút}$ kể từ lúc phát hiện.
* **Quy tắc Tái diễn (Recurrence Trigger)**:
  * Truy vấn lịch sử trong tháng: `IF count(incidentType, currentMonth) >= 2` $\rightarrow$ Hệ thống tự động bắt buộc Phòng ISO đính kèm báo cáo phân tích nguyên nhân gốc rễ (`RCA`) trình CEO.
* **SLA Cập nhật Sự cố Khẩn cấp**: Khi sự cố ở trạng thái `EMERGENCY_ACTIVE`, hệ thống yêu cầu cập nhật log diễn biến mỗi $15\text{ phút/lần}$ lên Dashboard Ban Lãnh đạo.
* **Chính sách Lưu trữ (Data Retention)**: Toàn bộ bản ghi sơ chế, rã đông, kiểm thực và sự cố ATTP phải được lưu trữ tối thiểu $\ge 12\text{ tháng}$ (cấm xóa vật lý - chỉ dùng soft-delete hoặc archive).

### 5.2. Quy chuẩn Sát hạch Thao tác SOP (`C.2.04` & `C.2.05`)
* **Điều kiện 1 — Kiểm tra Kiến thức (`theoryScore`)**: Bộ đề $15 - 20\text{ câu}$ trắc nghiệm/tình huống. Đạt khi tỷ lệ đúng $\ge 80\%$ ($\ge 12/15$ hoặc $\ge 16/20\text{ câu}$).
* **Điều kiện 2 — Sát hạch Thao tác Thực tế (`practicalChecklist`)**: Gồm 6 tiêu chí từ `TC1` đến `TC6`. Đạt khi hoàn thành đủ $6/6\text{ tiêu chí}$ ($100\%$).
* **QUY TẮC LOẠI TRỰC TIẾP (KNOCKOUT RULE)**:
  * `IF violatedAnyOf5Prohibitions == true` $\rightarrow$ Đánh trượt toàn bài ngay lập tức (`overallResult = FAILED`), bất kể điểm lý thuyết hay các tiêu chí khác.
* **Cấp quyền Vận hành (`isCertifiedOperator`)**:
  * Chỉ chuyển `isCertifiedOperator = true` khi nhân sự đạt **CẢ HAI** điều kiện (Kiến thức + Thao tác) và có xác nhận phê duyệt (`approvedByIsoUserId != null`).

---

## MODULE 6: TIẾN ĐỘ CA CĂNG TIN T2 & T4, PHỤC VỤ KHÁCH & ĐỐI SOÁT POS

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Canteen/POS, bảng CanteenShiftSchedule, PosShiftReconciliation]`

### 6.1. Cấu hình Định mức & 13 Mốc Tiến độ Ca Trưa Căng tin
* **Thông số định mức ca trưa**: Tổng công suất $1.400\text{ suất/ca}$ (Căng tin Tầng 2: $1.100\text{ suất}$, Căng tin Tầng 4: $300\text{ suất}$), đơn giá tiêu chuẩn $40.000\text{đ/suất}$.
* **Bảng 13 Mốc Thời gian (`CanteenMilestone`) & 7 Mốc Chặn Bắt buộc (`isMandatoryGate = true`)**:
  1. `05:30 - 06:00` **[MỐC BẮT BUỘC `06:00`]**: Hoàn thành tiếp nhận nguyên liệu theo PO, kiểm cảm quan, nhiệt độ, hồ sơ.
  2. `06:00 - 06:15`: Điểm danh bảo hộ (mũ, khẩu trang, tạp dề, găng tay), họp giao ca phổ biến menu/số suất.
  3. `06:20 - 07:00`: Sơ chế, rửa thịt, gia cầm, tôm.
  4. `06:30 - 07:00`: Sơ chế, rửa, phân loại rau củ quả.
  5. `07:00 - 07:40`: Cắt thái, định hình, chia định lượng các món.
  6. `08:00` **[MỐC BẮT BUỘC `08:00`]**: Bắt đầu chế biến nhóm món nấu dài (Thịt kho cùi dừa, Bò sốt vang, Canh bí đỏ thịt bằm).
  7. `08:20 - 10:00`: Nấu cơm $1.400\text{ suất}$ (có tỷ lệ dự phòng).
  8. `08:40 - 09:40`: Chế biến các món kho, rang, sốt, xào, luộc còn lại.
  9. `09:45` **[MỐC BẮT BUỘC `09:45`]**: Hoàn thiện toàn bộ món chín. Kiểm cảm quan, độ chín, định lượng, nhiệt độ.
  10. `09:50 - 10:00`: Thực hiện lưu mẫu thực phẩm cho cả T2 & T4.
  11. `10:20` **[MỐC BẮT BUỘC `10:20`]**: Bàn giao món, dán nhãn phân biệt T2/T4 cho Tổ vận chuyển, ký phiếu bàn giao.
  12. `10:30` **[MỐC BẮT BUỘC `10:30`]**: Hai xe vận chuyển rời bếp hầm đi Tầng 2 & Tầng 4.
  13. `10:50` **[MỐC BẮT BUỘC `10:50`]**: Hoàn tất bày quầy tại T2 & T4, bật thiết bị giữ nóng, đủ nhãn món & dụng cụ.
  14. `11:00` **[MỐC BẮT BUỘC `11:00`]**: Bắt đầu mở bán/phục vụ khách tại T2 & T4 (Khung giờ phục vụ `11:00 - 13:00`).
  15. `13:00 - 13:40`: Kết thúc line, chốt số suất thực tế, kiểm món thừa/thiếu, tồn kho ca, chốt POS, vệ sinh.
* **Logic giám sát SLA Ca**: Nếu thời gian hoàn thành thực tế (`actualCompletedAt`) vượt quá giờ quy định tại bất kỳ **MỐC BẮT BUỘC** nào $\rightarrow$ Đánh dấu `isLate = true` và đẩy cảnh báo đỏ lên màn hình Quản lý Ca (`QLC`) và Quản lý Vận hành (`QLVH`).

### 6.2. Đối soát Doanh thu POS & Đồng bộ MISA AMIS (`PosShiftReconciliation`)
* Quản lý tiền lẻ đầu ca (`openingFloatCash`), doanh thu ghi nhận trên máy POS (`posSystemRevenue`), tiền mặt thực đếm cuối ca (`actualCountedCash`) và chuyển khoản (`bankTransferAmount`).
* Công thức độ lệch đối soát:
  $$\text{varianceAmount} = (\text{actualCountedCash} - \text{openingFloatCash} + \text{bankTransferAmount}) - \text{posSystemRevenue}$$
* Phân quyền hủy hóa đơn (`VOID_INVOICE`): Nhân viên `THU_NGAN_POS` không được tự ý hủy hóa đơn đã in nếu không có mã phê duyệt hoặc xác nhận của `QLC` / `KE_TOAN_DU_AN`.

---

## MODULE 7: ĐO LƯỜNG SỰ HÀI LÒNG KHÁCH HÀNG (CSAT) & KPI DỊCH VỤ

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module CustomerSatisfaction, bảng CustomerSurvey, CsatImprovementAction]`

### 7.1. Ma trận 6 Tiêu chí Đánh giá Lõi & Thang 4 Mức
* **6 Trường đánh giá bắt buộc**:
  1. `foodQualityScore` (Chất lượng món ăn)
  2. `onTimeServiceScore` (Phục vụ đúng thời gian)
  3. `portionSizeScore` (Định lượng món ăn)
  4. `diningAreaAndToolsScore` (Khu vực & dụng cụ phục vụ)
  5. `priceReasonablenessScore` (Giá bán phù hợp)
  6. `staffAttitudeScore` (Nhân viên phục vụ)
* **Thang điểm chuẩn (`SatisfactionLevel` Enum - 4 Mức)**:
  * `LEVEL_1_DISSATISFIED` ($1\text{ điểm}$ - Chưa hài lòng)
  * `LEVEL_2_NORMAL` ($2\text{ điểm}$ - Bình thường)
  * `LEVEL_3_SATISFIED` ($3\text{ điểm}$ - Hài lòng)
  * `LEVEL_4_VERY_SATISFIED` ($4\text{ điểm}$ - Rất hài lòng)

### 7.2. Phân luồng 4 Kênh Khảo sát & Chu trình Cải tiến 5 Bước
* **Enum `SurveyChannel`**:
  1. `CHANNEL_SABL` (Suất ăn bệnh lý - chuẩn hóa theo mẫu khảo sát định kỳ).
  2. `CHANNEL_CANTEEN_T2` (Căng tin Tầng 2 - đối tượng Bệnh nhân / Người nhà).
  3. `CHANNEL_CANTEEN_T4` (Căng tin Tầng 4 - đối tượng Cán bộ y tế / Bác sĩ).
  4. `CHANNEL_MINI_MART` (Cửa hàng Tiện ích / Mini Mart).
* **Workflow Cải tiến chất lượng (`CsatLifecycleState`)**:
  * Khi có khảo sát đạt mức `LEVEL_1_DISSATISFIED`, hệ thống tự động tạo ticket đi qua đủ 5 trạng thái: `1_LISTEN` (Lắng nghe) $\rightarrow$ `2_RECORD` (Ghi nhận) $\rightarrow$ `3_ANALYZE` (Phân tích) $\rightarrow$ `4_IMPROVE` (Cải tiến) $\rightarrow$ `5_REMEASURE` (Đo lại).

---

## MODULE 8: ĐÀO TẠO GIAO TIẾP Y TẾ AIDET & QUY CHUẨN VISUAL A1

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Training/Compliance, bảng AidetEvaluation, VisualA1Compliance]`

### 8.1. Checklist Giao tiếp Y tế AIDET 5 Bước
* Áp dụng cho Tổ Giao nhận SABL và nhân viên tiếp xúc khách hàng/bệnh nhân (tích hợp ngân hàng $30\text{ tình huống}$ giao tiếp SABL):
  * `stepA_Acknowledge`: Chào hỏi lễ phép, tươi cười.
  * `stepI_Introduce`: Xác định bản thân, giới thiệu nhân viên HNM.
  * `stepD_Duration`: Thông báo rõ thời gian phục vụ / thời gian chờ.
  * `stepE_Explanation`: Giải thích rõ mã chế độ ăn / món ăn / quy trình.
  * `stepT_ThankYou`: Cảm ơn chân thành.

### 8.2. Quản lý Bộ 15 Quy chuẩn Nội quy Visual A1 & Sát hạch Bảo hộ
* Quản lý danh mục tài liệu/poster trực quan A1: Quy chuẩn Tạp dề, Khẩu trang, Găng tay KCS, Khăn lau phân màu, 5S Văn phòng, Nội quy Căng tin, Quy định ra vào khuôn viên `E04` (`A1_3`)...
* **Thuật toán chấm điểm bài kiểm tra nhận thức bảo hộ ($10\text{ câu}$ tình huống)**:
  * `correctAnswers >= 8` ($\ge 8/10\text{ câu}$): `PASSED` (Đạt).
  * `5 <= correctAnswers <= 7` ($5 - 7\text{ câu}$): `REMINDER_NEEDED` (Cần nhắc lại).
  * `correctAnswers < 5` ($< 5\text{ câu}$): `FAILED_RETRAIN` (Chưa đạt $\rightarrow$ Bắt buộc đào tạo lại).

---

## MODULE 9: BÁO CÁO QUẢN TRỊ LIÊN THÔNG & DASHBOARD ĐÁNH GIÁ AI

* **Trạng thái kiểm tra tự động**: `[AUTO-AUDIT: Quét module Reports/Analytics, bảng WeeklyReport, FoodWasteRecord, AiAdoptionScore]`

### 9.1. Bộ Báo cáo Ngày / Tuần Liên thông (Bộ 09 Checklist)
1. **Báo cáo OT & Biến động Nhân sự**: Tổng hợp `totalOtHoursWeek`, tính tỷ lệ tăng/giảm so với tuần trước ($\Delta\% = \frac{\text{OT}_{\text{tuần này}} - \text{OT}_{\text{tuần trước}}}{\text{OT}_{\text{tuần trước}}} \times 100\%$) và trường bắt buộc `otRootCause` (Nguyên nhân phát sinh).
2. **Báo cáo Hao hụt & Tiết kiệm Thực phẩm**: Ghi nhận khối lượng thức ăn dư thừa cân thực tế sau ca (`leftoverWeightKg`), tính độ lệch định lượng (`portionVariance`).
3. **Báo cáo Nhà cung cấp**: Tự động tổng hợp danh sách NCC vi phạm trong tuần/tháng kèm tổng số biên bản NCR (`C.5.01-BM`) bị lập.
4. **Báo cáo ATTP & Vận hành**: Thống kê các lỗi tồn tại lặp lại và danh sách đề xuất xin ý kiến chỉ đạo/hỗ trợ từ Ban Giám đốc.

### 9.2. Khung Đánh giá Ứng dụng AI 30 Ngày (Thang điểm $100$)
* Bảng `AiAdoptionEvaluation` chấm điểm nhân sự/bộ phận theo 7 trọng số cố định:
  $$\text{totalAiScore}_{100} = \text{planCompliance}_{\le 15} + \text{aiTaskCount}_{\le 15} + \text{outputQuality}_{\le 20} + \text{workEfficiency}_{\le 15} + \text{dataRiskControl}_{\le 15} + \text{proactiveImprovement}_{\le 10} + \text{sustainability}_{\le 10}$$

---

## 10. QUY CHUẨN ĐỒNG BỘ CSDL (`prisma/schema.prisma`) & NGUỒN SỰ THẬT DUY NHẤT

> **CHỈ THỊ KỸ THUẬT QUAN TRỌNG CHO COPILOT KHI THAO TÁC VỚI DATABASE & VALIDATION:**
> Để tránh xung đột giữa tài liệu và mã nguồn thực tế (Single Source of Truth), tệp `PROJECT_ROADMAP.md` này **không đóng băng cứng đoạn mã Prisma Schema**, mà quy định **Danh mục Thực thể Bắt buộc**. Khi làm việc, Copilot phải:
> 1. Mở trực tiếp tệp `prisma/schema.prisma` trong workspace để kiểm tra các bảng đã tồn tại.
> 2. Đối chiếu với danh sách 9 nhóm bảng dưới đây. Nếu bảng hoặc trường dữ liệu nào chưa có trong `prisma/schema.prisma`, hãy **viết bổ sung (append/alter)** mà không làm hỏng khóa ngoại hay dữ liệu của các bảng đã code.
> 3. Toàn bộ các hàm kiểm tra Lằn ranh đỏ (Nhiệt độ SABL $\ge 60^\circ\text{C}$ / $> 50^\circ\text{C}$, SLA $120\text{ phút}$, Chờ bệnh nhân $15\text{ phút}$, Rào cản PO, 5 Lệnh cấm rã đông, 6 Mã màu sơ chế, Food Cost $\ge 73\%$, Chấm điểm NCC $100\text{ điểm}$, Sát hạch SOP loại trực tiếp) phải được đóng gói tập trung tại tầng `Service` hoặc `src/utils/validators/` kèm Unit Test minh bạch.