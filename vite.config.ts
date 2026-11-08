import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/\/node_modules\/(xlsx|cfb|ssf|codepage)\//.test(id)) return 'excel';
          if (/\/node_modules\/(recharts|d3-[^/]+)\//.test(id)) return 'charts';
          if (/\/node_modules\/(@supabase\/[^/]+)\//.test(id)) return 'supabase';
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor';
          if (/\/node_modules\/react-router(?:-dom)?\//.test(id)) return 'router';
        },
      },
    },
  },
  resolve: {
    alias: {
      // Cấu hình cho Vite hiểu '@' là thư mục 'src'
      '@': path.resolve(__dirname, './src'),
    },
  },
})