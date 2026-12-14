// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // RÀO CHẮN: Vitest chỉ chạy file do Vitest viết (.test.ts/.tsx/.js/.jsx).
    // File .test.mjs dùng 'node:test' -> do qa/run-node-tests.mjs phụ trách.
    // Trước đây include mở rộng đã khiến 33 file bị báo "No test suite found".
    include: [
      'src/**/*.test.{js,jsx,ts,tsx}',
      // 3 file .mjs viết bằng Vitest API (import từ 'vitest'), không phải node:test
      'src/features/clinical-meals/clinicalMealsExcel.test.mjs',
      'src/features/clinical-meals/bomRequisitionExportXlsx.test.mjs',
      'src/lib/telegramNotifier.test.mjs',
    ],
    exclude: [
      'node_modules/**',
      'dist/**',
      'supabase/tests/**',
      'tests/e2e/**',
    ],
    // Không cho lọt qua khi 0 test — tránh "xanh giả"
    passWithNoTests: false,
  },
});
