# M4_CLOSED — Đóng gói Module 4 (An toàn thực phẩm & Truy xuất nguồn gốc)

| Trường | Giá trị |
|---|---|
| Phiên bản Production | PROD-2026.11.15 |
| Ngày đóng | 15/11/2026 |
| Người lập | TQL Trần Thị Loan — Project Director |
| Phê duyệt | Chủ tịch (ủy quyền phê duyệt M4) |
| Trạng thái | CLOSED — có 02 điều kiện hậu kỳ (D3/D4) |

## 1. Căn cứ pháp lý & tiêu chuẩn
- Handbook B.9.1 V1.7 — Tiêu chuẩn vận hành an toàn thực phẩm và truy xuất nguồn gốc
- Hợp đồng 02/HĐDV/2025/BVBM-HNM

## 2. Bằng chứng Build Production
- Lệnh: `npm run build`
- Kết quả: `✓ built in 11.58s` — 3034 modules transformed
- Artifact: `dist_PROD-2026.11.15.zip`
- Dung lượng: `[DÁN Length TỪ Get-Item, đơn vị byte]`
- SHA256: `[DÁN Hash TỪ Get-FileHash]`

## 3. Danh mục 10 chunk Module 4 trong dist/assets/
| # | Chunk | Kích thước |
|---|---|---|
| 1 | FoodPreparationLog-8ntwWhve.js | 10.02 kB |
| 2 | SopAssessmentPreview-DrQ0gUyx.js | 5.14 kB |
| 3 | StorageMonitor-BLrVd5Ka.js | 9.85 kB |
| 4 | SupplierRating-BjkrSPcf.js | 5.76 kB |
| 5 | TraceabilityManager-D1PRcAc4.js | 8.12 kB |
| 6 | TraceabilityDashboard-BJiJQJN_.js | 10.28 kB |
| 7 | CCPMonitor-DhqKmsAl.js | 15.10 kB |
| 8 | FoodSafetyIncidents-tahZMXhu.js | 5.91 kB |
| 9 | HaccpSampleManager-ekgfjaNp.js | 9.56 kB |
| 10 | ExpiryWarningManager-B1um6r9L.js | 9.58 kB |

## 4. Bằng chứng UAT & dữ liệu
- Playwright E2E: 10/10 PASS — 40.4 giây
- Backup CSDL trước Go-live: `HNM_Backup_PreGoLive_20261115.json` — 4516.33 KB
- `isMockDataEnabled = false` tại `src/lib/supabase.js` — không Fake Data runtime

## 5. Điều kiện hậu kỳ BẮT BUỘC — Hạn 22/11/2026 17:00

### D3 — Xóa dư lượng Mock
- [ ] Xóa 4 file stub rỗng:
  - `src/features/qa/foodSafetyIncidentMockStore.mjs` (0 B)
  - `src/features/qa/foodSafetyMockStore.mjs` (0 B)
  - `src/features/qa/sopAssessmentMockStore.mjs` (0 B)
  - `src/features/supplier-management/supplierMockStore.mjs` (0 B)
- [ ] Xóa 6 file Mock còn nội dung:
  - `src/features/reports/managementMock.mjs` (1310 B)
  - `src/features/finance/foodCostMockStore.mjs` (2203 B)
  - `src/features/inventory/storageIncidentMockStore.mjs` (2044 B)
  - `src/features/pos/canteenMockStore.mjs` (2976 B)
  - `src/features/qa/aidetVisualMockStore.mjs` (2543 B)
  - `src/features/inventory/storageMockChecks.js` (31 B)

### D4 — Gỡ cờ isMockDataEnabled
- [ ] `src/features/reports/ManagementReports.jsx` — 6 dòng (8, 56, 76, 96, 213, 441)
- [ ] `src/features/staff/ImportStaffExcel.jsx` — 4 dòng (3, 141, 193, 248)
- [ ] `src/features/staff/SyncExternalData.jsx` — 4 dòng (3, 147, 210, 271)
- [ ] `src/lib/supabase.js` — gỡ export `isMockDataEnabled`
- [ ] `.env` — gỡ khóa `VITE_ENABLE_MOCK_DATA`

### Bằng chứng hoàn tất D3/D4
- [ ] Output lệnh quét trắng Mock — không còn dòng nào
- [ ] `npm run build` PASS sau khi xóa
- [ ] Git tag `v-prod-2026.11.15-clean` (nếu dùng Git)

## 6. Lệnh xác nhận trắng Mock (dùng khi hoàn tất D3/D4)
```powershell
Get-ChildItem .\src -Recurse -Include *.js,*.jsx,*.mjs |
  Select-String -Pattern "MockStore|isMockDataEnabled|listReportsMock|getMockLogs|saveMockLog|mockAssessmentStaff|getMockSummary|mockSuppliers" |
  ForEach-Object { $_.Path + ':' + $_.LineNumber + '  ' + $_.Line.Trim() }