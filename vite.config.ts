import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

/**
 * Vendor chunk map. THỨ TỰ QUAN TRỌNG: nhóm đầu tiên khớp sẽ thắng.
 * Bất biến chống circular chunk:
 *  - vendor-react chỉ chứa react/react-dom/scheduler/react-is (không import package ngoài).
 *  - vendor-router, vendor-tanstack, vendor-supabase, vendor-ui chỉ phụ thuộc vendor-react.
 *  - vendor-d3 không phụ thuộc vendor-charts; vendor-charts phụ thuộc vendor-d3 + vendor-react.
 *  => đồ thị chunk là DAG một chiều, React luôn nạp trước.
 */
const VENDOR_CHUNKS: Array<[RegExp, string]> = [
  // 1. Lõi React — phải khớp TRƯỚC mọi nhóm khác
  [/\/node_modules\/(react|react-dom|scheduler|react-is)\//, 'vendor-react'],
  // 2. Router (chỉ phụ thuộc react)
  [/\/node_modules\/react-router(?:-dom)?\//, 'vendor-router'],
  // 3. Data layer
  [/\/node_modules\/@supabase\//, 'vendor-supabase'],
  [/\/node_modules\/@tanstack\//, 'vendor-tanstack'],
  // 4. Biểu đồ: tách recharts khỏi d3 để mỗi chunk < 350 KB thô
  [/\/node_modules\/(recharts|recharts-scale|react-smooth|victory-vendor)\//, 'vendor-charts'],
  [/\/node_modules\/d3-[^/]+\//, 'vendor-d3'],
  // 5. Excel: SheetJS gốc và bản fork có style là 2 bản độc lập -> 2 chunk riêng.
  //    KHÔNG tách cpexcel khỏi xlsx-js-style: xlsx-js-style nạp cpexcel bằng
  //    require() nội bộ ở top-level, tách ra sẽ sinh vòng chunk
  //    (codepage -> style -> codepage). Gộp cùng chunk = DAG, nạp đồng bộ.
  [/\/node_modules\/xlsx-js-style\//, 'vendor-xlsx-style'],
  [/\/node_modules\/(xlsx|cfb|ssf|codepage)\//, 'vendor-xlsx'],
  // 6. PDF / OCR / nén / quét mã — chỉ nạp ở luồng suất ăn bệnh lý & kho
  [/\/node_modules\/pdfjs-dist\//, 'vendor-pdf'],
  [/\/node_modules\/tesseract\.js\//, 'vendor-ocr'],
  [/\/node_modules\/jszip\//, 'vendor-zip'],
  [/\/node_modules\/html5-qrcode\//, 'vendor-qrcode'],
  // 7. UI toolkit dùng chung (icon, toast, datepicker)
  [/\/node_modules\/(lucide-react|sonner|react-datepicker|date-fns)\//, 'vendor-ui'],
]

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          for (const [pattern, chunk] of VENDOR_CHUNKS) {
            if (pattern.test(id)) return chunk
          }
          // Vendor còn lại: để Rollup gom theo importer (an toàn, không tạo vòng).
          return undefined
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
