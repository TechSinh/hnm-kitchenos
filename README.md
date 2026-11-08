# React + TypeScript + Vite

## Kiểm tra kỹ thuật và migration

- Sử dụng Node.js 20 trở lên để đáp ứng yêu cầu của React Router 7; ứng dụng dùng SheetJS 0.20.3 từ nguồn phát hành chính thức.
- `npm run lint` kiểm tra mã ứng dụng JavaScript/JSX và TypeScript/TSX; kết quả hiện còn lỗi và cảnh báo cần xử lý.
- `node --test` chạy các kiểm thử Node được phát hiện trong workspace.
- `npm run build` dựng ứng dụng Vite, không thay thế kiểm tra kiểu TypeScript. `npm run typecheck` hiện còn báo lỗi và cần được xử lý riêng.
- `npm run check:migrations` kiểm tra tên/phiên bản migration, chạy các bài kiểm thử PGlite và thử chuỗi migration trên cơ sở dữ liệu giả lập. Trước migration 15, lệnh nạp `supabase/tests/local-migration-fixture.sql`; trước migration 34, lệnh nạp `supabase/tests/local-inventory-lock-fixture.sql` để mô phỏng thu hồi quyền các đường ghi kho cũ. Hai fixture **chỉ dùng cho Local Test**, không phải baseline và không được áp dụng lên Supabase. Lệnh không kết nối hoặc sửa Supabase; trả mã lỗi nếu bất kỳ bước nào thất bại. PGlite giả lập vai trò Supabase, `auth.users` và `auth.uid()` và không cài extension `pgcrypto`.
- BOM, FEFO và nhập kho dùng `ingredients.ingredient_id` kiểu `text` theo schema core; khóa phiếu xuất tham chiếu `stock_exports.id`. Chuỗi có thể chạy với fixture giả lập, nhưng trên staging migration 34 vẫn chặn khi đường ghi kho cũ chưa được khóa. Các màn hình nhập PO, xuất kho và WIP còn gọi API cũ; cần liên thông thay thế an toàn trước khi thu hồi quyền thực tế.
- Các migration lịch sử đã được chỉnh cho cơ sở dữ liệu tạo mới. Việc sửa tệp lịch sử không tự cập nhật database đã áp dụng; cần đối chiếu lịch sử và thiết kế migration nâng cấp riêng trên staging trước khi triển khai.
- Fixture không xác minh schema tiền nhiệm, dữ liệu, constraint, quyền/RLS, concurrency hoặc tương thích Supabase production; các bài thử độc lập và áp dụng migration thành công không chứng minh mọi hàm hoạt động.
- Migration `20261109031000_pos_device_registry.sql` tạo danh mục thiết bị; `20261109032000_pos_device_enforcement.sql` bổ sung liên kết trình duyệt do ADMIN thực hiện, bắt buộc thiết bị T2/T4 cho RPC bán mới và thu hồi quyền gọi RPC cũ. Cần triển khai đồng bộ frontend/migration, đăng ký từng trình duyệt và đối soát hàng đợi cũ trước khi áp dụng: giao dịch chờ chưa có thiết bị bị giữ lại, không tự gửi. Thông tin liên kết nằm trong localStorage của trình duyệt, không phải phần cứng được xác thực; xóa dữ liệu trình duyệt có thể mất liên kết. Chưa có xác nhận đồng bộ toàn bộ thiết bị hoặc chốt sổ an toàn.
- Migration `20261109033000_sabl_finite_temperature.sql` chặn nhiệt độ NaN/vô cực ở các bản ghi SABL mới hoặc cập nhật; ràng buộc `NOT VALID` không xác nhận dữ liệu lịch sử, cần rà soát trước khi xác thực trên staging.
- Migration `20261109034000_safety_record_archiving.sql` cho ADMIN/QA lưu trữ mềm sự cố ATTP đã kết thúc và kết quả sát hạch; hồ sơ vẫn hiển thị và được tính vào thống kê tái diễn. Trigger chặn xóa vật lý hai bảng này; migration chưa được áp dụng trên Supabase.
- Migration `20261109035000_training_catalog_management.sql` cho ADMIN/QA sửa hoặc lưu trữ mềm tình huống/poster AIDET/Visual A1 bằng kiểm tra phiên bản và khóa chống trùng; không xóa lịch sử. Chưa có ngân hàng đề thi Visual A1 trực tuyến; chức năng nhập điểm hiện có vẫn là chấm thủ công.
- `supabase/tests/local-wip-fixture.sql` chỉ chạy trong PGlite: mô phỏng chuyển WIP trên bảng tồn giả lập riêng và từ chối chốt ca, không ghi vào tồn kho hoặc POS. Rào chắn migration 34 thu hồi quyền gọi RPC WIP giả lập. Fixture không cung cấp RPC cho giao diện hoặc Supabase Local/Staging và không được triển khai lên Supabase.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
