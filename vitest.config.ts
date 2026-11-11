// vitest.config.ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    // Chỉ quét các file test mới (.test.js, .test.ts, ...)
    include: ['src/**/*.test.{js,jsx,ts,tsx}'],
    // Bỏ qua các file .mjs cũ dùng thư viện khác
    exclude: ['node_modules', 'dist', '**/*.test.mjs', 'supabase/tests/**'],
  },
});