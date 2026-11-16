import { test, expect } from '@playwright/test';
import { login } from './helpers.js';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('M7.6 - Lazy load verification', () => {
  test('Ca G: /clinical-meals - xlsx chunk chỉ tải khi upload file Excel', async ({ page }) => {
    const excelRequests = [];
    const pdfRequests = [];
    const allRequests = [];

    page.on('request', (req) => {
      const url = req.url();
      allRequests.push(url);
      // Prod mode: assets/excel-xxx.js | Dev mode: node_modules/.vite/deps/xlsx.js hoặc xlsx.full.min.js
      if (/excel-[A-Za-z0-9_-]+\.js|\/xlsx(\.full\.min)?\.js|[\/_-]xlsx[\/_.-]/i.test(url)) {
        excelRequests.push(url);
      }
      if (/pdf-[A-Za-z0-9_-]+\.js|\/pdfjs-dist|pdf\.worker/i.test(url)) {
        pdfRequests.push(url);
      }
    });

    await login(page, 'admin@hnm.vn');
    await page.goto('/clinical-meals', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    expect(excelRequests.length, 'Trước khi upload: KHÔNG được có xlsx chunk').toBe(0);
    expect(pdfRequests.length, 'Trước khi upload PDF: KHÔNG được có pdf chunk').toBe(0);

    // Trigger dynamic import xlsx qua handleFileUpload
    const fileInput = page.locator('input[type="file"][accept*=".xlsx"]').first();
    await fileInput.setInputFiles({
      name: 'test-m7-6.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('PK\x03\x04 fake xlsx'),
    });

    await page.waitForTimeout(4000);

    // Log để debug nếu fail
    if (excelRequests.length === 0) {
      const xlsxLike = allRequests.filter(u => /xlsx|excel/i.test(u));
      console.log('[Ca G] Không thấy xlsx chunk. Các URL chứa "xlsx/excel":', xlsxLike.length ? xlsxLike.join('\n  ') : '(không có)');
      console.log('[Ca G] Tổng request trong 4s:', allRequests.length);
      console.log('[Ca G] Mẫu 10 URL cuối:', allRequests.slice(-10).join('\n  '));
    }

    expect(excelRequests.length, `Sau khi upload .xlsx: PHẢI tải xlsx chunk. Đã bắt: ${excelRequests.join(', ') || '(none)'}`).toBeGreaterThan(0);
    console.log('[Ca G] Excel chunk loaded:', excelRequests.join(', '));
    console.log('[Ca G] PDF chunk loaded:', pdfRequests.join(', ') || '(không tải - đúng, vì không upload PDF)');
  });
});