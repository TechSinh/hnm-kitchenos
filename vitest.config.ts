// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Test viết cho Vitest: .test.js/.ts/.tsx + 2 file .mjs dùng vitest
    include: [
      'src/**/*.test.{js,jsx,ts,tsx}',
      'src/features/clinical-meals/clinicalMealsExcel.test.mjs',
      'src/features/clinical-meals/bomRequisitionExportXlsx.test.mjs',
    ],
    // Các file .test.mjs còn lại dùng node:test -> chạy bằng npm run test:legacy
    exclude: ['node_modules', 'dist', 'supabase/tests/**'],
  },
});
